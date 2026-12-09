import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices, createPoller, SCENE_TRIGGER_KEYS } from '../src/devices/index.js';
import { radio } from '../src/devices/radio.js';
import { mesh } from '../src/mesh.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { MESH_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { connectFake, contactFrame, messageFrame } from './helpers.js';
import { parseContact, parseMessage } from '../src/meshcore.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ host: 'radio.local' });
const triggerDecl = (key) => manifest.scene_triggers.find((t) => t.key === key);

test('no device is published until the radio has identified itself', () => {
  mesh.self = null;
  assert.deepEqual(buildDiscoveredDevices(createFakeGladys(), config), []);
});

test('Gladys accepts the discovery payload of the connected radio', async () => {
  const gladys = createFakeGladys();
  await connectFake(gladys);
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  for (const feature of gladys.fake.discoveredDevices[0].features) {
    for (const column of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[column], undefined, `${feature.name}.${column}`);
    }
    assert.ok(feature.min <= feature.max);
  }
});

test('refresh publishes battery, voltage and node count', async () => {
  const gladys = createFakeGladys();
  const client = await connectFake(gladys);
  client.contacts = [parseContact(contactFrame('Hilltop', 1))];
  await mesh.refresh(gladys);
  assert.deepEqual(
    gladys.fake.states.map((s) => s.state),
    [75, 3900, 1],
  );
});

test('battery_low fires once on the crossing of 20 %, with declared keys only', async () => {
  const gladys = createFakeGladys();
  const client = await connectFake(gladys);
  await mesh.refresh(gladys);
  client.battery = { millivolts: 3200, percent: 17 };
  await mesh.refresh(gladys);
  await mesh.refresh(gladys);
  const events = gladys.fake.sceneEvents.filter((e) => e.key === 'battery_low');
  assert.equal(events.length, 1);
  const decl = triggerDecl('battery_low');
  const declared = [...decl.fields, ...decl.variables].map((f) => f.key);
  assert.ok(Object.keys(events[0].data).every((k) => declared.includes(k)));
});

test('node_discovered skips the first read, then fires for each new node', async () => {
  const gladys = createFakeGladys();
  const client = await connectFake(gladys);
  client.contacts = [parseContact(contactFrame('Old', 1))];
  await mesh.refresh(gladys);
  assert.equal(gladys.fake.sceneEvents.length, 0);
  client.contacts = [...client.contacts, parseContact(contactFrame('New', 2))];
  await mesh.refresh(gladys);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, 'node_discovered');
  assert.equal(event.data.node, 'New');
  assert.equal(event.data.node_type, 'chat');
});

test('a received message publishes text and SNR and fires message_received', async () => {
  const gladys = createFakeGladys();
  const client = await connectFake(gladys);
  client.contacts = [parseContact(contactFrame('Hilltop', 0x33))];
  await mesh.refresh(gladys);
  client.queue.push(parseMessage(messageFrame(0x33, 'ping', 8)));
  await mesh.receive(gladys);
  const event = gladys.fake.sceneEvents.at(-1);
  assert.equal(event.key, 'message_received');
  assert.deepEqual(
    { sender: event.data.sender, text: event.data.text, snr: event.data.snr },
    { sender: 'Hilltop', text: 'ping', snr: 2 },
  );
  const decl = triggerDecl('message_received');
  const declared = [...decl.fields, ...decl.variables].map((f) => f.key);
  assert.ok(Object.keys(event.data).every((k) => declared.includes(k)));
  assert.ok(gladys.fake.states.some((s) => s.state?.text === 'Hilltop: ping' || s.state === 2));
});

test('every trigger of the code is declared, and the push handler reads messages', async () => {
  for (const key of SCENE_TRIGGER_KEYS) assert.ok(triggerDecl(key));
  const gladys = createFakeGladys();
  const client = await connectFake(gladys);
  client.queue.push(parseMessage(messageFrame(0x44, 'hi', 4)));
  client.onPush(0x83, Buffer.from([0x83]));
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(mesh.lastMessage.text, 'hi');
});

test('the poller honors poll_frequency', async () => {
  const gladys = createFakeGladys();
  await connectFake(gladys);
  const device = { external_id: radio.deviceExternalId(gladys) };
  const poll = createPoller();
  assert.equal(await poll(gladys, device, config), true);
  assert.equal(await poll(gladys, device, config), false);
});

test('send_message reaches a node by name and reports the outputs', async () => {
  const gladys = createFakeGladys();
  const client = await connectFake(gladys);
  client.contacts = [parseContact(contactFrame('Hilltop', 5))];
  await mesh.refresh(gladys);
  const out = await SCENE_ACTIONS.send_message(gladys, {
    fields: { recipient: 'hilltop', text: 'hello' },
  });
  assert.deepEqual(out, { sent: true, recipient: 'Hilltop' });
  assert.equal(client.sent[0].text, 'hello');
  const missing = await SCENE_ACTIONS.send_message(gladys, {
    fields: { recipient: 'nobody', text: 'x' },
  });
  assert.equal(missing.sent, false);
});

test('refresh_radio declares only known outputs and reports a dead link', async () => {
  const gladys = createFakeGladys();
  await connectFake(gladys);
  const out = await SCENE_ACTIONS.refresh_radio(gladys, { fields: {} });
  const declared = manifest.scene_actions
    .find((a) => a.key === 'refresh_radio')
    .outputs.map((o) => o.key);
  assert.ok(Object.keys(out).every((k) => declared.includes(k)));
  mesh.close();
  assert.equal((await SCENE_ACTIONS.refresh_radio(gladys, { fields: {} })).refreshed, false);
});

test('the widget content is valid, connected or not, and its button refreshes', async () => {
  const gladys = createFakeGladys();
  const widget = WIDGETS[MESH_STATUS_WIDGET];
  mesh.close();
  assert.deepEqual(validateWidgetContent(await widget.get(gladys, { config })), []);
  await connectFake(gladys);
  const content = await widget.get(gladys, { config });
  assert.deepEqual(validateWidgetContent(content), []);
  const button = content.components.find((c) => c.type === 'button');
  const toast = await widget.action(gladys, { actionKey: button.action.key, params: {}, config });
  assert.ok(toast.en && toast.fr && toast.de && toast.es);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', params: {}, config }), /Unknown/);
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, [MESH_STATUS_WIDGET]);
});
