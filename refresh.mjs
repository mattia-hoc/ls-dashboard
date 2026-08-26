#!/usr/bin/env node
/**
 * refresh.mjs — Fetches LinkScale data and writes to BigQuery.
 *
 * Usage:
 *   node refresh.mjs                          # yesterday (default)
 *   node refresh.mjs --date 2026-06-20        # single day
 *   node refresh.mjs --from 2026-05-01 --to 2026-06-20  # backfill range
 *
 * Env vars (from .env):
 *   LS_API_KEY     — LinkScale access_token cookie value
 *   LS_PROJECT_ID  — LinkScale project ID
 *   SA_JSON_PATH   — path to GCP service account JSON key
 *   BQ_PROJECT     — GCP project (default: house-of-creators-358213)
 *   BQ_DATASET     — BQ dataset (default: hoc)
 *   BQ_LOCATION    — BQ location (default: europe-west3)
 */

import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { createSign } from 'crypto';

const __dir = dirname(fileURLToPath(import.meta.url));

// ─── Load .env ────────────────────────────────────────────────────────────────
const envFile = join(__dir, '.env');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split('\n')) {
    const m = line.match(/^([A-Z_]+)=(.+)$/);
    if (m) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
  }
}

const LS_API_KEY    = process.env.LS_API_KEY    ?? '';  // opzionale: session token
const LS_EMAIL      = process.env.LS_EMAIL      ?? '';  // per login automatico
const LS_PASSWORD   = process.env.LS_PASSWORD   ?? '';  // per login automatico
const LS_PROJECT_ID = process.env.LS_PROJECT_ID ?? '7df316da-9ea3-459f-abb6-41fc2ccf4163';
const SA_JSON_PATH  = process.env.SA_JSON_PATH  ?? '';
const SA_JSON_INLINE= process.env.SA_JSON        ?? ''; // per GitHub Actions
const BQ_PROJECT    = process.env.BQ_PROJECT    ?? 'house-of-creators-358213';
const BQ_DATASET    = process.env.BQ_DATASET    ?? 'hoc';
const BQ_LOCATION   = process.env.BQ_LOCATION   ?? 'europe-west3';
const LS_BASE       = 'https://dashboard.linkscale.to';
const TZ            = 'Europe%2FRome';

if (!LS_API_KEY && (!LS_EMAIL || !LS_PASSWORD)) {
  console.error('❌  Credenziali mancanti: imposta LS_API_KEY oppure LS_EMAIL + LS_PASSWORD');
  process.exit(1);
}

let SA;
if (SA_JSON_INLINE) {
  SA = JSON.parse(SA_JSON_INLINE);
} else if (SA_JSON_PATH && existsSync(SA_JSON_PATH)) {
  SA = JSON.parse(readFileSync(SA_JSON_PATH, 'utf8'));
} else {
  console.error('❌  Service account mancante: imposta SA_JSON (GitHub Actions) o SA_JSON_PATH (.env)');
  process.exit(1);
}

