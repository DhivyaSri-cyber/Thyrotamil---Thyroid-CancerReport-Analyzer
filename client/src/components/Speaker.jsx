import { useEffect, useState } from 'react';
import { speak, stopSpeaking, ttsSupported, findTamilVoice } from '../tts.js';

/** Button that reads Tamil text aloud with the Web Speech API */
export default function Speaker({ text, label = 'குரலில் கேளுங்கள்', small = false }) {
  const [playing, setPlaying] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => () => stopSpeaking(), []);
  useEffect(() => { if (ttsSupported()) window.speechSynthesis.getVoices(); }, []);

  if (!ttsSupported()) return <span className="muted small">இந்த உலாவி குரல் வசதியை ஆதரிக்கவில்லை (Chrome / Edge பயன்படுத்தவும்).</span>;

  const toggle = () => {
    if (playing) { stopSpeaking(); setPlaying(false); return; }
    setErr('');
    if (!findTamilVoice()) {
      setErr('உங்கள் சாதனத்தில் தமிழ் குரல் நிறுவப்படவில்லை. Settings → Language/Speech-ல் தமிழ் குரலைச் சேர்க்கவும்.');
    }
    setPlaying(true);
    speak(text, { onEnd: () => setPlaying(false), onError: () => setPlaying(false) });
  };

  return (
    <span className="speaker">
      <button className={`btn ${small ? 'sm' : ''} ${playing ? 'danger' : 'accent'}`} onClick={toggle}>
        {playing ? '⏹ நிறுத்து' : `🔊 ${label}`}
      </button>
      {err && <small className="warn">{err}</small>}
    </span>
  );
}
