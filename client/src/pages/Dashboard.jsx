import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { STATUS, OVERALL, fmtDate, fmtTime12 } from '../util.js';
import Speaker from '../components/Speaker.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const [reports, setReports] = useState(null);
  const [reminders, setReminders] = useState([]);

  useEffect(() => {
    api.reports().then(setReports).catch(() => setReports([]));
    api.reminders().then(setReminders).catch(() => {});
  }, []);

  const latest = reports?.[0];
  const a = latest?.analysis;
  const nextUp = reminders.filter((r) => r.enabled).sort((x, y) => x.time.localeCompare(y.time)).slice(0, 3);

  return (
    <main className="page">
      <h1 className="page-title">வணக்கம், {user.name}</h1>

      {reports === null ? <p className="muted">ஏற்றுகிறது…</p> : !latest ? (
        <section className="panel empty">
          <h2>முதல் அறிக்கையைப் பதிவேற்றுங்கள்</h2>
          <p>உங்கள் தைராய்டு பரிசோதனை அறிக்கையின் PDF அல்லது புகைப்படத்தைப் பதிவேற்றினால், தமிழில் விளக்கம் கிடைக்கும்.</p>
          <Link to="/upload" className="btn primary">அறிக்கையைப் பதிவேற்று</Link>
        </section>
      ) : (
        <section className="panel latest">
          <div className="row between wrap">
            <div>
              <p className="muted small">சமீபத்திய அறிக்கை · {fmtDate(latest.createdAt)}</p>
              <span className={`chip ${OVERALL[a.overallStatus]?.cls || 'unknown'} big`}>{OVERALL[a.overallStatus]?.label || 'பகுப்பாய்வு முடிந்தது'}</span>
            </div>
            <div className="row gap">
              <Speaker text={a.summary} small />
              <Link to={`/reports/${latest._id}`} className="btn primary sm">முழு அறிக்கை</Link>
            </div>
          </div>
          <p className="lead">{a.summary}</p>
          <div className="markers">
            {a.biomarkers.slice(0, 4).map((b, i) => (
              <div key={i} className={`marker ${STATUS[b.status]?.cls || 'unknown'}`}>
                <span className="m-name">{b.name}</span>
                <span className="m-val">{b.valueText ?? b.value} <small>{b.unit}</small></span>
                <span className="m-state">{STATUS[b.status]?.label}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid2">
        <section className="panel">
          <div className="row between"><h3>இன்றைய நினைவூட்டல்கள்</h3><Link to="/reminders" className="link">அனைத்தும்</Link></div>
          {nextUp.length === 0 ? <p className="muted">நினைவூட்டல்கள் இல்லை. அறிக்கையைப் பதிவேற்றினால் தானாக உருவாகும்.</p> :
            nextUp.map((r) => (
              <div key={r._id} className="line"><b>{fmtTime12(r.time)}</b><span>{r.title}</span></div>
            ))}
        </section>
        <section className="panel">
          <div className="row between"><h3>மருத்துவ வரலாறு</h3><Link to="/history" className="link">பார்க்க</Link></div>
          <p className="big-num">{reports?.length ?? 0}</p>
          <p className="muted">சேமிக்கப்பட்ட அறிக்கைகள்</p>
        </section>
      </div>
    </main>
  );
}