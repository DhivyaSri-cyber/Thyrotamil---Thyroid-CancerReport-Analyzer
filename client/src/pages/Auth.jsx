import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';

const RULES = [
  { id: 'len', label: 'குறைந்தது 8 எழுத்துகள்', test: (p) => p.length >= 8 },
  { id: 'upper', label: 'ஒரு பெரிய எழுத்து (A-Z)', test: (p) => /[A-Z]/.test(p) },
  { id: 'lower', label: 'ஒரு சிறிய எழுத்து (a-z)', test: (p) => /[a-z]/.test(p) },
  { id: 'num', label: 'ஒரு எண் (0-9)', test: (p) => /\d/.test(p) },
  { id: 'sym', label: 'ஒரு சிறப்பு குறியீடு (@ # $ ! %)', test: (p) => /[^A-Za-z0-9]/.test(p) },
];

export default function Auth({ mode }) {
  const isReg = mode === 'register';
  const { login } = useAuth();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const passOk = RULES.every((r) => r.test(f.password));
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (isReg && !passOk) return setErr('கடவுச்சொல் அனைத்து நிபந்தனைகளையும் பூர்த்தி செய்ய வேண்டும்.');
    setBusy(true);
    try {
      const data = isReg ? await api.register(f) : await api.login(f);
      await login(data);
    } catch (e2) { setErr(e2.message); }
    setBusy(false);
  };

  return (
    <div className="auth">
      <section className="auth-hero">
        <div className="hero-mark">🦋</div>
        <h1>உங்கள் தைராய்டு அறிக்கை, உங்கள் தமிழில்.</h1>
        <p>அறிக்கையைப் பதிவேற்றுங்கள்.அளவுகள் என்ன சொல்கின்றன என்பதை எளிய தமிழில் படித்து, குரலில் கேளுங்கள்.</p>
        <ul>
          <li>தமிழ் விளக்கம் – எழுத்திலும்,குரலிலும்.</li>
          <li>உங்களுக்கான உணவு மற்றும் உடற்பயிற்சி வழிகாட்டுதல்.</li>
          <li>மருத்துவ வரலாறு சேமிப்பு மற்றும் நினைவூட்டல்கள்.</li>
        </ul>
      </section>
      <form className="auth-card" onSubmit={submit}>
        <h2>{isReg ? 'புதிய கணக்கு உருவாக்குங்கள்' : 'வணக்கம் 🙏🏻'}</h2>
        {isReg && (
          <label>நோயாளியின் பெயர்
            <input value={f.name} onChange={set('name')} required autoComplete="name" />
          </label>
        )}
        <label>மின்னஞ்சல்
          <input type="email" value={f.email} onChange={set('email')} required autoComplete="email" />
        </label>
        <label>கடவுச்சொல்
          <span className="pw-wrap">
            <input type={show ? 'text' : 'password'} value={f.password} onChange={set('password')} required
              minLength={isReg ? 8 : undefined} autoComplete={isReg ? 'new-password' : 'current-password'} />
            <button type="button" className="pw-toggle" onClick={() => setShow(!show)}>
              {show ? 'மறை' : 'காட்டு'}
            </button>
          </span>
        </label>
        {isReg && (
          <ul className="rules" aria-live="polite">
            {RULES.map((r) => (
              <li key={r.id} className={r.test(f.password) ? 'ok' : ''}>
                <span aria-hidden="true">{r.test(f.password) ? '✔' : '○'}</span> {r.label}
              </li>
            ))}
          </ul>
        )}
        {!isReg && (
          <p style={{ textAlign: 'right', marginTop: '6px' }}>
            <button
      type="button"
      onClick={() => window.location.href = '/forgot-password'}
      style={{
        background: 'none',
        border: 'none',
        color: 'inherit',
        cursor: 'pointer',
        textDecoration: 'underline',
        padding: 0,
        fontSize: '14px',
      }}
    >
      கடவுச்சொல்லை மறந்துவிட்டீர்களா?
    </button>
  </p>
)}
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn primary block" disabled={busy || (isReg && !passOk)}>{busy ? 'காத்திருங்கள்…' : isReg ? 'பதிவு செய்க' : 'உள்நுழைக'}</button>
        <p className="switch">
          {isReg ? <>ஏற்கனவே கணக்கு உள்ளதா? <Link to="/login">உள்நுழைக</Link></> : <>புதியவரா? <Link to="/register">பதிவு செய்க</Link></>}
        </p>
      </form>
    </div>
  );
}