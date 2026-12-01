const { verifyPassword, setSessionCookie } = require('../_lib/auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!process.env.ADMIN_PASSWORD || !process.env.SESSION_SECRET) {
    return res.status(503).json({
      error: 'Server authentication is not configured. Set ADMIN_PASSWORD and SESSION_SECRET.'
    });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const password = typeof body.password === 'string' ? body.password.trim() : '';

  if (!password || !verifyPassword(password)) {
    return res.status(401).json({ error: 'Invalid password.' });
  }

  setSessionCookie(req, res);
  return res.status(200).json({ authenticated: true });
};
