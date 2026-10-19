const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const User = require('../models/User');
const PushSubscription = require('../models/PushSubscription');
const auth = require('../middleware/auth');

const { validatePassword } = require('../utils/validators');
const { sendResetEmail } = require('../services/mailer');

const sign = (user) =>
  jwt.sign(
    { id: user._id },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

const pub = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
});

const isValidEmail = (email) =>
  typeof email === 'string' &&
  /^\S+@\S+\.\S+$/.test(email.trim());

const genericResetMessage =
  'இந்த மின்னஞ்சல் பதிவு செய்யப்பட்டிருந்தால், கடவுச்சொல் மாற்றும் இணைப்பு அனுப்பப்படும்.';

// REGISTER
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    if (
      typeof name !== 'string' ||
      !name.trim() ||
      !isValidEmail(email) ||
      typeof password !== 'string'
    ) {
      return res.status(400).json({
        message: 'சரியான விவரங்களை உள்ளிடவும்.',
      });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({
        message:
          'கடவுச்சொல்லில் குறைந்தது 8 எழுத்துகள், ஒரு பெரிய எழுத்து, ஒரு சிறிய எழுத்து, ஒரு எண் மற்றும் ஒரு சிறப்புக் குறி இருக்க வேண்டும்.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: 'இந்த மின்னஞ்சல் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளது.',
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: await bcrypt.hash(password, 10),
    });

    return res.status(201).json({
      token: sign(user),
      user: pub(user),
    });
  } catch (error) {
    console.error('Register error:', error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: 'இந்த மின்னஞ்சல் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளது.',
      });
    }

    return res.status(500).json({
      message: 'பதிவு செய்ய முடியவில்லை.',
    });
  }
});

// LOGIN
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};

    const normalizedEmail = isValidEmail(email)
      ? email.trim().toLowerCase()
      : '';

    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (
      !user ||
      typeof password !== 'string' ||
      !(await bcrypt.compare(password, user.password))
    ) {
      return res.status(401).json({
        message: 'மின்னஞ்சல் அல்லது கடவுச்சொல் தவறு.',
      });
    }

    return res.json({
      token: sign(user),
      user: pub(user),
    });
  } catch (error) {
    console.error('Login error:', error);

    return res.status(500).json({
      message: 'உள்நுழைய முடியவில்லை.',
    });
  }
});

