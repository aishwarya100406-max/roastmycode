import { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from '../api.js';

const AuthContext = createContext(null);

const USER_KEY = 'rmc_user';
const GUEST_KEY = 'rmc_guest_reviews';
export const GUEST_LIMIT = 3;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  });
  const [guestCount, setGuestCount] = useState(() =>
    Number(localStorage.getItem(GUEST_KEY) || 0)
  );

  useEffect(() => {
    // If we have a stored user but no token, drop the user.
    if (user && !getToken()) setUser(null);
  }, [user]);

  function persistAuth({ token, user }) {
    setToken(token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    setUser(user);
  }

  async function login(email, password) {
    persistAuth(await api.login(email, password));
  }
  async function signup(email, password) {
    persistAuth(await api.signup(email, password));
  }
  function logout() {
    setToken(null);
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }

  function recordGuestReview() {
    const next = guestCount + 1;
    localStorage.setItem(GUEST_KEY, String(next));
    setGuestCount(next);
  }

  const guestReviewsLeft = Math.max(0, GUEST_LIMIT - guestCount);

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        signup,
        logout,
        guestCount,
        guestReviewsLeft,
        recordGuestReview,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
