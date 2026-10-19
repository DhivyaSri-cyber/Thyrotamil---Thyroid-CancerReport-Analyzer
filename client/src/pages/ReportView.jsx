import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { STATUS, OVERALL, fmtDate } from '../util.js';
import Speaker from '../components/Speaker.jsx';

const DISCLAIMER = 'இது கணினி (AI) தரும் பொதுவான விளக்கம் மட்டுமே. மருத்துவரின் ஆலோசனைக்கு மாற்று அல்ல. மாத்திரை அல்லது சிகிச்சையை மாற்றும் முன் உங்கள் மருத்துவரிடம் கேளுங்கள்.';

const CANCER_STATUS = {
  confirmed: { label: 'அறிக்கையில் புற்றுநோய் உறுதி செய்யப்பட்டுள்ளது', cls: 'high' },
  suspected: { label: 'அறிக்கையில் புற்றுநோய் சந்தேகம் உள்ளது', cls: 'high' },
  not_cancer: { label: 'புற்றுநோய் இல்லை என்று அறிக்கை கூறுகிறது', cls: 'normal' },
  unclear: { label: 'அறிக்கையில் தெளிவாக இல்லை', cls: 'unknown' },
};

const List = ({ items }) => (items?.length ? <ul className="bullets">{items.map((t, i) => <li key={i}>{t}</li>)}</ul> : null);

