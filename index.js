// -----------------------------------------------------------------------------
// Entry point of the MeshCore integration: wires the SDK to the radio link
// (src/mesh.js) and the device catalog (src/devices/). Handlers are registered
// BEFORE connect(). The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN
// and GLADYS_INTEGRATION_SELECTOR from the environment.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { buildDiscoveredDevices, createPoller } from './src/devices/index.js';
import { mesh } from './src/mesh.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
let config = normalizeConfig();
let retryTimer = null;
const RETRY_MS = 30_000;

const unreachable = {
  en: 'MeshCore radio unreachable, check the address in the configuration.',
  fr: "Radio MeshCore injoignable, vérifiez l'adresse dans la configuration.",
  de: 'MeshCore-Funkgerät nicht erreichbar, prüfen Sie die Adresse in der Konfiguration.',
  es: 'Radio MeshCore inaccesible, compruebe la dirección en la configuración.',
};

// (Re)connect to the radio, then publish the device; retry until it works.
async function startMesh() {
  clearTimeout(retryTimer);
  if (!config.host) {
    mesh.close();
    await gladys.setConnectionStatus(false, {
      en: 'Set the radio address in the configuration.',
      fr: "Renseignez l'adresse de la radio dans la configuration.",
      de: 'Geben Sie die Adresse des Funkgeräts in der Konfiguration an.',
      es: 'Indique la dirección de la radio en la configuración.',
    });
    return;
  }
  try {
    await mesh.open(gladys, config, {
      onClose: () => {
        logger.warn('Radio connection lost');
        gladys.setConnectionStatus(false, unreachable).catch(() => {});
        refreshWidgets(gladys);
        retryTimer = setTimeout(startMesh, RETRY_MS);
      },
    });
    await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
    await mesh.refresh(gladys);
    await gladys.setConnectionStatus(true);
    refreshWidgets(gladys);
  } catch (err) {
    logger.warn(`Cannot reach the radio: ${err.message}`);
    mesh.close();
    await gladys.setConnectionStatus(false, unreachable).catch(() => {});
    retryTimer = setTimeout(startMesh, RETRY_MS);
  }
}

gladys.onScanRequest(async () => {
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
});

const pollDevice = createPoller();
gladys.onPoll(async (device) => {
  if (!mesh.connected) return;
  await pollDevice(gladys, device, config);
});

// Configuration screen button: try the link without touching the devices.
gladys.onAction('test_connection', async () => {
  if (!mesh.connected) {
    await startMesh();
  }
  return mesh.connected
    ? {
        en: `Connected to the radio "${mesh.self.name}".`,
        fr: `Connecté à la radio « ${mesh.self.name} ».`,
        de: `Mit dem Funkgerät „${mesh.self.name}“ verbunden.`,
        es: `Conectado a la radio «${mesh.self.name}».`,
      }
    : unreachable;
});

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config }));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, config }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  config = normalizeConfig(newConfig);
  await startMesh();
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await startMesh();
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
  clearTimeout(retryTimer);
  mesh.close();
});

logger.info('Starting the MeshCore integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
