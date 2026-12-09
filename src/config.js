// Defaults mirror the `default` values of the manifest `config_schema`.
export const DEFAULT_CONFIG = {
  host: '',
  port: 5000,
  // Seconds between two reads of the radio (Gladys polls once a minute).
  poll_frequency: 300,
};

/** Merge the user config with the defaults and force the types. */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    host: String(raw.host ?? DEFAULT_CONFIG.host).trim(),
    port: Number(raw.port ?? DEFAULT_CONFIG.port),
    poll_frequency: Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency),
  };
}
