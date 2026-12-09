// -----------------------------------------------------------------------------
// Dashboard widget: the state of the MeshCore radio at a glance.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE, radioIds } from './ids.js';
import { mesh } from './mesh.js';

const logger = createLogger({ name: 'widgets' });

export const MESH_STATUS_WIDGET = 'mesh_status';
const ACTIONS = { REFRESH: 'refresh' };

const L = (en, fr, de, es) => ({ en, fr, de, es });

export const WIDGETS = {
  [MESH_STATUS_WIDGET]: {
    async get(gladys) {
      logger.debug(`onWidgetGet <- ${MESH_STATUS_WIDGET}`);
      const ids = radioIds(gladys, mesh.self);
      const last = mesh.lastMessage;
      const components = [];
      if (ids) {
        // Live tiles follow the published states.
        components.push(
          {
            type: 'value',
            label: L('Battery', 'Batterie', 'Batterie', 'Batería'),
            icon: 'battery',
            device_feature: ids.feature(FEATURE.BATTERY),
          },
          {
            type: 'value',
            label: L('Known nodes', 'Nœuds connus', 'Bekannte Knoten', 'Nodos conocidos'),
            icon: 'radio',
            device_feature: ids.feature(FEATURE.NODES),
          },
        );
      }
      components.push(
        {
          type: 'status',
          items: [
            {
              label: L('Radio', 'Radio', 'Funkgerät', 'Radio'),
              icon: 'wifi',
              value: mesh.connected
                ? L('Connected', 'Connectée', 'Verbunden', 'Conectada')
                : L('Disconnected', 'Déconnectée', 'Getrennt', 'Desconectada'),
              color: mesh.connected ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.DANGER,
            },
            {
              label: L('Last message', 'Dernier message', 'Letzte Nachricht', 'Último mensaje'),
              icon: 'message-circle',
              value: last ? `${last.sender}: ${last.text}`.slice(0, 40) : '–',
              color: WIDGET_COLORS.NEUTRAL,
            },
          ],
        },
        {
          type: 'button',
          label: L('Refresh', 'Rafraîchir', 'Aktualisieren', 'Actualizar'),
          icon: 'refresh-cw',
          style: 'secondary',
          action: { key: ACTIONS.REFRESH },
        },
      );
      return { ttl_seconds: 60, components };
    },

    async action(gladys, { actionKey }) {
      logger.info(`onWidgetAction <- ${MESH_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await mesh.refresh(gladys);
        return L(
          'Radio refreshed.',
          'Radio rafraîchie.',
          'Funkgerät aktualisiert.',
          'Radio actualizada.',
        );
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now (state of the link changed). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
