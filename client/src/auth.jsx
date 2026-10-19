import { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from './api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!getToken());

  useEffect(() => {
    if (getToken()) api.me().then((d) => setUser(d.user)).catch(() => setToken(null)).finally(() => setLoading(false));
    const out = () => setUser(null);
    window.addEventListener('tm-logout', out);
    return () => window.removeEventListener('tm-logout', out);
  }, []);

  const login = async (data) => { setToken(data.token); setUser(data.user); };
  const logout = () => { setToken(null); setUser(null); };

  return <Ctx.Provider value={{ user, loading, login, logout }}>{children}</Ctx.Provider>;
}
