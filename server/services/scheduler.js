const cron = require('node-cron');
const Reminder = require('../models/Reminder');
const Notification = require('../models/Notification');
const { pushToUser } = require('./push');

const TZ = process.env.APP_TIMEZONE || 'Asia/Kolkata';

function nowParts() {
  const d = new Date();
  const time = d.toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false });
  const date = d.toLocaleDateString('en-CA', { timeZone: TZ }); // YYYY-MM-DD
  return { time: time.replace('24:', '00:'), date };
}

async function tick() {
  const { time, date } = nowParts();
  const due = await Reminder.find({
    enabled: true,
    time,
    lastSentOn: { $ne: date },
    $or: [{ repeat: 'daily' }, { repeat: 'once', date }],
  });
  for (const r of due) {
    await Notification.create({ user: r.user, type: r.type, title: r.title, message: r.message });
    await pushToUser(r.user, { title: r.title, body: r.message, url: '/reminders' });
    r.lastSentOn = date;
    if (r.repeat === 'once') r.enabled = false;
    await r.save();
  }
}

module.exports = function startScheduler() {
  cron.schedule('* * * * *', () => tick().catch((e) => console.error('scheduler', e)), { timezone: TZ });
  console.log(`⏰ Reminder scheduler running (${TZ})`);
};
module.exports.nowParts = nowParts;
