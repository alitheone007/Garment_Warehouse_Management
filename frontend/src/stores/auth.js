import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAuth = create(
  persist(
    (set) => ({
      user: null,
      token: null,
      setAuth: (user, token) => {
        localStorage.setItem('gi_token', token);
        localStorage.setItem('gi_user', JSON.stringify(user));
        set({ user, token });
      },
      logout: () => {
        localStorage.removeItem('gi_token');
        localStorage.removeItem('gi_user');
        set({ user: null, token: null });
      },
      hydrate: () => {
        const t = localStorage.getItem('gi_token');
        const u = localStorage.getItem('gi_user');
        if (t && u) set({ token: t, user: JSON.parse(u) });
      },
    }),
    { name: 'gi-auth' }
  )
);
