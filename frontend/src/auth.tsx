import { createContext, useContext, useState, ReactNode } from 'react';
import { AuthResponse, User } from './types';

interface Ctx {
  user: User | null;
  companyName: string;
  login: (r: AuthResponse) => void;
  logout: () => void;
}
const AuthContext = createContext<Ctx>(null as unknown as Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const s = localStorage.getItem('user');
    return s ? (JSON.parse(s) as User) : null;
  });
  const [companyName, setCompanyName] = useState(localStorage.getItem('company') || '');

  const login = (r: AuthResponse) => {
    localStorage.setItem('token', r.token);
    localStorage.setItem('user', JSON.stringify(r.user));
    localStorage.setItem('company', r.companyName);
    setUser(r.user);
    setCompanyName(r.companyName);
  };
  const logout = () => {
    localStorage.clear();
    setUser(null);
  };
  return <AuthContext.Provider value={{ user, companyName, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
