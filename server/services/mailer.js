const nodemailer = require('nodemailer');

async function sendResetEmail(email, resetUrl) {
const {
SMTP_HOST,
SMTP_PORT,
SMTP_USER,
SMTP_PASS,
MAIL_FROM,
} = process.env;

if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
console.log('\n[DEV MODE] Password reset requested');
console.log('Email:', email);
console.log('Reset link:', resetUrl);
console.log('This link expires after 15 minutes.\n');
return;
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

await transporter.sendMail({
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
}

module.exports = { sendResetEmail };
