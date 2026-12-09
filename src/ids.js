// Identifiers shared by the radio device and the runtime that feeds it.
// The platform id is the radio's public key (its identity on the mesh), never
// its configurable name or its address: Gladys keys the device on it forever.

export const DEVICE_TYPE = 'radio';

export const FEATURE = {
  BATTERY: 'battery',
  VOLTAGE: 'voltage',
  NODES: 'nodes',
  SNR: 'snr',
  LAST_MESSAGE: 'last-message',
};

/** External ids of the radio, or null while its public key is unknown. */
export function radioIds(gladys, self) {
  if (!self?.publicKey) return null;
  return gladys.externalIds(DEVICE_TYPE, self.publicKey.slice(0, 16));
}
