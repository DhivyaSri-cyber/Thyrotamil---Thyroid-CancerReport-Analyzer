const router = require('express').Router();
const crypto = require('crypto');
const { tick } = require('../services/scheduler');

// Vercel cannot keep a timer running, so an outside scheduler (cron-job.org) calls this
// address every minute. It is protected by the secret CRON_SECRET.
function authorized(req) {
  const secret = process.env.CRON_SECRET || '';
  if (!secret) return false;
  const bearer = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const given = String(bearer || req.headers['x-cron-key'] || req.query.key || '');
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

router.get('/reminders', async (req, res) => {
  if (!authorized(req)) return res.status(401).json({ ok: false });
  try {
    const sent = await tick();
    res.json({ ok: true, sent });
  } catch (e) {
    console.error('cron reminders error:', e.message);
    res.status(500).json({ ok: false });
  }
});

module.exports = router;