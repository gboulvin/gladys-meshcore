// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and keyed the same.
// The triggers are fired by src/mesh.js. A failing action only fails itself.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { mesh } from './mesh.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Send a direct message to a node of the mesh, by name or key prefix.
  async send_message(gladys, { fields }) {
    logger.info('Scene action send_message');
    try {
      const node = await mesh.send(fields.recipient, fields.text);
      return { sent: true, recipient: node.name };
    } catch (err) {
      logger.warn(`send_message failed: ${err.message}`);
      return { sent: false, recipient: '' };
    }
  },

  // Read the battery and the known nodes now, without waiting for the poll.
  async refresh_radio(gladys) {
    logger.info('Scene action refresh_radio');
    try {
      await mesh.refresh(gladys);
      return { refreshed: true, nodes: mesh.contacts.length };
    } catch (err) {
      logger.warn(`refresh_radio failed: ${err.message}`);
      return { refreshed: false, nodes: 0 };
    }
  },
};
