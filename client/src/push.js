import { api } from './api.js';

const b64ToUint8 = (b64) => {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
};

export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export async function isSubscribed() {
  if (!pushSupported()) return false;
  const reg = await navigator.serviceWorker.ready;
  return !!(await reg.pushManager.getSubscription());
}

export async function enablePush() {
  if (!pushSupported()) throw new Error('உங்கள் உலாவி புஷ் அறிவிப்புகளை ஆதரிக்கவில்லை');
  const { key } = await api.vapidKey();
  if (!key) throw new Error('சேவையகத்தில் VAPID விசைகள் அமைக்கப்படவில்லை');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('அறிவிப்பு அனுமதி மறுக்கப்பட்டது');
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToUint8(key) });
  await api.subscribe(sub.toJSON());
}

export async function disablePush() {
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();
  if (sub) { await api.unsubscribe(sub.endpoint); await sub.unsubscribe(); }
}
