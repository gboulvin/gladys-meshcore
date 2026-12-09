// -----------------------------------------------------------------------------
// Device type: the MeshCore companion radio. One device exposes the battery,
// the number of known nodes, the SNR of the last message and its text.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { DEVICE_TYPE, FEATURE, radioIds } from '../ids.js';
import { mesh } from '../mesh.js';
import { BATTERY_LOW_TRIGGER, MESSAGE_RECEIVED_TRIGGER, NODE_DISCOVERED_TRIGGER } from '../mesh.js';

export const radio = {
  key: DEVICE_TYPE,

  sceneTriggers: [MESSAGE_RECEIVED_TRIGGER, BATTERY_LOW_TRIGGER, NODE_DISCOVERED_TRIGGER],

  deviceExternalId(gladys) {
    return radioIds(gladys, mesh.self)?.device;
  },

  buildDevice(gladys) {
    const ids = radioIds(gladys, mesh.self);
    if (!ids) return null;
    const feature = (name, key, category, type, extra) => ({
      name,
      external_id: ids.feature(key),
      category,
      type,
      read_only: true,
      has_feedback: false,
      keep_history: true,
      ...extra,
    });
    return {
      name: mesh.self.name ? `MeshCore ${mesh.self.name}` : 'MeshCore radio',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        feature(
          'Battery',
          FEATURE.BATTERY,
          DEVICE_FEATURE_CATEGORIES.BATTERY,
          DEVICE_FEATURE_TYPES.BATTERY.INTEGER,
          {
            unit: DEVICE_FEATURE_UNITS.PERCENT,
            min: 0,
            max: 100,
          },
        ),
        feature(
          'Battery voltage',
          FEATURE.VOLTAGE,
          DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
          DEVICE_FEATURE_TYPES.ENERGY_SENSOR.VOLTAGE,
          {
            unit: DEVICE_FEATURE_UNITS.MILLI_VOLT,
            min: 0,
            max: 5000,
          },
        ),
        feature(
          'Known nodes',
          FEATURE.NODES,
          DEVICE_FEATURE_CATEGORIES.UNKNOWN,
          DEVICE_FEATURE_TYPES.UNKNOWN.UNKNOWN,
          {
            min: 0,
            max: 1000,
          },
        ),
        feature(
          'Last message SNR',
          FEATURE.SNR,
          DEVICE_FEATURE_CATEGORIES.SIGNAL,
          DEVICE_FEATURE_TYPES.SIGNAL.QUALITY,
          {
            min: -32,
            max: 32,
          },
        ),
        feature(
          'Last message',
          FEATURE.LAST_MESSAGE,
          DEVICE_FEATURE_CATEGORIES.TEXT,
          DEVICE_FEATURE_TYPES.TEXT.TEXT,
          {
            min: 0,
            max: 0,
            keep_history: false,
          },
        ),
      ],
    };
  },

  async onPoll(gladys) {
    await mesh.refresh(gladys);
  },
};
