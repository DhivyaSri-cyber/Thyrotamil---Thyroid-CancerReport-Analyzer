import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setBusy(true);

    try {
      const data = await api.forgotPassword(email);
      setMessage(
        data.message ||
        'கடவுச்சொல்லை மாற்றுவதற்கான வழிமுறைகள் அனுப்பப்பட்டுள்ளன.'
      );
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
        <p>
          உங்கள் கணக்கின் கடவுச்சொல்லை மீண்டும் அமைக்கலாம்.
        </p>
      </section>

      <form className="auth-card" onSubmit={submit}>
        <h2>கடவுச்சொல்லை மறந்துவிட்டீர்களா?</h2>

        <p>
          உங்கள் கணக்கில் பயன்படுத்திய மின்னஞ்சல் முகவரியை உள்ளிடுங்கள்.
        </p>

        <label>
          மின்னஞ்சல்
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </label>

        {message && (
          <p role="status" style={{ color: 'green' }}>
            {message}
          </p>
        )}

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <button className="btn primary block" disabled={busy}>
          {busy ? 'காத்திருங்கள்…' : 'மாற்றும் இணைப்பைப் பெறுக'}
        </button>

        <p className="switch">
          <Link to="/login">உள்நுழையும் பக்கத்திற்குத் திரும்புக</Link>
        </p>
      </form>
    </div>
  );
}