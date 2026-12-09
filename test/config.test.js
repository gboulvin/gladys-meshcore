import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces and trims values coming from a form', () => {
  const config = normalizeConfig({ host: ' 192.168.1.50 ', port: '5001', poll_frequency: '600' });
  assert.equal(config.host, '192.168.1.50');
  assert.equal(config.port, 5001);
  assert.equal(config.poll_frequency, 600);
});