// FORGOT PASSWORD
router.post('/forgot-password', async (req, res) => {
  let user;

  try {
    const { email } = req.body || {};

    if (!isValidEmail(email)) {
      return res.status(200).json({
        message: genericResetMessage,
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    user = await User.findOne({
      email: normalizedEmail,
    });

    // Do not reveal whether an account exists.
    if (!user) {
      return res.status(200).json({
        message: genericResetMessage,
      });
    }

    // Generate a cryptographically secure reset token.
    const rawToken = crypto.randomBytes(32).toString('hex');

    const tokenHash = crypto
      .createHash('sha256')
      .update(rawToken)
      .digest('hex');

    user.resetPasswordToken = tokenHash;
    user.resetPasswordExpires = new Date(
      Date.now() + 15 * 60 * 1000
    );

    await user.save();

    const clientOrigin = (
      process.env.CLIENT_ORIGIN || 'http://localhost:5173'
    ).replace(/\/+$/, '');

    const resetUrl = clientOrigin + '/reset-password/' + rawToken;

    try {
      await sendResetEmail(user.email, resetUrl);
    } catch (mailError) {
      // Invalidate the token if delivery fails.
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;

      await user.save();

      console.error('Password reset email error:', mailError);

      return res.status(500).json({
        message: 'மின்னஞ்சல் அனுப்ப முடியவில்லை. பின்னர் முயற்சிக்கவும்.',
      });
    }

    return res.status(200).json({
      message: genericResetMessage,
    });
  } catch (error) {
    console.error('Forgot-password error:', error);

    return res.status(500).json({
      message: 'கோரிக்கையைச் செயல்படுத்த முடியவில்லை.',
    });
  }
});

// RESET PASSWORD
router.post('/reset-password/:token', async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body || {};

    if (
      typeof token !== 'string' ||
      !/^[a-f0-9]{64}$/i.test(token)
    ) {
      return res.status(400).json({
        message: 'இந்த இணைப்பு தவறானது அல்லது காலாவதியானது.',
      });
    }

    if (
      typeof password !== 'string' ||
      !validatePassword(password)
    ) {
      return res.status(400).json({
        message:
          'கடவுச்சொல்லில் குறைந்தது 8 எழுத்துகள், ஒரு பெரிய எழுத்து, ஒரு சிறிய எழுத்து, ஒரு எண் மற்றும் ஒரு சிறப்புக் குறி இருக்க வேண்டும்.',
      });
    }

    const tokenHash = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    const user = await User.findOne({
      resetPasswordToken: tokenHash,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({
        message: 'இந்த இணைப்பு தவறானது அல்லது காலாவதியானது.',
      });
    }

    user.password = await bcrypt.hash(password, 10);

    // A reset link can be used only once.
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;

    await user.save();

    return res.status(200).json({
      message:
        'கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது. இப்போது உள்நுழையலாம்.',
    });
  } catch (error) {
    console.error('Reset-password error:', error);

    return res.status(500).json({
      message: 'கடவுச்சொல்லை மாற்ற முடியவில்லை.',
    });
  }
});

// GET CURRENT USER
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({
        message: 'பயனர் கிடைக்கவில்லை.',
      });
    }

    return res.json({
      user: pub(user),
    });
  } catch (error) {
    console.error('Get user error:', error);

    return res.status(500).json({
      message: 'பயனர் விவரங்களைப் பெற முடியவில்லை.',
    });
  }
});

// SAVE PUSH SUBSCRIPTION
router.post('/save-subscription', auth, async (req, res) => {
  try {
    const subscription = req.body;

    if (
      !subscription ||
      typeof subscription.endpoint !== 'string' ||
      !subscription.endpoint
    ) {
      return res.status(400).json({
        message: 'சரியான அறிவிப்பு விவரங்களை வழங்கவும்.',
      });
    }

    await PushSubscription.findOneAndUpdate(
      {
        user: req.userId,
        endpoint: subscription.endpoint,
      },
      {
        $set: {
          user: req.userId,
          ...subscription,
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Push subscription saved successfully',
    });
  } catch (error) {
    console.error('Save subscription error:', error);

    return res.status(500).json({
      message: 'Failed to save subscription',
    });
  }
});

// TEMPORARY - delete after testing
router.get('/debug-mail', async (req, res) => {
  const nodemailer = require('nodemailer');
  const e = process.env;
  const port = Number(e.SMTP_PORT) || 465;
  const info = {
    hasSMTP_HOST: !!e.SMTP_HOST,
    hasSMTP_USER: !!e.SMTP_USER,
    hasSMTP_PASS: !!e.SMTP_PASS,
    passLength: (e.SMTP_PASS || '').length, // a Gmail App Password has 16 characters
    port,
    clientOrigin: e.CLIENT_ORIGIN || '(missing)',
    mongoHasDbName: /^mongodb(\+srv)?:\/\/[^/]+\/[^/?]+/.test(e.MONGODB_URI || ''),
    users: await User.countDocuments().catch(() => 'db error'),
  };
  try {
    const t = nodemailer.createTransport({ host: e.SMTP_HOST, port, secure: port === 465, auth: { user: e.SMTP_USER, pass: e.SMTP_PASS } });
    await t.verify();
    info.smtpLogin = 'OK';
  } catch (err) {
    info.smtpLogin = 'FAILED: ' + err.message;
  }
  res.json(info);
});
module.exports = router;

