import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { fmtTime12 } from '../util.js';
import { enablePush, disablePush, isSubscribed, pushSupported } from '../push.js';

const TYPE = { diet: '🥗 உணவு', exercise: '🚶 உடற்பயிற்சி', followup: '🩺 பரிசோதனை', custom: '⏰ தனிப்பட்டது' };

export default function Reminders() {
  const [list, setList] = useState([]);
  const [push, setPush] = useState(false);
  const [msg, setMsg] = useState('');
  const [f, setF] = useState({ title: '', message: '', time: '08:00', repeat: 'daily', date: '' });

  const load = () => api.reminders().then(setList).catch(() => {});
  useEffect(() => { load(); isSubscribed().then(setPush).catch(() => {}); }, []);

  const togglePush = async () => {
    setMsg('');
    try {
      if (push) { await disablePush(); setPush(false); }
      else { await enablePush(); setPush(true); setMsg('உலாவி அறிவிப்புகள் இயக்கப்பட்டன.'); }
    } catch (e) { setMsg(e.message); }
  };

  const add = async (e) => {
    e.preventDefault(); setMsg('');
    try { await api.addReminder(f); setF({ ...f, title: '', message: '' }); load(); }
    catch (e2) { setMsg(e2.message); }
  };

  return (
    <main className="page narrow">
      <h1 className="page-title">நினைவூட்டல்கள்</h1>

      <section className="panel">
        <div className="row between wrap gap">
          <div>
            <h3>உலாவி அறிவிப்புகள்</h3>
            <p className="muted small">இணையதளம் மூடியிருந்தாலும் உணவு, உடற்பயிற்சி மற்றும் பரிசோதனை நினைவூட்டல்கள் வரும்.</p>
          </div>
          <div className="row gap">
            {pushSupported() && <button className={`btn sm ${push ? 'ghost' : 'primary'}`} onClick={togglePush}>{push ? 'நிறுத்து' : 'இயக்கு'}</button>}
            <button className="btn ghost sm" onClick={() => api.testNotification().then(() => setMsg('சோதனை அறிவிப்பு அனுப்பப்பட்டது.'))}>சோதனை</button>
          </div>
        </div>
        {msg && <p className="muted small" role="status">{msg}</p>}
      </section>

      <section className="panel">
        <h3>உங்கள் நினைவூட்டல்கள்</h3>
        {list.length === 0 && <p className="muted">அறிக்கையைப் பதிவேற்றினால் தானாக உருவாகும் அல்லது கீழே புதியதைச் சேர்க்கலாம்.</p>}
        {list.map((r) => (
          <div key={r._id} className={`rem ${r.enabled ? '' : 'off'}`}>
            <div className="rem-time">{fmtTime12(r.time)}</div>
            <div className="rem-body">
              <b>{r.title}</b>
              <span className="muted small">{r.message}</span>
              <small className="muted">{TYPE[r.type]} · {r.repeat === 'daily' ? 'தினமும்' : r.date}</small>
            </div>
            <label className="switch-ctl">
              <input type="checkbox" checked={r.enabled} onChange={(e) => api.updateReminder(r._id, { enabled: e.target.checked }).then(load)} />
              <span>{r.enabled ? 'இயக்கத்தில்' : 'நிறுத்தம்'}</span>
            </label>
            <button className="btn ghost sm danger-text" onClick={() => api.deleteReminder(r._id).then(load)} aria-label="நீக்கு">✕</button>
          </div>
        ))}
      </section>

      <form className="panel form-grid" onSubmit={add}>
        <h3>புதிய நினைவூட்டல்</h3>
        <label>தலைப்பு<input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required placeholder="எ.கா. தைராய்டு மாத்திரை" /></label>
        <label>செய்தி<input value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} placeholder="விருப்பத்தேர்வு" /></label>
        <div className="row gap wrap">
          <label>நேரம்<input type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} required /></label>
          <label>மீள்வு
            <select value={f.repeat} onChange={(e) => setF({ ...f, repeat: e.target.value })}>
              <option value="daily">தினமும்</option><option value="once">ஒரு முறை</option>
            </select>
          </label>
          {f.repeat === 'once' && <label>தேதி<input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} required /></label>}
        </div>
        <button className="btn primary">சேர்</button>
      </form>
    </main>
  );
}