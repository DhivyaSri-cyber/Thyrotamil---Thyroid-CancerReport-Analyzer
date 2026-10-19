import { useEffect, useRef, useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { api } from '../api.js';
import { fmtDateTime } from '../util.js';

export default function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  const load = () => api.notifications().then(setItems).catch(() => {});
  useEffect(() => {
    load();
    const t = setInterval(load, 60000); // pick up fresh reminders every minute
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const close = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const unread = items.filter((n) => !n.read).length;
  const toggle = async () => {
    setOpen(!open);
    if (!open && unread) { await api.readAll(); setTimeout(load, 1500); }
  };

  return (
    <header className="topbar">
      <Link to="/" className="brand"><span className="brand-mark">🦋</span> தைரோதமிழ் </Link>
      <nav className="nav">
        <NavLink to="/" end>முகப்பு</NavLink>
        <NavLink to="/upload">பதிவேற்று</NavLink>
        <NavLink to="/history">வரலாறு</NavLink>
        <NavLink to="/reminders">நினைவூட்டல்கள்</NavLink>
      </nav>
      <div className="topbar-right" ref={box}>
        <button className="bell" onClick={toggle} aria-label="அறிவிப்புகள்">
          🔔{unread > 0 && <span className="badge">{unread}</span>}
        </button>
        {open && (
          <div className="dropdown">
            <h4>அறிவிப்புகள்</h4>
            {items.length === 0 && <p className="muted small">இன்னும் அறிவிப்புகள் இல்லை.</p>}
            {items.slice(0, 8).map((n) => (
              <div key={n._id} className={`note ${n.read ? '' : 'unread'}`}>
                <strong>{n.title}</strong>
                <span>{n.message}</span>
                <small>{fmtDateTime(n.createdAt)}</small>
              </div>
            ))}
          </div>
        )}
        <span className="hello">{user.name}</span>
        <button className="btn ghost sm" onClick={() => { logout(); nav('/login'); }}>வெளியேறு</button>
      </div>
    </header>
  );
}