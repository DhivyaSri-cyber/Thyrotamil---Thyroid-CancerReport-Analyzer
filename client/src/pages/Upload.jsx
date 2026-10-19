import { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';

const STEPS = ['கோப்பு பதிவேற்றப்படுகிறது…', 'உரையைப் பிரித்தெடுக்கிறது (OCR)…', 'Gemini AI பகுப்பாய்வு செய்கிறது…', 'தமிழில் விளக்கம் தயாராகிறது…'];

export default function Upload() {
  const nav = useNavigate();
  const input = useRef(null);
  const [file, setFile] = useState(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 4500);
    return () => clearInterval(t);
  }, [busy]);

  const pick = (f) => {
    setErr('');
    if (!f) return;
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(f.type)) return setErr('PDF, JPG அல்லது PNG கோப்பை மட்டும் தேர்ந்தெடுக்கவும்.');
    if (f.size > 10 * 1024 * 1024) return setErr('கோப்பு 10 MB-க்கு மிகாமல் இருக்க வேண்டும்.');
    setFile(f);
  };

  const submit = async () => {
    setBusy(true); setStep(0); setErr('');
    try {
      const { id } = await api.uploadReport(file);
      nav(`/reports/${id}`);
    } catch (e) { setErr(e.message); setBusy(false); }
  };

  return (
    <main className="page narrow">
      <h1 className="page-title">தைராய்டு புற்றுநோய் தொடர்பான முடிவைப் பதிவேற்றவும்</h1>
      <p className="muted small">இவற்றைப் பதிவேற்றலாம்: பயாப்சி (FNAC), கழுத்து அல்ட்ராசவுண்ட், அறுவை சிகிச்சைக்குப் பின் திசு பரிசோதனை, Tg / Calcitonin / CEA போன்ற ரத்தப் பரிசோதனை, அயோடின் ஸ்கேன், PET-CT, மரபணு பரிசோதனை.</p>
      <div
        className={`drop ${drag ? 'over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}
        onClick={() => !busy && input.current.click()}
        role="button" tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && input.current.click()}
      >
        <input ref={input} type="file" accept=".pdf,.jpg,.jpeg,.png" hidden onChange={(e) => pick(e.target.files[0])} />
        <div className="drop-icon">📄</div>
        {file ? <p><b>{file.name}</b><br /><span className="muted small">{(file.size / 1024).toFixed(0)} KB</span></p> :
          <p><b>கோப்பை இங்கே இழுத்து விடவும்</b><br /><span className="muted">அல்லது தேர்ந்தெடுக்க கிளிக் செய்யவும் · PDF / JPG / PNG</span></p>}
      </div>
      {err && <p className="error" role="alert">{err}</p>}
      {busy ? (
        <div className="progress" aria-live="polite">
          <div className="spinner" />
          <p>{STEPS[step]}</p>
          <small className="muted">இதற்கு 10–30 வினாடிகள் ஆகலாம்.</small>
        </div>
      ) : (
        <button className="btn primary block" disabled={!file} onClick={submit}>பகுப்பாய்வு செய்</button>
      )}
      <p className="muted small note-privacy">உங்கள் கோப்பு சேவையகத்தில் சேமிக்கப்படாது; பகுப்பாய்வு முடிவுகள் மட்டும் உங்கள் வரலாற்றில் சேமிக்கப்படும்.</p>
    </main>
  );
}