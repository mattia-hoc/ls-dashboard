import { DASHBOARD_HTML } from './dashboard';

export interface Env {
  CACHE: KVNamespace;
  GCP_PRIVATE_KEY: string;
  GCP_PRIVATE_KEY_ID: string;
  GCP_SERVICE_ACCOUNT_EMAIL: string;
  GCP_PROJECT_ID: string;
  BQ_DATASET: string;
  BQ_LOCATION: string;
}

// ─── BQ Auth ─────────────────────────────────────────────────────────────────

function b64url(buf: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

async function signJwt(env: Env): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(new TextEncoder().encode(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: env.GCP_PRIVATE_KEY_ID })));
  const payload = b64url(new TextEncoder().encode(JSON.stringify({
    iss: env.GCP_SERVICE_ACCOUNT_EMAIL,
    scope: 'https://www.googleapis.com/auth/bigquery',
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now,
  })));

  const pem = env.GCP_PRIVATE_KEY.replace(/\\n/g, '\n');
  const pemBody = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s/g, ''); // rimuove tutti i whitespace inclusi \r\n e spazi
  const keyBytes = Uint8Array.from(atob(pemBody), c => c.charCodeAt(0));
  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8', keyBytes,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false, ['sign']
  );

  const sig = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5', cryptoKey,
    new TextEncoder().encode(`${header}.${payload}`)
  );
  return `${header}.${payload}.${b64url(sig)}`;
}

async function getBQToken(env: Env): Promise<string> {
  const cached = await env.CACHE.get('bq_token');
  if (cached) return cached;

  const jwt = await signJwt(env);
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${jwt}`,
  });
  if (!res.ok) throw new Error(`BQ auth failed: ${await res.text()}`);
  const { access_token } = await res.json() as { access_token: string };
  await env.CACHE.put('bq_token', access_token, { expirationTtl: 3300 });
  return access_token;
}

// ─── BQ Query ────────────────────────────────────────────────────────────────

interface BQField { name: string; type: string }
interface BQResult {
  schema: { fields: BQField[] };
  rows?: { f: { v: unknown }[] }[];
  jobComplete: boolean;
  errors?: unknown[];
}

function castBQ(v: unknown, type: string): unknown {
  if (v === null || v === undefined) return null;
  const s = v as string;
  switch (type) {
    case 'INTEGER': case 'INT64': return s !== null ? parseInt(s) : null;
    case 'FLOAT':   case 'FLOAT64': return s !== null ? parseFloat(s) : null;
    case 'BOOLEAN': return s === 'true';
    default: return s;
  }
}

function parseRows<T>(result: BQResult): T[] {
  if (!result.rows || !result.schema?.fields) return [];
  const fields = result.schema.fields;
  return result.rows.map(row => {
    const obj: Record<string, unknown> = {};
    row.f.forEach((cell, i) => {
      obj[fields[i].name] = castBQ(cell.v, fields[i].type);
    });
    return obj as T;
  });
}

async function bqQuery<T>(env: Env, sql: string): Promise<T[]> {
  const token = await getBQToken(env);
  const pid = env.GCP_PROJECT_ID;
  const res = await fetch(
    `https://bigquery.googleapis.com/bigquery/v2/projects/${pid}/queries`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: sql,
        useLegacySql: false,
        location: env.BQ_LOCATION,
        timeoutMs: 30000,
      }),
    }
  );
  if (!res.ok) throw new Error(`BQ query failed ${res.status}: ${await res.text()}`);
  const data = await res.json() as BQResult;
  if (!data.jobComplete) throw new Error('BQ job timed out');
  if (data.errors) throw new Error(`BQ errors: ${JSON.stringify(data.errors)}`);
  return parseRows<T>(data);
}

// ─── SQL builders ─────────────────────────────────────────────────────────────

function tbl(env: Env, name: string) {
  return `\`${env.GCP_PROJECT_ID}.${env.BQ_DATASET}.${name}\``;
}

// ─── Handlers ─────────────────────────────────────────────────────────────────

async function handleOverview(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  const to   = url.searchParams.get('to')   ?? yesterdayISO();
  const from = url.searchParams.get('from') ?? daysAgoISO(30, to);

  const [daily, folders, social, countries, referrers, summary] = await Promise.all([
    bqQuery<{ date: string; users: number; bots: number }>(env, `
      SELECT date, SUM(clicks) AS users, SUM(bots) AS bots
      FROM ${tbl(env, 'ls_daily_link_stats')}
      WHERE date BETWEEN '${from}' AND '${to}'
      GROUP BY date ORDER BY date
    `),
    bqQuery<{ name: string; links_count: number; visits: number; bots: number }>(env, `
      SELECT
        folder_name AS name,
        COUNT(DISTINCT link_id) AS links_count,
        SUM(clicks) AS visits,
        SUM(bots) AS bots
      FROM ${tbl(env, 'ls_daily_link_stats')}
      WHERE date BETWEEN '${from}' AND '${to}'
      GROUP BY folder_name ORDER BY visits DESC
    `),
    bqQuery<{ name: string; clicks: number }>(env, `
      SELECT channel AS name, SUM(clicks) AS clicks
      FROM ${tbl(env, 'ls_daily_social_stats')}
      WHERE date BETWEEN '${from}' AND '${to}'
      GROUP BY channel ORDER BY clicks DESC
    `),
    bqQuery<{ country: string; totalCount: number }>(env, `
      SELECT country, SUM(visits) AS totalCount
      FROM ${tbl(env, 'ls_daily_country_stats')}
      WHERE date BETWEEN '${from}' AND '${to}'
      GROUP BY country ORDER BY totalCount DESC
      LIMIT 50
    `),
    bqQuery<{ name: string; value: number }>(env, `
      SELECT domain AS name, SUM(clicks) AS value
      FROM ${tbl(env, 'ls_daily_link_stats')}
      WHERE date BETWEEN '${from}' AND '${to}'
      GROUP BY domain ORDER BY value DESC
    `),
    bqQuery<{ totalCount: number; userCount: number; botCount: number; uniqueUsers: number }>(env, `
      SELECT
        SUM(clicks + bots) AS totalCount,
        SUM(clicks) AS userCount,
        SUM(bots) AS botCount,
        SUM(clicks) AS uniqueUsers
      FROM ${tbl(env, 'ls_daily_link_stats')}
      WHERE date BETWEEN '${from}' AND '${to}'
    `),
  ]);

  const folderChannelMap = await bqQuery<{ folder: string; source_channel: string }>(env, `
    SELECT DISTINCT folder, source_channel
    FROM ${tbl(env, 'ls_funnel_map')}
    WHERE source_channel IS NOT NULL
  `);
  const channelMap = new Map(folderChannelMap.map(r => [r.folder, r.source_channel]));

  return json({
    date_range: { from, to },
    summary: summary[0] ?? { totalCount: 0, userCount: 0, botCount: 0, uniqueUsers: 0 },
    daily_traffic: daily,
    folders: folders.map(f => ({
      ...f,
      channel: channelMap.get(f.name) ?? f.name,
      id: f.name,
    })),
    social_traffic: social,
    countries,
    top_referrers: referrers,
    funnel_map: [],
  });
}

