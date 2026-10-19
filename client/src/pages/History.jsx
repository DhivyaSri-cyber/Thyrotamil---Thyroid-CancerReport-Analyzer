import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { OVERALL, fmtDate } from '../util.js';

function TrendChart({ points, name }) {
  if (points.length < 2) return null;
  const W = 600, H = 180, P = 32;
  const ys = points.map((p) => p.v);
  const min = Math.min(...ys), max = Math.max(...ys);
  const span = max - min || 1;
  const x = (i) => P + (i * (W - 2 * P)) / (points.length - 1);
  const y = (v) => H - P - ((v - min) / span) * (H - 2 * P);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.v)}`).join(' ');
  return (
    <section className="panel">
      <h3>{name} மாற்றம்</h3>
      <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={`${name} போக்கு வரைபடம்`}>
        <path d={d} fill="none" stroke="var(--pine)" strokeWidth="2.5" />
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(p.v)} r="5" fill="var(--saffron)" stroke="var(--pine)" strokeWidth="2" />
            <text x={x(i)} y={y(p.v) - 11} textAnchor="middle" fontSize="12" fill="var(--ink)">{p.v}</text>
            <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="var(--muted)">{p.label}</text>
          </g>
        ))}
      </svg>
    </section>
  );
}

export default function History() {
  const [reports, setReports] = useState(null);
  useEffect(() => { api.reports().then(setReports).catch(() => setReports([])); }, []);

  const trend = (nameTest) => {
    if (!reports) return [];
    return [...reports].reverse().map((r) => {
      const b = r.analysis.biomarkers.find((m) => nameTest.test(m.name || '') && typeof m.value === 'number');
      return b ? { v: b.value, label: new Date(r.createdAt).toLocaleDateString('ta-IN', { day: 'numeric', month: 'short' }) } : null;
    }).filter(Boolean);
  };
  const tg = useMemo(() => trend(/^(tg|thyroglobulin)/i), [reports]);
  const tsh = useMemo(() => trend(/tsh/i), [reports]);

  // group date-wise
  const groups = useMemo(() => {
    const m = new Map();
    (reports || []).forEach((r) => {
      const k = fmtDate(r.createdAt);
      m.set(k, [...(m.get(k) || []), r]);
    });
    return [...m.entries()];
  }, [reports]);

  return (
    <main className="page narrow">
      <div className="row between wrap"><h1 className="page-title">மருத்துவ வரலாறு</h1><Link to="/upload" className="btn primary sm">புதிய அறிக்கை</Link></div>
      {reports === null && <p className="muted">ஏற்றுகிறது…</p>}
      {reports?.length === 0 && <section className="panel empty"><p>இன்னும் அறிக்கைகள் எதுவும் இல்லை.</p><Link to="/upload" className="btn primary">முதல் அறிக்கையைப் பதிவேற்று</Link></section>}
      <TrendChart points={tg} name="Tg (தைராய்டு புற்றுநோய் கண்காணிப்பு)" />
      <TrendChart points={tsh} name="TSH" />
      {groups.map(([date, list]) => (
        <section key={date} className="day">
          <h3 className="day-title">{date}</h3>
          {list.map((r) => (
            <Link key={r._id} to={`/reports/${r._id}`} className="hist-card">
              <div>
                <b>{r.fileName}</b>
                <p className="muted small clamp">{r.analysis.summary}</p>
              </div>
              <span className={`chip ${OVERALL[r.analysis.overallStatus]?.cls || 'unknown'}`}>{OVERALL[r.analysis.overallStatus]?.label || '—'}</span>
            </Link>
          ))}
        </section>
      ))}
    </main>
  );
}