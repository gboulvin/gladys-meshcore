// -----------------------------------------------------------------------------
// MeshCore "companion radio" protocol over TCP (WiFi-enabled companion
// firmware, port 5000 by default).
//
// Frames: the app sends `<` + uint16 LE length + payload, the radio answers
// `>` + uint16 LE length + payload. The first payload byte is a command code
// (app -> radio), a response code (< 0x80) or an unsolicited push code (>= 0x80).
// Only the few commands this integration needs are implemented.
// -----------------------------------------------------------------------------

import net from 'node:net';

export const CMD = {
  APP_START: 0x01,
  SEND_TXT_MSG: 0x02,
  GET_CONTACTS: 0x04,
  SYNC_NEXT_MESSAGE: 0x0a,
  GET_BATT_AND_STORAGE: 0x14,
};

export const RESP = {
  OK: 0x00,
  ERR: 0x01,
  CONTACT: 0x03,
  END_OF_CONTACTS: 0x04,
  SELF_INFO: 0x05,
  SENT: 0x06,
  CONTACT_MSG_RECV: 0x07,
  NO_MORE_MESSAGES: 0x0a,
  BATTERY: 0x0c,
  CONTACT_MSG_RECV_V3: 0x10,
};

export const PUSH = { MSG_WAITING: 0x83 };

const TO_RADIO = 0x3c; // '<'
const FROM_RADIO = 0x3e; // '>'
const MAX_FRAME = 4096;

export function encodeFrame(payload) {
  const header = Buffer.alloc(3);
  header[0] = TO_RADIO;
  header.writeUInt16LE(payload.length, 1);
  return Buffer.concat([header, payload]);
}

/** Reassemble the frames of a TCP byte stream (chunks split anywhere). */
export class FrameDecoder {
  constructor() {
    this.buffer = Buffer.alloc(0);
  }

  push(chunk) {
    this.buffer = Buffer.concat([this.buffer, chunk]);
    const frames = [];
    for (;;) {
      // Resynchronise on the next frame marker if garbage precedes it.
      const start = this.buffer.indexOf(FROM_RADIO);
      if (start < 0) {
        this.buffer = Buffer.alloc(0);
        break;
      }
      if (start > 0) this.buffer = this.buffer.subarray(start);
      if (this.buffer.length < 3) break;
      const length = this.buffer.readUInt16LE(1);
      if (length === 0 || length > MAX_FRAME) {
        this.buffer = this.buffer.subarray(1);
        continue;
      }
      if (this.buffer.length < 3 + length) break;
      frames.push(this.buffer.subarray(3, 3 + length));
      this.buffer = this.buffer.subarray(3 + length);
    }
    return frames;
  }
}

const cString = (buf) => {
  const end = buf.indexOf(0);
  return buf.toString('utf8', 0, end < 0 ? buf.length : end);
};

/** Parse a RESP.BATTERY frame: voltage in mV and a rough LiPo percentage. */
export function parseBattery(frame) {
  const millivolts = frame.readUInt16LE(1);
  const percent = Math.max(0, Math.min(100, Math.round(((millivolts - 3000) / 1200) * 100)));
  return { millivolts, percent };
}

/** Parse a RESP.SELF_INFO frame: the radio's own identity. */
export function parseSelfInfo(frame) {
  return {
    publicKey: frame.subarray(4, 36).toString('hex'),
    name: cString(frame.subarray(58)),
  };
}

/** Parse a RESP.CONTACT frame: a node this radio knows about. */
export function parseContact(frame) {
  return {
    publicKey: frame.subarray(1, 33).toString('hex'),
    type: frame[33],
    name: cString(frame.subarray(100, 132)),
    lastAdvert: frame.readUInt32LE(132),
    latitude: frame.readInt32LE(136) / 1e6,
    longitude: frame.readInt32LE(140) / 1e6,
  };
}

/** Parse a direct message (v3 carries the SNR, the legacy frame does not). */
export function parseMessage(frame) {
  const v3 = frame[0] === RESP.CONTACT_MSG_RECV_V3;
  const o = v3 ? 4 : 1; // offset of the sender prefix
  return {
    snr: v3 ? frame.readInt8(1) / 4 : null,
    senderPrefix: frame.subarray(o, o + 6).toString('hex'),
    timestamp: frame.readUInt32LE(o + 8),
    text: frame.toString('utf8', o + 12),
  };
}