async function handleLinks(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  const to     = url.searchParams.get('to')     ?? yesterdayISO();
  const from   = url.searchParams.get('from')   ?? daysAgoISO(30, to);
  const folder = url.searchParams.get('folder') ?? null;

  const folderFilter = folder ? `AND s.folder_name = '${folder.replace(/'/g, "\\'")}'` : '';

  const rows = await bqQuery<{
    link_id: string; slug: string; domain: string; folder_name: string;
    visits: number; bots: number; of_clicks: number; ctr: number;
    funnel_stage: string | null; source_channel: string | null; destination: string | null;
  }>(env, `
    SELECT
      s.link_id,
      s.slug,
      s.domain,
      s.folder_name,
      SUM(s.clicks)    AS visits,
      SUM(s.bots)      AS bots,
      SUM(s.of_clicks) AS of_clicks,
      ROUND(SAFE_DIVIDE(SUM(s.of_clicks), NULLIF(SUM(s.clicks), 0)) * 100, 1) AS ctr,
      fm.funnel_stage,
      fm.source_channel,
      fm.destination
    FROM ${tbl(env, 'ls_daily_link_stats')} s
    LEFT JOIN ${tbl(env, 'ls_funnel_map')} fm ON s.link_id = fm.link_id
    WHERE s.date BETWEEN '${from}' AND '${to}' ${folderFilter}
    GROUP BY s.link_id, s.slug, s.domain, s.folder_name,
             fm.funnel_stage, fm.source_channel, fm.destination
    ORDER BY visits DESC
    LIMIT 200
  `);

  return json({ links: rows, total: rows.length, date_range: { from, to } });
}

async function handleMarkets(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  const to   = url.searchParams.get('to')   ?? yesterdayISO();
  const from = url.searchParams.get('from') ?? daysAgoISO(30, to);

  const [totals, links] = await Promise.all([
    bqQuery<{ market: string; visits: number }>(env, `
      SELECT market, SUM(visits) AS visits
      FROM ${tbl(env, 'ls_link_country_stats')}
      WHERE date BETWEEN '${from}' AND '${to}'
      GROUP BY market ORDER BY visits DESC
    `),
    bqQuery<{ market: string; link_id: string; slug: string; folder_name: string; source_channel: string; visits: number }>(env, `
      SELECT
        market,
        link_id,
        slug,
        folder_name,
        source_channel,
        SUM(visits) AS visits
      FROM ${tbl(env, 'ls_link_country_stats')}
      WHERE date BETWEEN '${from}' AND '${to}'
      GROUP BY market, link_id, slug, folder_name, source_channel
      ORDER BY market, visits DESC
    `),
  ]);

  // Group links by market
  const byMarket: Record<string, typeof links> = { IT: [], ES: [], EN: [] };
  for (const row of links) {
    if (byMarket[row.market]) byMarket[row.market].push(row);
  }

  return json({
    date_range: { from, to },
    totals,
    by_market: byMarket,
  });
}

async function handleFunnelMap(_req: Request, env: Env): Promise<Response> {
  const rows = await bqQuery(env, `SELECT * FROM ${tbl(env, 'ls_funnel_map')} ORDER BY folder, slug`);
  return json({ entries: rows });
}

// ─── Date helpers ─────────────────────────────────────────────────────────────

function yesterdayISO(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().split('T')[0]!;
}

function daysAgoISO(days: number, from?: string): string {
  const d = from ? new Date(from) : new Date();
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().split('T')[0]!;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  });
}

// ─── Router ───────────────────────────────────────────────────────────────────

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS' } });
    }

    try {
      if (url.pathname === '/' || url.pathname === '')
        return new Response(DASHBOARD_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });

      if (url.pathname === '/api/overview')   return handleOverview(request, env);
      if (url.pathname === '/api/links')      return handleLinks(request, env);
      if (url.pathname === '/api/markets')    return handleMarkets(request, env);
      if (url.pathname === '/api/funnel-map') return handleFunnelMap(request, env);

      return json({ error: 'Not found' }, 404);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Unknown error';
      console.error('Worker error:', msg);
      return json({ error: msg }, 500);
    }
  },
};
