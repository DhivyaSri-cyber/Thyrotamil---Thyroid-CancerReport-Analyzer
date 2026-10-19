const nodemailer = require('nodemailer');

// On Vercel / production we must never "pretend" to send: fail loudly instead.
const isProd = process.env.NODE_ENV === 'production' || !!process.env.VERCEL;

let transporter; // undefined = not created yet, null = SMTP not configured

function getTransporter() {
  if (transporter !== undefined) return transporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    const port = Number(SMTP_PORT) || 465;
    transporter = nodemailer.createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
  } else {
    transporter = null;
  }
  return transporter;
}

async function sendMail({ to, subject, text, html }) {
  const t = getTransporter();
  if (!t) {
    if (isProd) {
      console.error('Email NOT sent: SMTP_HOST / SMTP_USER / SMTP_PASS are missing in the environment variables.');
      throw new Error('SMTP configuration is incomplete.');
    }
    // Local development only: print the email (with the reset link) in the terminal
    console.log('\n📧 [DEV MODE - SMTP not configured, email not sent]\nTo: ' + to + '\nSubject: ' + subject + '\n\n' + text + '\n');
    return { dev: true };
  }

  const info = await t.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text, html });
  console.log('SMTP sendMail completed:', {
    messageId: info.messageId,
    acceptedCount: (info.accepted || []).length,
    rejectedCount: (info.rejected || []).length,
  });
  if (!info.accepted || info.accepted.length === 0) throw new Error('The email server did not accept the recipient.');
  return info;
}

// Used by routes/auth.js: sendResetEmail(email, resetUrl)
async function sendResetEmail(email, resetUrl) {
  return sendMail({
    to: email,
    subject: 'தைராய்டு மித்ரா – கடவுச்சொல் மாற்றும் இணைப்பு',
    text: [
      'வணக்கம்!', '',
      'உங்கள் கணக்கின் கடவுச்சொல்லை மாற்ற கீழே உள்ள இணைப்பைத் திறக்கவும்.', '',
      resetUrl, '',
      'இந்த இணைப்பு 15 நிமிடங்கள் மட்டுமே செயல்படும்.',
      'நீங்கள் இந்தக் கோரிக்கையைச் செய்யவில்லை என்றால், இந்த மின்னஞ்சலைப் புறக்கணிக்கவும்.',
    ].join('\n'),
  });
}

module.exports = { sendMail, sendResetEmail };