// ─── Date helpers ─────────────────────────────────────────────────────────────
function yesterdayISO() {
  const d = new Date(); d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().split('T')[0];
}
function daysAgoISO(n, ref) {
  const d = ref ? new Date(ref) : new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().split('T')[0];
}
function dateRange(from, to) {
  const dates = [];
  const cur = new Date(from);
  const end = new Date(to);
  while (cur <= end) {
    dates.push(cur.toISOString().split('T')[0]);
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return dates;
}

// Parse CLI args
const args = {};
for (let i = 2; i < process.argv.length; i++) {
  if (process.argv[i].startsWith('--')) args[process.argv[i].slice(2)] = process.argv[i + 1];
}
const TARGET_DATE = args.date ?? null;
const FROM = args.from ?? (TARGET_DATE ?? yesterdayISO());
const TO   = args.to   ?? (TARGET_DATE ?? yesterdayISO());
const DATES = dateRange(FROM, TO);

// ─── GCP JWT auth ─────────────────────────────────────────────────────────────
function b64url(str) {
  return Buffer.from(str).toString('base64url');
}

function makeJwt() {
  const now = Math.floor(Date.now() / 1000);
  const header  = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = b64url(JSON.stringify({
    iss: SA.client_email,
    scope: 'https://www.googleapis.com/auth/bigquery',
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now,
  }));
  const input = `${header}.${payload}`;
  const sign = createSign('RSA-SHA256');
  sign.update(input);
  const sig = sign.sign(SA.private_key, 'base64url');
  return `${input}.${sig}`;
}

let _token = null;
let _tokenExp = 0;
async function getToken() {
  if (_token && Date.now() < _tokenExp) return _token;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${makeJwt()}`,
  });
  if (!res.ok) throw new Error(`GCP auth failed: ${await res.text()}`);
  const { access_token } = await res.json();
  _token = access_token;
  _tokenExp = Date.now() + 55 * 60 * 1000;
  return _token;
}

// ─── BQ helpers ───────────────────────────────────────────────────────────────
function tbl(name) { return `\`${BQ_PROJECT}.${BQ_DATASET}.${name}\``; }

async function bqRun(sql, label = '') {
  const token = await getToken();
  const res = await fetch(
    `https://bigquery.googleapis.com/bigquery/v2/projects/${BQ_PROJECT}/jobs`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobReference: { projectId: BQ_PROJECT, location: BQ_LOCATION },
        configuration: {
          query: { query: sql, useLegacySql: false },
        },
      }),
    }
  );
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`BQ job start failed (${label}): ${body}`);
  }
  const job = await res.json();
  if (job.status?.errorResult) throw new Error(`BQ job error (${label}): ${JSON.stringify(job.status.errorResult)}`);
  const jobId = job.jobReference.jobId;

  // Poll until done (max 120s)
  for (let i = 0; i < 60; i++) {
    await new Promise(r => setTimeout(r, 2000));
    const poll = await fetch(
      `https://bigquery.googleapis.com/bigquery/v2/projects/${BQ_PROJECT}/jobs/${jobId}?location=${BQ_LOCATION}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!poll.ok) throw new Error(`BQ poll failed: ${await poll.text()}`);
    const status = await poll.json();
    if (status.status?.state === 'DONE') {
      if (status.status.errorResult) throw new Error(`BQ error (${label}): ${JSON.stringify(status.status.errorResult)}`);
      return status;
    }
  }
  throw new Error(`BQ job timed out after 120s (${label}): jobId=${jobId}`);
}

// ─── LinkScale auth ───────────────────────────────────────────────────────────
let _lsToken = null;
async function getAccessToken() {
  if (_lsToken) return _lsToken;
  if (LS_API_KEY) { _lsToken = LS_API_KEY; return _lsToken; }

  console.log('🔑  Login LinkScale...');
  const res = await fetch(`${LS_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: LS_EMAIL, password: LS_PASSWORD }),
  });
  if (!res.ok) throw new Error(`Login fallito: ${await res.text()}`);

  // Token può essere nel body JSON o nei cookie Set-Cookie
  const setCookie = res.headers.get('set-cookie') ?? '';
  const cookieToken = setCookie.match(/access_token=([^;]+)/)?.[1];

  let bodyToken = null;
  try {
    const data = await res.json();
    bodyToken = data.access_token ?? data.token ?? null;
  } catch {}

  _lsToken = bodyToken ?? cookieToken;
  if (!_lsToken) throw new Error('Login OK ma token non trovato nella risposta');
  console.log('  ✓ Login effettuato');
  return _lsToken;
}

