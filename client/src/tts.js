/* Tamil text-to-speech using the browser's Web Speech API (speechSynthesis) */
export const ttsSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export function findTamilVoice() {
  if (!ttsSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  return voices.find((v) => v.lang?.toLowerCase().startsWith('ta')) || null;
}

// Chrome cuts long utterances, so we speak sentence-sized chunks one after another
function chunk(text, max = 180) {
  const sentences = text.replace(/\s+/g, ' ').match(/[^.!?।]+[.!?।]?/g) || [text];
  const out = [];
  let cur = '';
  for (const s of sentences) {
    if ((cur + s).length > max && cur) { out.push(cur.trim()); cur = ''; }
    cur += s + ' ';
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

let token = 0;

export function speak(text, { onEnd, onError } = {}) {
  if (!ttsSupported()) return onError?.('unsupported');
  const synth = window.speechSynthesis;
  synth.cancel();
  const my = ++token;
  const parts = chunk(text);
  const voice = findTamilVoice();
  let i = 0;
  const next = () => {
    if (my !== token) return;
    if (i >= parts.length) return onEnd?.();
    const u = new SpeechSynthesisUtterance(parts[i++]);
    u.lang = 'ta-IN';
    if (voice) u.voice = voice;
    u.rate = 0.9;
    u.onend = next;
    u.onerror = (e) => { if (e.error !== 'canceled' && e.error !== 'interrupted') onError?.(e.error); };
    synth.speak(u);
  };
  next();
}

export function stopSpeaking() {
  token++;
  if (ttsSupported()) window.speechSynthesis.cancel();
}
