import React, { useState, useEffect } from 'react';
import {
  Bell,
  Search,
  Moon,
  Sun,
  Menu,
  GraduationCap,
  CheckCircle2,
  AlertCircle,
  Clock,
  BookOpen,
  Download
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api';
import { Reminder } from '../types';

interface NavbarProps {
  onToggleSidebar: () => void;
  onOpenSearch: () => void;
  onNavigate: (tab: string) => void;
  activeTab: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  onToggleSidebar,
  onOpenSearch,
  onNavigate,
}) => {
  const { user, profile, darkMode, toggleDarkMode } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loadingReminders, setLoadingReminders] = useState(false);

  // Fetch unread count & recent reminders
  const fetchReminders = async () => {
    try {
      const data = await apiRequest<{ reminders: Reminder[]; unread_count: number }>('/api/reminders');
      setReminders(data.reminders.slice(0, 5));
      setUnreadCount(data.unread_count);
    } catch (err) {
      // Ignore background notification fetch errors
    }
  };

  useEffect(() => {
    fetchReminders();
    const interval = setInterval(fetchReminders, 30000);
    return () => clearInterval(interval);
  }, []);

  const markAllRead = async () => {
    try {
      await apiRequest('/api/reminders/mark-all-read', { method: 'POST' });
      setUnreadCount(0);
      setReminders((prev) => prev.map((r) => ({ ...r, is_read: 1 })));
    } catch (err) {
      console.error(err);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const studentFirstName = profile?.full_name ? profile.full_name.split(' ')[0] : user?.username || 'Student';

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-slate-900/95 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          aria-label="Toggle navigation menu"
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Brand identity on mobile */}
        <div className="flex items-center gap-2 lg:hidden">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-500/20">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="font-bold text-slate-900 dark:text-white">StudentFlow</span>
        </div>

        {/* Greeting on desktop */}
        <div className="hidden lg:block">
          <h1 className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {getGreeting()},{' '}
            <span className="font-semibold text-slate-800 dark:text-slate-100">{studentFirstName}!</span>
          </h1>
          <p className="text-xs text-indigo-600 font-medium dark:text-indigo-400">
            {profile?.college || 'College of Engineering'} • {profile?.semester || 'Semester'}
          </p>
        </div>
      </div>

      {/* Center Search trigger */}
      <div className="flex flex-1 max-w-md mx-4">
        <button
          onClick={onOpenSearch}
          className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-left text-xs text-slate-500 transition hover:border-indigo-300 hover:bg-white dark:border-slate-700/60 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:border-indigo-500 dark:hover:bg-slate-800"
        >
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-slate-400" />
            <span>Search tasks, exams, timetable, subjects...</span>
          </div>
          <kbd className="hidden rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-300 sm:inline-block">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Download Project Code ZIP button */}
        <a
          href="/api/download-zip"
          download="studentflow.zip"
          title="Download Complete Project (ZIP) for VS Code"
          className="flex items-center gap-1.5 rounded-xl bg-indigo-50 border border-indigo-200/80 px-2.5 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-900/80 transition shadow-sm"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Download ZIP</span>
        </a>

        {/* Dark Mode Toggle */}
        <button
          onClick={toggleDarkMode}
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          {darkMode ? <Sun className="h-5 w-5 text-amber-400" /> : <Moon className="h-5 w-5 text-slate-600" />}
        </button>

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setShowNotifications(!showNotifications);
              if (!showNotifications) fetchReminders();
            }}
            title="Notifications & Reminders"
            aria-label="Notifications & Reminders"
            className="relative rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-sm ring-2 ring-white dark:ring-slate-900">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-slate-800 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Reminders & Alerts</h3>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-medium text-rose-700 dark:bg-rose-900/40 dark:text-rose-300">
                      {unreadCount} unread
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="mt-3 space-y-2 max-h-72 overflow-y-auto">
                {reminders.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-500 mb-1" />
                    No unread reminders right now. You're on track!
                  </div>
                ) : (
                  reminders.map((r) => (
                    <div
                      key={r.id}
                      className={`flex items-start gap-3 rounded-xl p-2.5 transition ${
                        r.is_read
                          ? 'bg-slate-50/60 dark:bg-slate-800/40 opacity-70'
                          : 'bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40'
                      }`}
                    >
                      <div className="mt-0.5 rounded-lg bg-indigo-100 p-1.5 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-300">
                        {r.category === 'Exam' ? (
                          <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                        ) : r.category === 'Class' ? (
                          <Clock className="h-3.5 w-3.5 text-blue-600" />
                        ) : (
                          <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {r.title}
                        </p>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                          {r.message}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-700 text-center">
                <button
                  onClick={() => {
                    setShowNotifications(false);
                    onNavigate('reminders');
                  }}
                  className="w-full text-center text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                >
                  View all reminders →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Student Avatar / Profile chip */}
        <button
          onClick={() => onNavigate('profile')}
          className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-white shadow-sm"
            style={{ backgroundColor: profile?.avatar_color || '#4f46e5' }}
          >
            {profile?.full_name ? profile.full_name.charAt(0).toUpperCase() : 'S'}
          </div>
          <div className="hidden text-left xl:block">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-tight">
              {profile?.full_name || user?.username}
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">{profile?.course || 'Student'}</p>
          </div>
        </button>
      </div>
    </header>
  );
};
