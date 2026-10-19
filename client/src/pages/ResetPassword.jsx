import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';

const RULES = [
  { id: 'len', label: 'குறைந்தது 8 எழுத்துகள்', test: (p) => p.length >= 8 },
  { id: 'upper', label: 'ஒரு பெரிய எழுத்து (A-Z)', test: (p) => /[A-Z]/.test(p) },
  { id: 'lower', label: 'ஒரு சிறிய எழுத்து (a-z)', test: (p) => /[a-z]/.test(p) },
  { id: 'num', label: 'ஒரு எண் (0-9)', test: (p) => /[0-9]/.test(p) },
  { id: 'sym', label: 'ஒரு சிறப்புக் குறியீடு (@ # $ ! %)', test: (p) => /[^A-Za-z0-9]/.test(p) },
];

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const passOk = RULES.every((rule) => rule.test(password));

  const submit = async (e) => {
    e.preventDefault();
    setError('');

    if (!passOk) {
      setError('கடவுச்சொல் அனைத்து நிபந்தனைகளையும் பூர்த்தி செய்ய வேண்டும்.');
      return;
    }

    if (password !== confirmPassword) {
      setError('இரண்டு கடவுச்சொற்களும் ஒன்றாக இல்லை.');
      return;
    }

    setBusy(true);

    try {
      const data = await api.resetPassword(token, password);
      window.alert(data.message || 'கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது.');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <section className="auth-hero">
        <div className="hero-mark">🦋</div>
        <h1>உங்கள் தைராய்டு அறிக்கை, உங்கள் தமிழில்.</h1>
        <p>உங்கள் கணக்கிற்குப் புதிய கடவுச்சொல்லை அமைக்கவும்.</p>
      </section>

      <form className="auth-card" onSubmit={submit}>
        <h2>புதிய கடவுச்சொல்</h2>

        <label>
          புதிய கடவுச்சொல்
          <span className="pw-wrap">
            <input
              type={show ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="new-password"
            />
            <button
              type="button"
              className="pw-toggle"
              onClick={() => setShow(!show)}
            >
              {show ? 'மறை' : 'காட்டு'}
            </button>
          </span>
        </label>

        <ul className="rules" aria-live="polite">
          {RULES.map((rule) => (
            <li key={rule.id} className={rule.test(password) ? 'ok' : ''}>
              <span aria-hidden="true">
                {rule.test(password) ? '✔' : '○'}
              </span>{' '}
              {rule.label}
            </li>
          ))}
        </ul>

        <label>
          புதிய கடவுச்சொல்லை மீண்டும் உள்ளிடுங்கள்
          <input
            type={show ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            autoComplete="new-password"
          />
        </label>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <button
          className="btn primary block"
          disabled={busy || !passOk || !confirmPassword}
        >
          {busy ? 'காத்திருங்கள்…' : 'கடவுச்சொல்லை மாற்றுக'}
        </button>

        <p className="switch">
          <Link to="/login">உள்நுழையும் பக்கத்திற்குத் திரும்புக</Link>
        </p>
      </form>
    </div>
  );
}

