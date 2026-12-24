import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("codebuiltz_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem("codebuiltz_token"));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem("codebuiltz_token")));

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get("/api/auth/me")
      .then((res) => {
        setUser(res.data);
        localStorage.setItem("codebuiltz_user", JSON.stringify(res.data));
      })
      .catch(() => {
        localStorage.removeItem("codebuiltz_token");
        localStorage.removeItem("codebuiltz_user");
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const saveSession = (accessToken, userData) => {
    localStorage.setItem("codebuiltz_token", accessToken);
    localStorage.setItem("codebuiltz_user", JSON.stringify(userData));
    setToken(accessToken);
    setUser(userData);
  };

  const login = async (email, password) => {
    const res = await api.post("/api/auth/login", { email, password });
    saveSession(res.data.access_token, res.data.user);
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await api.post("/api/auth/register", payload);
    saveSession(res.data.access_token, res.data.user);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem("codebuiltz_token");
    localStorage.removeItem("codebuiltz_user");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