export class MeshCoreClient {
  constructor({ host, port, connect = net.createConnection, timeoutMs = 8000 }) {
    this.host = host;
    this.port = port;
    this.connectFn = connect;
    this.timeoutMs = timeoutMs;
    this.decoder = new FrameDecoder();
    this.waiting = null;
    this.queue = Promise.resolve();
    this.onPush = () => {};
    this.onClose = () => {};
    this.self = null;
  }

  /** Open the socket and identify ourselves; resolves with the radio's identity. */
  async connect() {
    await new Promise((resolve, reject) => {
      const socket = this.connectFn({ host: this.host, port: this.port });
      this.socket = socket;
      socket.once('error', reject);
      socket.once('connect', () => {
        socket.off('error', reject);
        socket.on('error', () => {});
        resolve();
      });
      socket.on('data', (chunk) => this.#onData(chunk));
      socket.on('close', () => {
        this.waiting?.reject(new Error('Connection closed'));
        this.onClose();
      });
    });
    const hello = Buffer.concat([
      Buffer.from([CMD.APP_START, 3, 0, 0, 0, 0, 0, 0]),
      Buffer.from('gladys'),
    ]);
    const [info] = await this.exchange(hello, (f) => f[0] === RESP.SELF_INFO);
    this.self = parseSelfInfo(info);
    return this.self;
  }

  close() {
    this.socket?.destroy();
  }

  #onData(chunk) {
    for (const frame of this.decoder.push(chunk)) {
      if (frame[0] >= 0x80) {
        this.onPush(frame[0], frame);
      } else if (this.waiting) {
        this.waiting.handle(frame);
      }
    }
  }

  /**
   * Send a command and collect the frames up to the one `isLast` accepts.
   * Commands are serialized: the protocol has no request ids.
   */
  exchange(payload, isLast) {
    const run = () =>
      new Promise((resolve, reject) => {
        const frames = [];
        const timer = setTimeout(() => {
          this.waiting = null;
          reject(new Error('MeshCore radio did not answer in time'));
        }, this.timeoutMs);
        const finish = (fn, value) => {
          clearTimeout(timer);
          this.waiting = null;
          fn(value);
        };
        this.waiting = {
          reject: (err) => finish(reject, err),
          handle: (frame) => {
            if (frame[0] === RESP.ERR)
              return finish(reject, new Error('The radio refused the command'));
            frames.push(frame);
            if (isLast(frame)) finish(resolve, frames);
          },
        };
        this.socket.write(encodeFrame(payload));
      });
    const result = this.queue.then(run, run);
    this.queue = result.catch(() => {});
    return result;
  }

  async getBattery() {
    const [frame] = await this.exchange(
      Buffer.from([CMD.GET_BATT_AND_STORAGE]),
      (f) => f[0] === RESP.BATTERY,
    );
    return parseBattery(frame);
  }

  async getContacts() {
    const frames = await this.exchange(
      Buffer.from([CMD.GET_CONTACTS]),
      (f) => f[0] === RESP.END_OF_CONTACTS,
    );
    return frames.filter((f) => f[0] === RESP.CONTACT).map(parseContact);
  }

  /** Drain the messages the radio has queued. */
  async syncMessages() {
    const messages = [];
    for (let i = 0; i < 50; i += 1) {
      const [frame] = await this.exchange(Buffer.from([CMD.SYNC_NEXT_MESSAGE]), () => true);
      if (frame[0] === RESP.NO_MORE_MESSAGES) break;
      if (frame[0] === RESP.CONTACT_MSG_RECV || frame[0] === RESP.CONTACT_MSG_RECV_V3) {
        messages.push(parseMessage(frame));
      }
    }
    return messages;
  }

  /** Send a direct text message to a node (6-byte public key prefix, hex). */
  async sendText(prefixHex, text) {
    const head = Buffer.alloc(7);
    head[0] = CMD.SEND_TXT_MSG;
    head.writeUInt32LE(Math.floor(Date.now() / 1000), 3);
    const payload = Buffer.concat([
      head,
      Buffer.from(prefixHex, 'hex').subarray(0, 6),
      Buffer.from(text),
    ]);
    await this.exchange(payload, (f) => f[0] === RESP.SENT);
  }
}
