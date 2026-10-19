const nodemailer = require('nodemailer');

async function sendResetEmail(email, resetUrl) {
  const {
    SMTP_HOST,
    SMTP_PORT,
    SMTP_USER,
    SMTP_PASS,
    MAIL_FROM,
  } = process.env;

  // Check whether SMTP credentials are configured.
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    console.error(
      'Password reset email failed: SMTP environment variables are missing.'
    );

    throw new Error('SMTP configuration is incomplete.');
  }

  const port = Number(SMTP_PORT || 465);

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });

  console.log('SMTP configured. Attempting to send reset email.');

  const info = await transporter.sendMail({
    from: MAIL_FROM || SMTP_USER,
    to: email,
    subject: 'Thyroid Mithra - Password Reset',
    text: [
      'வணக்கம்!',
      '',
      'உங்கள் கணக்கின் கடவுச்சொல்லை மாற்ற கீழே உள்ள இணைப்பைத் திறக்கவும்.',
      '',
      resetUrl,
      '',
      'இந்த இணைப்பு 15 நிமிடங்கள் மட்டுமே செயல்படும்.',
      'நீங்கள் இந்தக் கோரிக்கையைச் செய்யவில்லை என்றால், இந்த மின்னஞ்சலைப் புறக்கணிக்கவும்.',
    ].join('\n'),
  });

  console.log('SMTP sendMail completed:', {
    messageId: info.messageId,
    acceptedCount: info.accepted.length,
    rejectedCount: info.rejected.length,
  });

  if (info.accepted.length === 0) {
    throw new Error('The email server did not accept the recipient.');
  }

  return info;
}

module.exports = { sendResetEmail };
