import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FrameDecoder,
  encodeFrame,
  parseBattery,
  parseContact,
  parseMessage,
  parseSelfInfo,
} from '../src/meshcore.js';
import { contactFrame, messageFrame } from './helpers.js';

const wrap = (payload) => {
  const f = encodeFrame(payload);
  f[0] = 0x3e; // radio -> app marker
  return f;
};

test('encodeFrame prefixes the marker and the little-endian length', () => {
  assert.deepEqual([...encodeFrame(Buffer.from([1, 2]))], [0x3c, 2, 0, 1, 2]);
});

test('FrameDecoder reassembles frames split across chunks and skips garbage', () => {
  const decoder = new FrameDecoder();
  const bytes = Buffer.concat([
    Buffer.from([0xff]),
    wrap(Buffer.from([9, 8])),
    wrap(Buffer.from([7])),
  ]);
  assert.deepEqual(decoder.push(bytes.subarray(0, 4)), []);
  const frames = decoder.push(bytes.subarray(4));
  assert.deepEqual(
    frames.map((f) => [...f]),
    [[9, 8], [7]],
  );
});

test('parseBattery converts millivolts to a clamped percentage', () => {
  const frame = Buffer.alloc(11);
  frame.writeUInt16LE(3600, 1);
  assert.deepEqual(parseBattery(frame), { millivolts: 3600, percent: 50 });
  frame.writeUInt16LE(4500, 1);
  assert.equal(parseBattery(frame).percent, 100);
});

test('parseContact reads the key, the name and the position', () => {
  const frame = contactFrame('Hilltop', 0x11);
  frame.writeInt32LE(48_856_600, 136);
  const contact = parseContact(frame);
  assert.equal(contact.name, 'Hilltop');
  assert.equal(contact.publicKey, '11'.repeat(32));
  assert.equal(contact.latitude, 48.8566);
});

test('parseMessage reads sender, SNR and text of a v3 message', () => {
  const message = parseMessage(messageFrame(0x22, 'hello', 22));
  assert.deepEqual(
    { snr: message.snr, prefix: message.senderPrefix, text: message.text },
    { snr: 5.5, prefix: '22'.repeat(6), text: 'hello' },
  );
});

test('parseSelfInfo reads the public key and the name', () => {
  const frame = Buffer.alloc(70);
  Buffer.alloc(32, 0xcd).copy(frame, 4);
  frame.write('Home', 58);
  assert.deepEqual(parseSelfInfo(frame), { publicKey: 'cd'.repeat(32), name: 'Home' });
});
