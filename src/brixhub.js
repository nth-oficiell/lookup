import { request } from 'undici';
import { config } from './config.js';

/**
 * Brixhub API v1 client.
 * Base URL: https://api.brixhub.ch/api/v1
 * Auth: header `X-API-Key: brix_...`
 * All responses share the shape { status, message, data, meta, timestamp }.
 */

async function call(method, path, { body } = {}) {
  const url = new URL(config.brixhub.baseUrl + path);
  const headers = {
    'X-API-Key': config.brixhub.apiKey,
    Accept: 'application/json',
  };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await request(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.body.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { status: res.statusCode, message: text, data: null };
  }

  if (res.statusCode < 200 || res.statusCode >= 300) {
    const err = new Error(json?.message || `Brixhub error ${res.statusCode}`);
    err.statusCode = res.statusCode;
    err.type = json?.error?.type;
    err.data = json;
    // expose rate-limit counters when present
    err.remainingDay = res.headers['x-ratelimit-remaining-day'];
    throw err;
  }

  return {
    body: json,
    remainingDay: res.headers['x-ratelimit-remaining-day'],
  };
}

/** POST /search — multi-criteria, merged profiles with _confidence + _sources. */
export function search(criteria) {
  return call('POST', '/search', { body: criteria });
}

/** GET /lookup/email/{email} — raw records (one row per source, _source_db). */
export function lookupEmail(email) {
  return call('GET', `/lookup/email/${encodeURIComponent(email)}`);
}

/** GET /lookup/phone/{phone} — accepts 06…, +33…, 0033… */
export function lookupPhone(phone) {
  return call('GET', `/lookup/phone/${encodeURIComponent(phone)}`);
}

/** GET /lookup/iban/{iban} — returns holder + BIC. */
export function lookupIban(iban) {
  return call('GET', `/lookup/iban/${encodeURIComponent(iban)}`);
}

/** GET /me — plan, quota, usage. */
export function me() {
  return call('GET', '/me');
}

/** GET /health — public, no auth needed but harmless to send the key. */
export function health() {
  return call('GET', '/health');
}
