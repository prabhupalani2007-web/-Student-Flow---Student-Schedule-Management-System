import React, { useState } from 'react';
import {
  Settings as SettingsIcon,
  Moon,
  Sun,
  Bell,
  RefreshCw,
  CheckCircle2,
  Database,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, darkMode, toggleDarkMode } = useAuth();
  const [emailAlerts, setEmailAlerts] = useState(Boolean(settings?.email_notifications ?? 1));
  const [studyReminders, setStudyReminders] = useState(Boolean(settings?.study_reminders ?? 1));
  const [defaultView, setDefaultView] = useState(settings?.default_view || 'dashboard');
  const [loading, setLoading] = useState(false);
  const [resettingData, setResettingData] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg(null);

    try {
      const res = await apiRequest<{ settings: any }>('/api/auth/settings', {
        method: 'PUT',
        body: JSON.stringify({
          dark_mode: darkMode ? 1 : 0,
          email_notifications: emailAlerts ? 1 : 0,
          study_reminders: studyReminders ? 1 : 0,
          default_view: defaultView,
        }),
      });
      updateSettings(res.settings);
      setSuccessMsg('Preferences saved successfully!');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleReloadDemoData = async () => {
    if (!window.confirm('This will load a complete CSE dataset (Data Structures, DBMS, OS, Computer Networks, weekly timetable, active tasks, exams, and study sessions). Continue?')) return;
    setResettingData(true);
    try {
      await apiRequest('/api/auth/seed-sample-data', { method: 'POST' });
      setSuccessMsg('Sample CSE student dataset reloaded successfully! Check your timetable, tasks & dashboard.');
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      console.error(err);
    } finally {
      setResettingData(false);
    }
  };

  return (
    <div className="space-y-6 pb-12 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
          Application Settings
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Configure appearance, alert preferences, and database demo datasets
        </p>
      </div>

      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {successMsg}
        </div>
      )}

      {/* Theme Settings */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
          Appearance & Theme
        </h3>
        <p className="text-xs text-slate-400 mb-4">
          Switch between crisp light mode and high-contrast dark mode.
        </p>

        <div className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-100 p-2.5 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-400">
              {darkMode ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {darkMode ? 'Dark Mode Active' : 'Light Mode Active'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Adjusts dashboard contrast and chart theme styling
              </p>
            </div>
          </div>

          <button
            onClick={toggleDarkMode}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              darkMode
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                : 'bg-indigo-600 text-white hover:bg-indigo-500'
            }`}
          >
            {darkMode ? 'Switch to Light' : 'Switch to Dark'}
          </button>
        </div>
      </div>

      {/* Notification Preferences */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
          Notification Preferences
        </h3>
        <p className="text-xs text-slate-400 mb-4">
          Customize in-app alerts and deadline reminders.
        </p>

        <form onSubmit={handleSavePreferences} className="space-y-4">
          <label className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40 cursor-pointer">
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Task & Assignment Reminders
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Receive unread notification badges for tasks due today and tomorrow
              </p>
            </div>
            <input
              type="checkbox"
              checked={emailAlerts}
              onChange={(e) => setEmailAlerts(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800"
            />
          </label>

          <label className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40 cursor-pointer">
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Study Session Reminders
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Show notifications before planned evening study blocks
              </p>
            </div>
            <input
              type="checkbox"
              checked={studyReminders}
              onChange={(e) => setStudyReminders(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800"
            />
          </label>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-500 disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </form>
      </div>

      {/* College Project Sample Data Loader */}
      <div className="rounded-3xl border border-indigo-100 bg-indigo-50/50 p-6 dark:border-indigo-950/60 dark:bg-indigo-950/20">
        <div className="flex items-center gap-2 mb-2 text-indigo-700 dark:text-indigo-300">
          <Database className="h-5 w-5" />
          <h3 className="text-sm font-bold">CSE Mini-Project Sample Data</h3>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Want to quickly test or grade with rich, pre-populated computer science subjects, weekly lecture timetables, pending assignments, upcoming exams, and study statistics?
        </p>

        <button
          onClick={handleReloadDemoData}
          disabled={resettingData}
          className="mt-4 flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/25 hover:bg-indigo-500 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${resettingData ? 'animate-spin' : ''}`} />
          {resettingData ? 'Populating SQLite...' : 'Reload Sample CSE Student Data'}
        </button>
      </div>
    </div>
  );
};
