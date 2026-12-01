const CONTENT_ROW_ID = 'main';

function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !key) {
    return null;
  }
  return { url, key };
}

async function getPortfolioContent() {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    const err = new Error('Database is not configured.');
    err.code = 'NOT_CONFIGURED';
    throw err;
  }

  const endpoint = `${cfg.url}/rest/v1/portfolio_content?id=eq.${CONTENT_ROW_ID}&select=data,updated_at`;
  const res = await fetch(endpoint, {
    method: 'GET',
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
      Accept: 'application/json'
    }
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase GET failed (${res.status}): ${text}`);
  }

  const rows = await res.json();
  if (!Array.isArray(rows) || rows.length === 0) {
    return null;
  }
  return rows[0];
}

async function upsertPortfolioContent(data) {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    const err = new Error('Database is not configured.');
    err.code = 'NOT_CONFIGURED';
    throw err;
  }

  const endpoint = `${cfg.url}/rest/v1/portfolio_content`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=representation'
    },
    body: JSON.stringify({
      id: CONTENT_ROW_ID,
      data,
      updated_at: new Date().toISOString()
    })
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase UPSERT failed (${res.status}): ${text}`);
  }

  const rows = await res.json();
  return Array.isArray(rows) && rows[0] ? rows[0] : { id: CONTENT_ROW_ID, data };
}

module.exports = {
  getSupabaseConfig,
  getPortfolioContent,
  upsertPortfolioContent
};
