import { useEffect, useState } from 'react';
import { apiFetch, clearSession, saveSession, savedUser, getToken } from './api.js';
import Login from './components/Login.jsx';
import Dashboard from './components/Dashboard.jsx';

// Session is kept in localStorage; on load we confirm it with /api/auth/me so
// an expired or deleted account falls back to the login screen.
export default function App() {
  const [user, setUser] = useState(savedUser());
  const [checking, setChecking] = useState(!!getToken());

  useEffect(() => {
    if (!getToken()) return;
    apiFetch('/api/auth/me')
      .then((data) => {
        setUser(data.user);
        saveSession(getToken(), data.user);
      })
      .catch(() => {
        clearSession();
        setUser(null);
      })
      .finally(() => setChecking(false));
  }, []);

  function handleLogin(token, loggedInUser) {
    saveSession(token, loggedInUser);
    setUser(loggedInUser);
  }

  function handleLogout() {
    clearSession();
    setUser(null);
  }

  if (checking) {
    return <div className="center muted">Loading...</div>;
  }
  return user ? (
    <Dashboard user={user} onLogout={handleLogout} />
  ) : (
    <Login onLogin={handleLogin} />
  );
}
