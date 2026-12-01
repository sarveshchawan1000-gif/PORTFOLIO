const { getSession } = require('./_lib/auth');
const { getPortfolioContent, upsertPortfolioContent } = require('./_lib/supabase');

function validateContentPayload(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return 'Content payload must be a JSON object.';
  }
  if (!data.personal || typeof data.personal !== 'object') {
    return 'Missing required "personal" section.';
  }
  if (!String(data.personal.name || '').trim()) {
    return 'Personal name is required.';
  }
  if (!data.about || typeof data.about !== 'object') {
    return 'Missing required "about" section.';
  }
  if (!Array.isArray(data.projects)) {
    return '"projects" must be an array.';
  }
  if (!Array.isArray(data.skills)) {
    return '"skills" must be an array.';
  }
  if (!Array.isArray(data.journey)) {
    return '"journey" must be an array.';
  }
  if (!data.contact || typeof data.contact !== 'object') {
    return 'Missing required "contact" section.';
  }
  if (data.openSource !== undefined) {
    if (!data.openSource || typeof data.openSource !== 'object' || !Array.isArray(data.openSource.prs)) {
      return '"openSource" must contain a "prs" array.';
    }
  }
  if (data.achievements !== undefined && !Array.isArray(data.achievements)) {
    return '"achievements" must be an array.';
  }
  return null;
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method === 'GET') {
    try {
      const row = await getPortfolioContent();
      if (!row || !row.data) {
        return res.status(404).json({ error: 'No stored content found yet.' });
      }
      return res.status(200).json({
        data: row.data,
        updated_at: row.updated_at || null
      });
    } catch (err) {
      if (err.code === 'NOT_CONFIGURED') {
        return res.status(503).json({ error: 'Content database is not configured.' });
      }
      console.error('GET /api/content error:', err.message);
      return res.status(502).json({ error: 'Failed to load content from database.' });
    }
  }

  if (req.method === 'PUT' || req.method === 'POST') {
    const session = getSession(req);
    if (!session) {
      return res.status(401).json({ error: 'Authentication required. Please log in again.' });
    }

    let payload;
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      payload = body && body.data ? body.data : body;
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }

    const validationError = validateContentPayload(payload);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    try {
      const saved = await upsertPortfolioContent(payload);
      return res.status(200).json({
        ok: true,
        updated_at: saved.updated_at || new Date().toISOString(),
        data: saved.data
      });
    } catch (err) {
      if (err.code === 'NOT_CONFIGURED') {
        return res.status(503).json({
          error: 'Database is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel.'
        });
      }
      console.error('PUT /api/content error:', err.message);
      return res.status(502).json({ error: 'Failed to save content to database.' });
    }
  }

  res.setHeader('Allow', 'GET, PUT, POST');
  return res.status(405).json({ error: 'Method not allowed' });
};
