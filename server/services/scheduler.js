const cron = require('node-cron');
const Reminder = require('../models/Reminder');
const Notification = require('../models/Notification');
const { pushToUser } = require('./push');

const TZ = process.env.APP_TIMEZONE || 'Asia/Kolkata';
const GRACE_MINUTES = 3; // still send if the outside scheduler is a few minutes late

function nowParts() {
  const d = new Date();
  const time = d.toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false });
  const date = d.toLocaleDateString('en-CA', { timeZone: TZ }); // YYYY-MM-DD
  return { time: time.replace('24:', '00:'), date };
}

const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + m;
};

// Sends every reminder that is due right now. Returns how many were sent.
async function tick() {
  const { time, date } = nowParts();
  const nowMin = toMinutes(time);

  const candidates = await Reminder.find({
    enabled: true,
    lastSentOn: { $ne: date },
    $or: [{ repeat: 'daily' }, { repeat: 'once', date }],
  });
  const due = candidates.filter((r) => {
    const late = nowMin - toMinutes(r.time);
    return late >= 0 && late <= GRACE_MINUTES;
  });

  let sent = 0;
  for (const r of due) {
    // "Claim" the reminder first, so two overlapping runs can never send it twice
    const claimed = await Reminder.findOneAndUpdate(
      { _id: r._id, lastSentOn: { $ne: date } },
      { $set: { lastSentOn: date, ...(r.repeat === 'once' ? { enabled: false } : {}) } }
    );
    if (!claimed) continue;
    await Notification.create({ user: r.user, type: r.type, title: r.title, message: r.message });
    await pushToUser(r.user, { title: r.title, body: r.message, url: '/reminders' });
    sent++;
  }
  return sent;
}

// Local computer / always-on server: run the check every minute by itself
module.exports = function startScheduler() {
  cron.schedule('* * * * *', () => tick().catch((e) => console.error('scheduler', e)), { timezone: TZ });
  console.log(`⏰ Reminder scheduler running (${TZ})`);
};
module.exports.nowParts = nowParts;
module.exports.tick = tick;