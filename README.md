# LinkScale Dashboard — Setup

Dashboard Cloudflare Worker per il team di Laura Sommaruga.

## Prerequisiti

- Node.js 18+
- Account Cloudflare (creatorshouseof@gmail.com)

## 1. Installa dipendenze

```bash
cd ~/ls-dashboard
npm install
```

## 2. Login Cloudflare

```bash
npx wrangler login
# Si apre il browser → autorizza l'account creatorshouseof@gmail.com
```

## 3. Crea il namespace KV

```bash
npx wrangler kv namespace create CACHE
```

Copia l'`id` restituito e sostituiscilo in `wrangler.toml`:

```toml
[[kv_namespaces]]
binding = "CACHE"
id = "INCOLLA_QUI_L_ID"
```

## 4. Configura i secret

```bash
# API key di LinkScale (Settings → API del progetto)
npx wrangler secret put LINKSCALE_API_KEY

# Project ID (visibile nell'URL del progetto LinkScale)
# Il tuo è: 7df316da-9ea3-459f-abb6-41fc2ccf4163
npx wrangler secret put LINKSCALE_PROJECT_ID

# URL CSV del funnel map (vedi sezione sotto)
npx wrangler secret put SHEETS_CSV_URL
```

### Verifica l'endpoint API LinkScale

L'API base è configurata in `wrangler.toml` come:
```toml
LINKSCALE_API_BASE = "https://api.linkscale.to/v1"
```
Verifica nelle impostazioni di LinkScale che l'endpoint sia corretto.
Se il path dei progetti è diverso (es. `/api/v1`), aggiornalo qui.

## 5. Google Sheets — Funnel Map

1. Crea un nuovo Google Sheet condiviso con il team
2. Intestazioni nella riga 1 (rispetta l'ordine esatto):

```
link_id | slug | dominio | cartella_ls | fase_funnel | destinazione | canale_sorgente | note
```

3. Fasi funnel accettate: `awareness` / `interest` / `consideration` / `conversion`

4. Pubblica come CSV:
   - **File → Condividi → Pubblica sul web**
   - Formato: **Valori separati da virgola (.csv)**
   - Copia il link generato

5. Imposta il secret `SHEETS_CSV_URL` con quel link.

### Esempio righe del funnel map

| link_id | slug | dominio | cartella_ls | fase_funnel | destinazione | canale_sorgente | note |
|---|---|---|---|---|---|---|---|
| 6a22f69a… | nicetomeetyou | yourlaura.me | -> OF | conversion | onlyfans.com | instagram | bio IG |
| 6a10655b… | home | lauretta.me | INSTAGRAM | awareness | telegram | instagram | link stories |
| … | … | … | TG | interest | onlyfans.com | telegram | link in bio TG |

## 6. Deploy

```bash
# Test locale
npm run dev

# Deploy in produzione
npm run deploy
```

Cloudflare assegna automaticamente un sottodominio tipo:
`https://ls-dashboard.TUO-ACCOUNT.workers.dev`

## 7. Svuota cache

Se aggiorni il funnel map o vuoi dati freschi prima della scadenza (2h):

```bash
curl -X POST https://ls-dashboard.TONSUB.workers.dev/api/cache/clear
```

## Architettura

```
Google Sheets CSV (funnel map)
         ↓
Cloudflare Worker (src/index.ts)
  ├── GET /                     → Dashboard HTML
  ├── GET /api/overview         → Stats progetto + sociale + geo
  ├── GET /api/folders          → Stats per cartella/canale
  ├── GET /api/links            → Lista link con CTR e click OF
  ├── GET /api/funnel-map       → Funnel map raw dallo Sheet
  └── POST /api/cache/clear     → Invalida cache KV
         ↓
Cloudflare KV (cache 2h)
         ↓
LinkScale REST API
```

## KPI tracciati

| Metrica | Fonte | Note |
|---|---|---|
| Visite reali | LinkScale stats | Bot esclusi |
| Visitatori unici | LinkScale stats | |
| Social source breakdown | LinkScale socialTraffic | IG, X, TikTok… |
| Click proxy OF | btn_v sui pulsanti OF nelle landing | Miglior stima conversione |
| CTR per link | of_clicks / visits | |
| Geo breakdown | LinkScale trafficByCountries | |
| Funnel drop-off | Calcolato tra stadi | Awareness → Social → Click OF → OF stimato |

Il **click proxy OF** compensa la perdita di attribuzione cookie di OF (~75%).
La stima finale OF applica un fattore 0.35 (25-50% range, valore mediano).
