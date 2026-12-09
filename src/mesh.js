// -----------------------------------------------------------------------------
// Runtime state of the MeshCore link: the companion radio connection, what we
// last read from it, and the publication of those values to Gladys.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { MeshCoreClient, PUSH } from './meshcore.js';
import { FEATURE, radioIds } from './ids.js';

const logger = createLogger({ name: 'mesh' });

export const MESSAGE_RECEIVED_TRIGGER = 'message_received';
export const BATTERY_LOW_TRIGGER = 'battery_low';
export const NODE_DISCOVERED_TRIGGER = 'node_discovered';

export const BATTERY_LOW_PERCENT = 20;

const NODE_TYPES = { 1: 'chat', 2: 'repeater', 3: 'room', 4: 'sensor' };

export const mesh = {
  client: null,
  self: null,
  battery: null,
  contacts: [],
  lastMessage: null,
  connected: false,
  // Replaced by the tests to avoid a real socket.
  clientFactory: (options) => new MeshCoreClient(options),

  /** Connect to the radio. Rejects when it is unreachable. */
  async open(gladys, config, { onClose } = {}) {
    this.close();
    const client = this.clientFactory({ host: config.host, port: config.port });
    client.onPush = (code) => {
      if (code === PUSH.MSG_WAITING) {
        this.receive(gladys).catch((err) => logger.error('Reading messages failed', err));
      }
    };
    client.onClose = () => {
      if (this.client === client) {
        this.connected = false;
        onClose?.();
      }
    };
    this.client = client;
    this.self = await client.connect();
    this.connected = true;
    return this.self;
  },

  close() {
    const client = this.client;
    this.client = null;
    this.connected = false;
    client?.close();
  },

  /** Read battery and known nodes, publish them, fire the matching triggers. */
  async refresh(gladys) {
    if (!this.connected) throw new Error('MeshCore radio not connected');
    const ids = radioIds(gladys, this.self);
    const previousLevel = this.battery?.percent;
    const firstRead = this.battery === null;
    const battery = await this.client.getBattery();
    const contacts = await this.client.getContacts();
    const known = new Set(this.contacts.map((c) => c.publicKey));
    const fresh = contacts.filter((c) => !known.has(c.publicKey));
    this.battery = battery;
    this.contacts = contacts;

    await gladys.publishChangedStates(
      [
        { device_feature_external_id: ids.feature(FEATURE.BATTERY), state: battery.percent },
        { device_feature_external_id: ids.feature(FEATURE.VOLTAGE), state: battery.millivolts },
        { device_feature_external_id: ids.feature(FEATURE.NODES), state: contacts.length },
      ],
      { heartbeat: 30 * 60 * 1000 },
    );

    if (previousLevel >= BATTERY_LOW_PERCENT && battery.percent < BATTERY_LOW_PERCENT) {
      await gladys.publishSceneEvent(BATTERY_LOW_TRIGGER, {
        device: ids.device,
        level: battery.percent,
      });
    }
    if (!firstRead) {
      for (const node of fresh) {
        await gladys.publishSceneEvent(NODE_DISCOVERED_TRIGGER, {
          device: ids.device,
          node: node.name || node.publicKey.slice(0, 12),
          node_type: NODE_TYPES[node.type] ?? 'unknown',
        });
      }
    }
  },

  /** Drain the radio's queued messages: state, SNR and one scene event each. */
  async receive(gladys) {
    const ids = radioIds(gladys, this.self);
    for (const message of await this.client.syncMessages()) {
      const node = this.contacts.find((c) => c.publicKey.startsWith(message.senderPrefix));
      const sender = node?.name || message.senderPrefix;
      this.lastMessage = { sender, text: message.text, snr: message.snr, at: new Date() };
      await gladys.publishState(ids.feature(FEATURE.LAST_MESSAGE), {
        text: `${sender}: ${message.text}`.slice(0, 255),
      });
      if (message.snr !== null) {
        await gladys.publishState(ids.feature(FEATURE.SNR), message.snr);
      }
      await gladys.publishSceneEvent(MESSAGE_RECEIVED_TRIGGER, {
        device: ids.device,
        sender,
        text: message.text,
        snr: message.snr ?? 0,
      });
    }
  },

  /** Find a node by (part of) its name or public key prefix. */
  findNode(query) {
    const q = String(query).trim().toLowerCase();
    if (!q) return undefined;
    return (
      this.contacts.find((c) => c.name.toLowerCase() === q) ??
      this.contacts.find((c) => c.publicKey.startsWith(q))
    );
  },

  async send(recipient, text) {
    if (!this.connected) throw new Error('MeshCore radio not connected');
    const node = this.findNode(recipient);
    if (!node) throw new Error(`Unknown node: ${recipient}`);
    await this.client.sendText(node.publicKey, text);
    return node;
  },
};