export default function ReportView() {
  const { id } = useParams();
  const nav = useNavigate();
  const [r, setR] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => { api.report(id).then(setR).catch((e) => setErr(e.message)); }, [id]);

  if (err) return <main className="page"><p className="error">{err}</p><Link to="/history" className="link">வரலாற்றுக்குத் திரும்பு</Link></main>;
  if (!r) return <main className="page"><p className="muted">ஏற்றுகிறது…</p></main>;

  const a = r.analysis;
  const ov = OVERALL[a.overallStatus] || { label: 'பகுப்பாய்வு முடிந்தது', cls: 'unknown' };

  const ci = a.cancerInfo || {};
  const fullText = [
    a.summary,
    ci.typeName && `${ci.typeName}. ${ci.typeExplanation || ''}`,
    ci.stageOrRisk && `${ci.stageOrRisk}. ${ci.stageExplanation || ''}`,
    ...a.biomarkers.map((b) => `${b.tamilName || b.name}. ${b.whatIsIt || ''} உங்கள் அளவு ${b.valueText ?? b.value} ${b.unit || ''}. ${STATUS[b.status]?.label}. ${b.explanation || ''}`),
    ...(a.otherFindings || []).map((o) => `${o.title}. ${o.finding} ${o.explanation}`),
    'பொதுவான ஆலோசனை.', ...a.generalGuidance,
    'உணவு பரிந்துரை.', ...a.diet.recommended, 'தவிர்க்க வேண்டியவை.', ...a.diet.avoid,
    'உடற்பயிற்சி.', ...a.exercise.recommended,
    DISCLAIMER,
  ].filter(Boolean).join(' ');

  const remove = async () => {
    if (!confirm('இந்த அறிக்கையை நீக்கவா?')) return;
    await api.deleteReport(id); nav('/history');
  };

  return (
    <main className="page report">
      <div className="row between wrap noprint">
        <Link to="/history" className="link">← வரலாறு</Link>
        <div className="row gap wrap">
          <Speaker text={fullText} label="முழு அறிக்கையைக் கேளுங்கள்" />
          <button className="btn ghost sm" onClick={() => window.print()}>🖨 அச்சிடு</button>
          <button className="btn ghost sm danger-text" onClick={remove}>நீக்கு</button>
        </div>
      </div>

      <header className="report-head">
        <p className="muted">{r.fileName} · பதிவேற்றிய நாள்: {fmtDate(r.createdAt)}{a.reportDate ? ` · அறிக்கை தேதி: ${a.reportDate}` : ''}</p>
        <h1>தைராய்டு புற்றுநோய் பரிசோதனை – எளிய விளக்கம்</h1>
        <span className={`chip ${ov.cls} big`}>{ov.label}</span>
        <p className="lead">{a.summary}</p>
      </header>

      {(ci.typeName || ci.stageOrRisk || ci.status) && (
        <section className="panel cancer-panel">
          <div className="row between wrap">
            <h2>🎗️ புற்றுநோய் பற்றிய தகவல்</h2>
            {a.reportType && <span className="muted small">{a.reportType}</span>}
          </div>
          <span className={`chip ${CANCER_STATUS[ci.status]?.cls || 'unknown'} big`}>{CANCER_STATUS[ci.status]?.label || CANCER_STATUS.unclear.label}</span>
          {ci.typeName && <p className="lead"><b>வகை: {ci.typeName}</b><br />{ci.typeExplanation}</p>}
          {ci.stageOrRisk && <p><b>நிலை / அபாய அளவு: {ci.stageOrRisk}</b><br />{ci.stageExplanation}</p>}
          <p className="muted small">இவை அறிக்கையில் எழுதியுள்ளதன் எளிய விளக்கம் மட்டுமே. உங்கள் சிகிச்சை பற்றி மருத்துவர் முடிவு செய்வார்.</p>
        </section>
      )}

      {a.biomarkers.length > 0 && (
      <section className="panel">
        <div className="row between wrap"><h2>ரத்தப் பரிசோதனை முடிவுகள்</h2></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>பரிசோதனை</th><th>உங்கள் அளவு</th><th>சாதாரண அளவு</th><th>நிலை</th></tr></thead>
            <tbody>
              {a.biomarkers.map((b, i) => (
                <tr key={i}>
                  <td><b>{b.name}</b><br /><span className="muted small">{b.tamilName}</span></td>
                  <td className="num">{b.valueText ?? b.value} <small>{b.unit}</small></td>
                  <td className="num">{b.referenceRange || '—'}</td>
                  <td><span className={`chip ${STATUS[b.status]?.cls || 'unknown'}`}>{STATUS[b.status]?.label || 'தெரியவில்லை'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="explain">
          {a.biomarkers.map((b, i) => b.explanation && (
            <div key={i} className="explain-item">
              <span className={`dot ${STATUS[b.status]?.cls || 'unknown'}`} />
              <p><b>{b.name}</b>{b.whatIsIt ? ` – ${b.whatIsIt}` : ''}<br />{b.explanation}</p>
            </div>
          ))}
        </div>
      </section>
      )}

      {a.otherFindings?.length > 0 && (
        <section className="panel">
          <h2>🩻 ஸ்கேன், பயாப்சி மற்றும் பிற முடிவுகள்</h2>
          {a.otherFindings.map((o, i) => (
            <div key={i} className="explain-item">
              <span className={`dot ${o.needsAttention ? 'high' : 'normal'}`} />
              <p><b>{o.title}</b><br />{o.finding}<br /><span className="muted">{o.explanation}</span></p>
            </div>
          ))}
        </section>
      )}

      <section className="panel"><h2>பொதுவான ஆலோசனை</h2><List items={a.generalGuidance} /></section>

      <div className="grid2">
        <section className="panel">
          <div className="row between"><h2>🥗 உணவு பரிந்துரை</h2><Speaker small label="கேளுங்கள்" text={[...a.diet.recommended, ...a.diet.avoid, ...a.diet.tips].join('. ')} /></div>
          {a.diet.recommended.length > 0 && <><h4 className="good">சேர்த்துக்கொள்ளலாம்</h4><List items={a.diet.recommended} /></>}
          {a.diet.avoid.length > 0 && <><h4 className="bad">குறைக்க / தவிர்க்க</h4><List items={a.diet.avoid} /></>}
          {a.diet.tips.length > 0 && <><h4>குறிப்புகள்</h4><List items={a.diet.tips} /></>}
        </section>
        <section className="panel">
          <div className="row between"><h2>🚶 உடற்பயிற்சி ஆலோசனை</h2><Speaker small label="கேளுங்கள்" text={[...a.exercise.recommended, ...a.exercise.avoid, ...a.exercise.tips].join('. ')} /></div>
          {a.exercise.recommended.length > 0 && <><h4 className="good">பரிந்துரைக்கப்படுபவை</h4><List items={a.exercise.recommended} /></>}
          {a.exercise.avoid.length > 0 && <><h4 className="bad">கவனத்துடன் / தவிர்க்க</h4><List items={a.exercise.avoid} /></>}
          {a.exercise.tips.length > 0 && <><h4>குறிப்புகள்</h4><List items={a.exercise.tips} /></>}
        </section>
      </div>

      <section className="panel">
        <h2>🩺 மருத்துவரிடம் கேட்க வேண்டிய கேள்விகள்</h2>
        <List items={a.doctorQuestions} />
      </section>

      <p className="disclaimer">{DISCLAIMER}</p>
    </main>
  );
}