// ─── LinkScale fetch ───────────────────────────────────────────────────────────
async function lsGet(path) {
  const token = await getAccessToken();
  const res = await fetch(`${LS_BASE}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
      Accept: 'application/json, */*',
      Origin: LS_BASE,
      Referer: `${LS_BASE}/`,
    },
  });
  if (!res.ok) throw new Error(`LinkScale ${res.status} ${path}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

// ─── CSV parser (funnel map) ───────────────────────────────────────────────────
const SHEETS_CSV_URL = process.env.SHEETS_CSV_URL ?? '';
function parseCsv(raw) {
  const lines = raw.trim().split('\n').filter(Boolean);
  if (lines.length < 2) return [];
  return lines.slice(1).map(line => {
    const cols = line.split(',').map(c => c.trim().replace(/^"|"$/g, ''));
    return { link_id: cols[0], slug: cols[1], domain: cols[2], folder: cols[3],
             funnel_stage: cols[4], destination: cols[5], source_channel: cols[6], notes: cols[7] ?? '' };
  }).filter(r => r.link_id);
}

// ─── Market mapping ───────────────────────────────────────────────────────────
const ES_COUNTRIES = new Set([
  'ES','MX','AR','CO','CL','PE','EC','VE','DO','GT','CR',
  'HN','PY','BO','SV','NI','PA','UY','PR','CU','GQ'
]);
function getMarket(country) {
  if (country === 'IT') return 'IT';
  if (ES_COUNTRIES.has(country)) return 'ES';
  return 'EN';
}

// ─── SQL value escaping ───────────────────────────────────────────────────────
function sq(v) {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return isNaN(v) ? '0' : String(v);
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  return `'${String(v).replace(/'/g, "\\'")}'`;
}

// ─── Process one day ──────────────────────────────────────────────────────────
async function processDay(date, stats, links, funnelMap) {
  const allEntries = Object.values(stats.uniqueUsersByDate ?? {});
  // Shift UTC → Rome (+2h) e filtra per la data target
  const dayEntries = allEntries.filter(e => {
    const d = new Date(e.date); d.setHours(d.getHours() + 2);
    return d.toISOString().split('T')[0] === date;
  });

  if (dayEntries.length === 0) {
    console.log(`  ⚠  Nessun dato per ${date}`);
    return;
  }

  // Visitatori unici umani: l'endpoint li espone (compare_links li restituisce come
  // `human_visitors`), ma il nome del campo dentro uniqueUsersByDate non è documentato.
  // Si provano i candidati e, la prima volta, si logga il set di chiavi reale.
  if (!processDay._keysLogged) {
    processDay._keysLogged = true;
    console.log(`  ℹ  chiavi entry: ${Object.keys(dayEntries[0]).join(', ')}`);
  }

  // Maps di supporto
  const linkFolderMap = new Map();
  const linkDomainMap = new Map();
  for (const link of links) {
    for (const folder of (link.folders ?? [])) {
      if (typeof folder === 'object' && folder.name) linkFolderMap.set(link._id, folder.name);
    }
    linkDomainMap.set(link._id, link.domain);
  }
  const funnelById   = new Map(funnelMap.map(e => [e.link_id, e]));
  const funnelBySlug = new Map(funnelMap.map(e => [e.slug, e]));

  // ── Aggrega per (link_id) — 1 riga per link per giorno ──────────────────────
  const byLink = new Map(); // link_id → { slug, domain, folder, channel, funnel_stage, clicks, bots, countries }
  for (const e of dayEntries) {
    const folder  = linkFolderMap.get(e.id) ?? null;
    const domain  = e.host ?? linkDomainMap.get(e.id) ?? null;
    const funnel  = funnelById.get(e.id) ?? funnelBySlug.get(e.u);
    const channel = funnel?.source_channel ?? null;
    const stage   = funnel?.funnel_stage ?? null;
    const clicks  = Math.max(0, (e.clicks ?? 0) - (e.bots ?? 0));
    const bots    = e.bots ?? 0;
    const uniques = e.human_visitors ?? e.humanVisitors ?? e.unique_users ??
                    e.uniqueUsers ?? e.uniques ?? e.visitors ?? null;

    const prev = byLink.get(e.id) ?? { slug: e.u, domain, folder, channel, stage, clicks: 0, bots: 0, uniques: null, countries: new Map() };
    prev.clicks += clicks;
    prev.bots   += bots;
    if (uniques !== null) prev.uniques = (prev.uniques ?? 0) + uniques;
    // Aggrega paesi
    for (const c of (e.countries ?? [])) {
      if (!c.country) continue;
      const cp = prev.countries.get(c.country) ?? { visits: 0, bots: 0 };
      cp.visits += (c.visits ?? 0);
      cp.bots   += (c.bots ?? 0);
      prev.countries.set(c.country, cp);
    }
    byLink.set(e.id, prev);
  }

  // ── of_clicks_daily: click reali sui pulsanti OF da clicksByButtons ──────────
  // Chiamata per-link all'endpoint con finestra 1 giorno (in batch da 5)
  const linkIds = [...byLink.keys()];
  const ofClicksDaily = new Map();
  for (let i = 0; i < linkIds.length; i += 5) {
    const batch = linkIds.slice(i, i + 5);
    await Promise.all(batch.map(async linkId => {
      try {
        const s = await lsGet(
          `/api/stats-processed?from=${date}T00:00:00.000Z&to=${date}T23:59:59.999Z&timezone=Europe%2FRome&type=link&id=${linkId}&project_id=${LS_PROJECT_ID}`
        );
        const ofClicks = (s.clicksByButtons ?? [])
          .filter(b => b.url?.includes('onlyfans.com'))
          .reduce((sum, b) => sum + (b.clicks ?? 0), 0);
        ofClicksDaily.set(linkId, ofClicks);
      } catch { ofClicksDaily.set(linkId, 0); }
    }));
    if (i + 5 < linkIds.length) await new Promise(r => setTimeout(r, 300));
  }

  // ── Build rows ───────────────────────────────────────────────────────────────
  const linkRows = [];
  const linkCountryRows = [];
  for (const [linkId, d] of byLink) {
    const of_clicks_daily = ofClicksDaily.get(linkId) ?? 0;
    linkRows.push(`(DATE('${date}'), ${sq(linkId)}, ${sq(d.slug)}, ${sq(d.domain)}, ${sq(d.folder)}, ${d.clicks}, ${d.bots}, ${of_clicks_daily}, ${sq(d.channel)}, ${sq(d.stage)}, ${sq(d.uniques)})`);

    for (const [country, cv] of d.countries) {
      if (cv.visits === 0) continue;
      linkCountryRows.push(`(DATE('${date}'), ${sq(linkId)}, ${sq(d.slug)}, ${sq(d.folder)}, ${sq(d.channel)}, ${sq(country)}, ${sq(getMarket(country))}, ${cv.visits}, ${cv.bots})`);
    }
  }

  // Social stats (aggregato di progetto)
  const countryTotals = new Map();
  for (const [, d] of byLink) {
    for (const [country, cv] of d.countries) {
      const prev = countryTotals.get(country) ?? 0;
      countryTotals.set(country, prev + cv.visits);
    }
  }
  const countryRows = [...countryTotals.entries()]
    .map(([c, v]) => `(DATE('${date}'), ${sq(c)}, ${v})`);
  const socialRows = (stats.socialTraffic ?? [])
    .map(s => `(DATE('${date}'), ${sq(s.name)}, ${s.clicks ?? 0})`);

  // ── Write to BQ ──────────────────────────────────────────────────────────────
  const delDate = `DATE('${date}')`;
  const sqls = [
    `DELETE FROM ${tbl('ls_daily_link_stats')} WHERE date = ${delDate}`,
    `DELETE FROM ${tbl('ls_daily_country_stats')} WHERE date = ${delDate}`,
    `DELETE FROM ${tbl('ls_daily_social_stats')} WHERE date = ${delDate}`,
    `DELETE FROM ${tbl('ls_link_country_stats')} WHERE date = ${delDate}`,
  ];
  if (linkRows.length)        sqls.push(`INSERT INTO ${tbl('ls_daily_link_stats')} (date,link_id,slug,domain,folder_name,clicks,bots,of_clicks_daily,source_channel,funnel_stage,human_visitors) VALUES ${linkRows.join(',')}`);
  if (countryRows.length)     sqls.push(`INSERT INTO ${tbl('ls_daily_country_stats')} (date,country,visits) VALUES ${countryRows.join(',')}`);
  if (socialRows.length)      sqls.push(`INSERT INTO ${tbl('ls_daily_social_stats')} (date,channel,clicks) VALUES ${socialRows.join(',')}`);
  if (linkCountryRows.length) sqls.push(`INSERT INTO ${tbl('ls_link_country_stats')} (date,link_id,slug,folder_name,source_channel,country,market,visits,bots) VALUES ${linkCountryRows.join(',')}`);

  for (const sql of sqls) await bqRun(sql, sql.split(' ')[0]+' '+sql.split('`')[1]?.split('`')[0]);
  const totalOfClicks = [...ofClicksDaily.values()].reduce((a,b)=>a+b,0);
  const conUnici = [...byLink.values()].filter(d => d.uniques !== null).length;
  console.log(`  ✓ ${date}: ${byLink.size} link (${totalOfClicks} click OF, ${conUnici} con unici), ${countryTotals.size} paesi`);
  if (conUnici === 0) console.log('  ⚠  human_visitors non trovato: controlla il nome del campo nel log "chiavi entry"');
}

// ─── Upsert links metadata ────────────────────────────────────────────────────
async function upsertLinks(links) {
  const folderIdToName = new Map();
  for (const link of links) {
    for (const f of (link.folders ?? [])) {
      if (typeof f === 'object') folderIdToName.set(f._id, f.name);
    }
  }

  const rows = links.map(link => {
    const folder = (link.folders ?? [])
      .map(f => typeof f === 'object' ? f.name : null).filter(Boolean)[0] ?? null;
    return `(${sq(link._id)}, ${sq(link.u)}, ${sq(link.domain)}, ${sq(link.n)}, ${sq(folder)}, ${link.enabled ? 'TRUE' : 'FALSE'}, TIMESTAMP('${link.created_at ?? new Date().toISOString()}'), CURRENT_TIMESTAMP())`;
  });

  if (rows.length === 0) return;
  await bqRun(`DELETE FROM ${tbl('ls_links')} WHERE TRUE`, 'DELETE ls_links');
  await bqRun(`INSERT INTO ${tbl('ls_links')} (link_id,slug,domain,name,folder_name,enabled,created_at,updated_at) VALUES ${rows.join(',')}`, 'INSERT ls_links');
  console.log(`  ✓ ls_links: ${rows.length} righe`);
}

// ─── Upsert funnel map ────────────────────────────────────────────────────────
async function upsertFunnelMap(entries) {
  if (entries.length === 0) return;
  const rows = entries.map(e =>
    `(${sq(e.link_id)}, ${sq(e.slug)}, ${sq(e.domain)}, ${sq(e.folder)}, ${sq(e.funnel_stage)}, ${sq(e.destination)}, ${sq(e.source_channel)}, ${sq(e.notes)}, CURRENT_TIMESTAMP())`
  );
  await bqRun(`DELETE FROM ${tbl('ls_funnel_map')} WHERE TRUE`, 'DELETE ls_funnel_map');
  await bqRun(`INSERT INTO ${tbl('ls_funnel_map')} (link_id,slug,domain,folder,funnel_stage,destination,source_channel,notes,updated_at) VALUES ${rows.join(',')}`, 'INSERT ls_funnel_map');
  console.log(`  ✓ ls_funnel_map: ${rows.length} righe`);
}

// ─── Main ─────────────────────────────────────────────────────────────────────
// Migrazioni di schema, idempotenti: girano a ogni run e non fanno nulla se la
// colonna c'è già. Servono perché il service account di lettura (bq.sh) non può
// alterare le tabelle.
async function migrate() {
  await bqRun(
    `ALTER TABLE ${tbl('ls_daily_link_stats')} ADD COLUMN IF NOT EXISTS human_visitors INT64`,
    'ALTER ls_daily_link_stats');
}

async function main() {
  console.log(`\n🔄  Refresh LinkScale → BigQuery — ${FROM}${FROM !== TO ? ' → ' + TO : ''}\n`);

  await migrate();

  // Fetch funnel map from Sheets
  let funnelMap = [];
  if (SHEETS_CSV_URL) {
    const res = await fetch(SHEETS_CSV_URL);
    if (res.ok) funnelMap = parseCsv(await res.text());
    console.log(`📊  Funnel map: ${funnelMap.length} righe`);
  }

  // Upsert links metadata + funnel map (run once)
  console.log('📡  Fetching LinkScale links + folders...');
  const [links] = await Promise.all([
    lsGet(`/api/links?type=get_project_Links&project_id=${LS_PROJECT_ID}`),
  ]);
  await upsertLinks(links);
  await upsertFunnelMap(funnelMap);

  // Process each date
  for (const date of DATES) {
    console.log(`\n📅  ${date}`);
    // Fetch stats for this specific day
    const stats = await lsGet(
      `/api/stats-processed?from=${date}T00:00:00.000Z&to=${date}T23:59:59.999Z&timezone=${TZ}&type=all&project_id=${LS_PROJECT_ID}&traffic_data_type=links`
    );
    await processDay(date, stats, links, funnelMap);
  }

  console.log('\n✅  Done!\n');
}

main().catch(e => { console.error('❌ ', e.message); process.exit(1); });
