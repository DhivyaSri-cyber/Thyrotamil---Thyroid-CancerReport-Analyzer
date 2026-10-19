const router = require('express').Router();
const auth = require('../middleware/auth');
const Notification = require('../models/Notification');
const Reminder = require('../models/Reminder');
const PushSubscription = require('../models/PushSubscription');
const { pushToUser, pushEnabled } = require('../services/push');

router.get('/vapid-public-key', (req, res) => {
  res.json({ key: pushEnabled ? process.env.VAPID_PUBLIC_KEY : null });
});

router.use(auth);

/* ---- push subscription ---- */
router.post('/subscribe', async (req, res) => {
  const { endpoint, keys } = req.body || {};
  if (!endpoint || !keys) return res.status(400).json({ message: 'தவறான சந்தா' });
  await PushSubscription.findOneAndUpdate({ endpoint }, { user: req.userId, endpoint, keys }, { upsert: true });
  res.json({ ok: true });
});

router.post('/unsubscribe', async (req, res) => {
  await PushSubscription.deleteOne({ endpoint: req.body.endpoint, user: req.userId });
  res.json({ ok: true });
});

router.post('/test', async (req, res) => {
  await Notification.create({ user: req.userId, type: 'custom', title: '🔔 சோதனை அறிவிப்பு', message: 'அறிவிப்புகள் சரியாக வேலை செய்கின்றன!' });
  await pushToUser(req.userId, { title: '🔔 சோதனை அறிவிப்பு', body: 'அறிவிப்புகள் சரியாக வேலை செய்கின்றன!', url: '/reminders' });
  res.json({ ok: true });
});

/* ---- in-app notifications ---- */
router.get('/', async (req, res) => {
  const items = await Notification.find({ user: req.userId }).sort({ createdAt: -1 }).limit(30);
  res.json(items);
});

router.post('/read-all', async (req, res) => {
  await Notification.updateMany({ user: req.userId, read: false }, { read: true });
  res.json({ ok: true });
});

/* ---- reminders CRUD ---- */
const reminders = require('express').Router();
reminders.use(auth);

reminders.get('/', async (req, res) => {
  res.json(await Reminder.find({ user: req.userId }).sort({ time: 1 }));
});

reminders.post('/', async (req, res) => {
  const { title, message, time, repeat, date, type } = req.body;
  if (!title || !/^\d{2}:\d{2}$/.test(time || '')) return res.status(400).json({ message: 'தலைப்பு மற்றும் நேரத்தை உள்ளிடவும்' });
  if (repeat === 'once' && !date) return res.status(400).json({ message: 'தேதியைத் தேர்ந்தெடுக்கவும்' });
  const r = await Reminder.create({ user: req.userId, title, message, time, repeat: repeat || 'daily', date, type: type || 'custom' });
  res.status(201).json(r);
});

reminders.patch('/:id', async (req, res) => {
  const allowed = ['title', 'message', 'time', 'enabled', 'repeat', 'date'];
  const update = Object.fromEntries(Object.entries(req.body).filter(([k]) => allowed.includes(k)));
  const r = await Reminder.findOneAndUpdate({ _id: req.params.id, user: req.userId }, update, { new: true });
  if (!r) return res.status(404).json({ message: 'நினைவூட்டல் கிடைக்கவில்லை' });
  res.json(r);
});

reminders.delete('/:id', async (req, res) => {
  await Reminder.deleteOne({ _id: req.params.id, user: req.userId });
  res.json({ ok: true });
});

module.exports = { notifications: router, reminders };
