import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, StudentProfile, UserSettings } from '../types';
import { apiRequest, getStoredToken, setStoredToken } from '../api';

interface AuthContextType {
  user: User | null;
  profile: StudentProfile | null;
  settings: UserSettings | null;
  loading: boolean;
  darkMode: boolean;
  toggleDarkMode: () => void;
  login: (token: string, user: User, profile: StudentProfile, settings: UserSettings) => void;
  logout: () => void;
  updateProfile: (profile: StudentProfile) => void;
  updateSettings: (settings: UserSettings) => void;
  refreshUserData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('studentflow_dark_mode') === 'true';
  });

  const applyDarkModeClass = (dark: boolean) => {
    if (dark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  useEffect(() => {
    applyDarkModeClass(darkMode);
  }, [darkMode]);

  const toggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    localStorage.setItem('studentflow_dark_mode', String(next));
    applyDarkModeClass(next);

    // Save to settings if logged in
    if (user && settings) {
      apiRequest('/api/auth/settings', {
        method: 'PUT',
        body: JSON.stringify({ ...settings, dark_mode: next ? 1 : 0 }),
      }).catch(console.error);
    }
  };

  const refreshUserData = async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setProfile(null);
      setSettings(null);
      setLoading(false);
      return;
    }

    try {
      const data = await apiRequest<{ user: User; profile: StudentProfile; settings: UserSettings }>('/api/auth/me');
      setUser(data.user);
      setProfile(data.profile);
      setSettings(data.settings);
      if (data.settings && typeof data.settings.dark_mode === 'number') {
        const isDark = Boolean(data.settings.dark_mode);
        setDarkMode(isDark);
        localStorage.setItem('studentflow_dark_mode', String(isDark));
        applyDarkModeClass(isDark);
      }
    } catch (err) {
      console.warn('Auth token verification failed:', err);
      setStoredToken(null);
      setUser(null);
      setProfile(null);
      setSettings(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUserData();
  }, []);

  const login = (token: string, userData: User, profileData: StudentProfile, settingsData: UserSettings) => {
    setStoredToken(token);
    setUser(userData);
    setProfile(profileData);
    setSettings(settingsData);
    if (settingsData && settingsData.dark_mode) {
      setDarkMode(true);
      applyDarkModeClass(true);
    }
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    setProfile(null);
    setSettings(null);
  };

  const updateProfile = (newProfile: StudentProfile) => {
    setProfile(newProfile);
  };

  const updateSettings = (newSettings: UserSettings) => {
    setSettings(newSettings);
    if (typeof newSettings.dark_mode === 'number') {
      const isDark = Boolean(newSettings.dark_mode);
      setDarkMode(isDark);
      applyDarkModeClass(isDark);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        settings,
        loading,
        darkMode,
        toggleDarkMode,
        login,
        logout,
        updateProfile,
        updateSettings,
        refreshUserData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
