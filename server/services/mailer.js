const router = require('express').Router();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const PushSubscription = require('../models/PushSubscription'); // PushSubscription model-ai import seyyavum
const auth = require('../middleware/auth');
const { strongPassword, isValidEmail } = require('../utils/validators');
const { sendMail } = require('../services/mailer');

const sign = (u) => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const pub = (u) => ({ id: u._id, name: u.name, email: u.email });
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const WEAK_MSG = 'கடவுச்சொல்லில் குறைந்தது 8 எழுத்துகள், ஒரு பெரிய எழுத்து, ஒரு சிறிய எழுத்து, ஒரு எண், ஒரு சிறப்பு குறியீடு இருக்க வேண்டும்';
const RESET_MINUTES = 15;

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if ([name, email, password].some((v) => typeof v !== 'string' || !v))
      return res.status(400).json({ message: 'அனைத்து புலங்களையும் நிரப்பவும்' });
    if (!isValidEmail(email)) return res.status(400).json({ message: 'சரியான மின்னஞ்சலை உள்ளிடவும்' });
    if (!strongPassword(password)) return res.status(400).json({ message: WEAK_MSG });
    if (await User.findOne({ email: email.toLowerCase() }))
      return res.status(409).json({ message: 'இந்த மின்னஞ்சல் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளது' });
    const user = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
    res.status(201).json({ token: sign(user), user: pub(user) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'பதிவு செய்ய முடியவில்லை' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string')
      return res.status(400).json({ message: 'தவறான உள்ளீடு' });
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await bcrypt.compare(password, user.password)))
      return res.status(401).json({ message: 'மின்னஞ்சல் அல்லது கடவுச்சொல் தவறு' });
    res.json({ token: sign(user), user: pub(user) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'உள்நுழைய முடியவில்லை' });
  }
});

router.get('/me', auth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ message: 'பயனர் கிடைக்கவில்லை' });
  res.json({ user: pub(user) });
});

/* ==========================================================
   FORGOT PASSWORD
   1) POST /forgot-password        -> emails a one-time link (valid 15 min)
   2) POST /reset-password/:token  -> sets the new password
   ========================================================== */
const forgotLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 5,
  message: { message: 'அதிக முறை முயற்சித்துவிட்டீர்கள். 15 நிமிடம் கழித்து மீண்டும் முயற்சிக்கவும்.' },
});
const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 10,
  message: { message: 'அதிக முறை முயற்சித்துவிட்டீர்கள். 15 நிமிடம் கழித்து மீண்டும் முயற்சிக்கவும்.' },
});

router.post('/forgot-password', forgotLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    if (!isValidEmail(email)) return res.status(400).json({ message: 'சரியான மின்னஞ்சலை உள்ளிடவும்' });

    // IMPORTANT (Vercel): do ALL the work BEFORE answering. On serverless hosting the
    // function is frozen as soon as the response is sent, so anything after it may never run.
    const user = await User.findOne({ email: email.toLowerCase() });
    if (user) {
      const token = crypto.randomBytes(32).toString('hex');
      user.resetPasswordToken = sha256(token);
      user.resetPasswordExpires = new Date(Date.now() + RESET_MINUTES * 60 * 1000);
      await user.save();

      const base = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').replace(/\/$/, '');
      const link = `${base}/reset-password/${token}`;
      await sendMail({
        to: user.email,
        subject: 'தைராய்டு மித்ரா – கடவுச்சொல் மாற்றும் இணைப்பு',
        text:
          `வணக்கம் ${user.name},\n\nகடவுச்சொல்லை மாற்ற கீழே உள்ள இணைப்பைத் திறக்கவும் (${RESET_MINUTES} நிமிடங்கள் மட்டுமே செல்லும்):\n${link}\n\n` +
          'நீங்கள் இதைக் கேட்கவில்லை என்றால், இந்த மின்னஞ்சலைப் புறக்கணியுங்கள். உங்கள் கடவுச்சொல் மாறாது.',
        html:
          `<p>வணக்கம் ${esc(user.name)},</p><p>கடவுச்சொல்லை மாற்ற கீழே உள்ள பொத்தானை அழுத்தவும். இந்த இணைப்பு ${RESET_MINUTES} நிமிடங்கள் மட்டுமே செல்லும்.</p>` +
          `<p><a href="${link}" style="background:#0f3d3e;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">கடவுச்சொல்லை மாற்று</a></p>` +
          '<p>நீங்கள் இதைக் கேட்கவில்லை என்றால், இந்த மின்னஞ்சலைப் புறக்கணியுங்கள். உங்கள் கடவுச்சொல் மாறாது.</p>',
      });
    }

    // Same answer whether or not the account exists
    res.json({ message: 'அந்த மின்னஞ்சல் பதிவு செய்யப்பட்டிருந்தால், கடவுச்சொல் மாற்றும் இணைப்பு அனுப்பப்பட்டுள்ளது. இன்பாக்ஸ் மற்றும் ஸ்பாம் பெட்டியைப் பாருங்கள்.' });
  } catch (e) {
    console.error('forgot-password error:', e.message);
    res.status(500).json({ message: 'இப்போது இணைப்பை அனுப்ப முடியவில்லை. சிறிது நேரம் கழித்து முயற்சிக்கவும்.' });
  }
});

router.post('/reset-password/:token', resetLimiter, async (req, res) => {
  try {
    const { password } = req.body;
    if (!strongPassword(password)) return res.status(400).json({ message: WEAK_MSG });

    const user = await User.findOne({
      resetPasswordToken: sha256(String(req.params.token)),
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordToken +resetPasswordExpires');
    if (!user) return res.status(400).json({ message: 'இந்த இணைப்பு தவறானது அல்லது காலாவதியாகிவிட்டது. மீண்டும் புதிய இணைப்பைக் கேளுங்கள்.' });

    user.password = await bcrypt.hash(password, 10);
    user.resetPasswordToken = undefined; // one-time use
    user.resetPasswordExpires = undefined;
    await user.save();
    res.json({ message: 'கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது. இப்போது புதிய கடவுச்சொல்லுடன் உள்நுழையலாம்.' });
  } catch (e) {
    console.error('reset-password error:', e.message);
    res.status(500).json({ message: 'கடவுச்சொல்லை மாற்ற முடியவில்லை' });
  }
});

// ==========================================
// MUKKIYAM: Push Subscription Save Pannum Route
// ==========================================
router.post('/save-subscription', auth, async (req, res) => {
  try {
    const subscription = req.body;
    if (!subscription || !subscription.endpoint) {
      return res.status(400).json({ message: 'Invalid subscription data' });
    }

    // Orey user-kku multiple devices irundhal update seyyavum allathu puthusa create seyyavum
    await PushSubscription.findOneAndUpdate(
      { user: req.userId, endpoint: subscription.endpoint },
      { user: req.userId, ...subscription },
      { upsert: true, new: true }
    );

    res.status(200).json({ success: true, message: 'Push subscription saved successfully' });
  } catch (e) {
    console.error('Save subscription error:', e);
    res.status(500).json({ message: 'Failed to save subscription' });
  }
});

module.exports = router;