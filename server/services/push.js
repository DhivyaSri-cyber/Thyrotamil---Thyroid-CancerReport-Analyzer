const webpush = require('web-push');
const PushSubscription = require('../models/PushSubscription');

const enabled = !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
if (enabled) {
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:admin@example.com',
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
} else {
  console.warn('⚠️  VAPID keys missing – browser push disabled (in-app notifications still work). Run: npm run vapid');
}

async function pushToUser(userId, payload) {
  if (!enabled) return;
  const subs = await PushSubscription.find({ user: userId });
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify(payload));
      } catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) await s.deleteOne(); // expired subscription
        else console.warn('push error', e.statusCode || e.message);
      }
    })
  );
}

module.exports = { pushToUser, pushEnabled: enabled };
