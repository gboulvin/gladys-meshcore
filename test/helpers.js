import { RESP } from '../src/meshcore.js';
import { mesh } from '../src/mesh.js';

export const PUBLIC_KEY = 'ab'.repeat(32);

export function contactFrame(name, keyByte) {
  const f = Buffer.alloc(148);
  f[0] = RESP.CONTACT;
  Buffer.alloc(32, keyByte).copy(f, 1);
  f[33] = 1;
  f.write(name, 100);
  return f;
}

export function messageFrame(keyByte, text, snr4) {
  const head = Buffer.alloc(16);
  head[0] = RESP.CONTACT_MSG_RECV_V3;
  head.writeInt8(snr4, 1);
  Buffer.alloc(6, keyByte).copy(head, 4);
  return Buffer.concat([head, Buffer.from(text)]);
}

/** A radio double: no socket, answers like the companion firmware. */
export class FakeClient {
  constructor() {
    this.battery = { millivolts: 3900, percent: 75 };
    this.contacts = [];
    this.queue = [];
    this.sent = [];
    this.onPush = () => {};
    this.onClose = () => {};
  }
  async connect() {
    return { publicKey: PUBLIC_KEY, name: 'Home' };
  }
  close() {}
  async getBattery() {
    return this.battery;
  }
  async getContacts() {
    return this.contacts;
  }
  async syncMessages() {
    return this.queue.splice(0);
  }
  async sendText(key, text) {
    this.sent.push({ key, text });
  }
}

/** Install a connected fake radio into the runtime. */
export async function connectFake(gladys, client = new FakeClient()) {
  mesh.clientFactory = () => client;
  mesh.battery = null;
  mesh.contacts = [];
  mesh.lastMessage = null;
  await mesh.open(gladys, { host: 'radio.local', port: 5000 });
  return client;
}
