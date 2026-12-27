import React, { useState, useEffect } from 'react';
import {
  CalendarDays,
  CheckSquare,
  GraduationCap,
  Clock,
  TrendingUp,
  Plus,
  CheckCircle2,
  AlertCircle,
  Calendar,
  BookOpen,
  ArrowRight,
  Sparkles,
  Flame,
} from 'lucide-react';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import confetti from 'canvas-confetti';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api';
import { DashboardData, Task, ScheduleItem } from '../types';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface DashboardProps {
  onNavigate: (tab: string) => void;
  onOpenQuickAdd: (type: 'schedule' | 'task' | 'exam' | 'study') => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate, onOpenQuickAdd }) => {
  const { user, profile, darkMode } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = async () => {
    try {
      const res = await apiRequest<DashboardData>('/api/dashboard');
      setData(res);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleToggleTaskStatus = async (task: Task) => {
    const nextStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
    try {
      if (nextStatus === 'Completed') {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.8 },
        });
      }
      await apiRequest(`/api/tasks/${task.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      fetchDashboard();
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleScheduleStatus = async (schedule: ScheduleItem) => {
    const nextStatus = schedule.status === 'Completed' ? 'Pending' : 'Completed';
    try {
      if (nextStatus === 'Completed') {
        confetti({
          particleCount: 40,
          spread: 50,
          origin: { y: 0.8 },
        });
      }
      await apiRequest(`/api/schedules/${schedule.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      fetchDashboard();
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

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
          <p className="mt-3 text-xs font-semibold text-slate-500">Loading your schedule & studies...</p>
        </div>
      </div>
    );
  }

  const summary = data?.summary || {
    today_classes_count: 0,
    pending_tasks_count: 0,
    completed_tasks_count: 0,
    overdue_tasks_count: 0,
    upcoming_exams_count: 0,
    today_study_hours: 0,
    weekly_study_hours: 0,
    daily_completion_percentage: 0,
  };

  const studentName = profile?.full_name ? profile.full_name.split(' ')[0] : user?.username || 'Student';

  // Chart configuration
  const chartData = {
    labels: data?.weekly_chart?.labels || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [
      {
        label: 'Tasks Completed',
        data: data?.weekly_chart?.data || [0, 0, 0, 0, 0, 0, 0],
        backgroundColor: darkMode ? '#818cf8' : '#4f46e5',
        borderRadius: 8,
        barThickness: 16,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: darkMode ? '#1e293b' : '#0f172a',
        padding: 10,
        cornerRadius: 8,
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: darkMode ? '#94a3b8' : '#64748b', font: { size: 11 } },
      },
      y: {
        grid: { color: darkMode ? '#334155' : '#e2e8f0' },
        ticks: { stepSize: 1, color: darkMode ? '#94a3b8' : '#64748b', font: { size: 10 } },
      },
    },
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-700 via-indigo-600 to-indigo-800 p-6 sm:p-8 text-white shadow-xl shadow-indigo-600/15">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-md">
                🎓 {profile?.semester || 'Semester'} • {profile?.course || 'CSE'}
              </span>
              <span className="flex items-center gap-1 text-xs text-indigo-100 font-medium">
                <Flame className="h-3.5 w-3.5 text-amber-300" />
                Active Student
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {getGreeting()}, {studentName}!
            </h1>
            <p className="text-sm text-indigo-100 font-medium">
              Today is{' '}
              <span className="font-semibold text-white">
                {data?.today_date_formatted || 'Tuesday, October 6, 2026'}
              </span>
            </p>
          </div>

          {/* Quick Actions in Hero */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => onOpenQuickAdd('schedule')}
              className="flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2.5 text-xs font-bold text-indigo-700 shadow-md transition hover:bg-indigo-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Schedule
            </button>
            <button
              onClick={() => onOpenQuickAdd('task')}
              className="flex items-center gap-1.5 rounded-xl bg-indigo-500/40 border border-white/20 px-3.5 py-2.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-indigo-500/60"
            >
              <CheckSquare className="h-3.5 w-3.5" />
              Add Task
            </button>
            <button
              onClick={() => onOpenQuickAdd('study')}
              className="flex items-center gap-1.5 rounded-xl bg-indigo-500/40 border border-white/20 px-3.5 py-2.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-indigo-500/60"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Log Study
            </button>
          </div>
        </div>

        {/* Decorative background shapes */}
        <div className="absolute -right-8 -bottom-10 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute right-40 -top-12 h-36 w-36 rounded-full bg-indigo-400/20 blur-xl" />
      </div>

      {/* 5 Summary Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {/* Card 1: Today's Classes */}
        <div
          onClick={() => onNavigate('timetable')}
          className="group cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Today's Classes
            </span>
            <div className="rounded-xl bg-blue-50 p-2 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
              <CalendarDays className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-black text-slate-800 dark:text-white">
            {summary.today_classes_count}
          </p>
          <p className="mt-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
            {summary.today_classes_count > 0 ? 'Lectures scheduled' : 'No classes today'}
          </p>
        </div>

        {/* Card 2: Pending Tasks */}
        <div
          onClick={() => onNavigate('tasks')}
          className="group cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Pending Tasks
            </span>
            <div className="rounded-xl bg-amber-50 p-2 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
              <CheckSquare className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-black text-slate-800 dark:text-white">
            {summary.pending_tasks_count}
          </p>
          <p className="mt-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
            {summary.overdue_tasks_count > 0 ? (
              <span className="text-rose-600 font-semibold">{summary.overdue_tasks_count} overdue!</span>
            ) : (
              'Active assignments'
            )}
          </p>
        </div>

        {/* Card 3: Upcoming Exams */}
        <div
          onClick={() => onNavigate('exams')}
          className="group cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Upcoming Exams
            </span>
            <div className="rounded-xl bg-purple-50 p-2 text-purple-600 dark:bg-purple-950/50 dark:text-purple-400">
              <GraduationCap className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-black text-slate-800 dark:text-white">
            {summary.upcoming_exams_count}
          </p>
          <p className="mt-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
            Next 30 days
          </p>
        </div>

        {/* Card 4: Study Hours */}
        <div
          onClick={() => onNavigate('study')}
          className="group cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Study Hours
            </span>
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-black text-slate-800 dark:text-white">
            {summary.today_study_hours}h
          </p>
          <p className="mt-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
            {summary.weekly_study_hours}h this week
          </p>
        </div>

        {/* Card 5: Daily Completion % */}
        <div
          onClick={() => onNavigate('analytics')}
          className="group cursor-pointer col-span-2 sm:col-span-1 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Today's Completion
            </span>
            <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-black text-indigo-600 dark:text-indigo-400">
            {summary.daily_completion_percentage}%
          </p>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-500"
              style={{ width: `${summary.daily_completion_percentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Grid: Today's Schedule & Side Panels */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column: Today's Schedule & Today's Tasks (2 cols on large screen) */}
        <div className="space-y-6 lg:col-span-2">
          {/* Today's Schedule Section */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Today's Schedule & Classes
                </h2>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  Chronological agenda for {data?.current_day_name}
                </p>
              </div>
              <button
                onClick={() => onNavigate('schedule')}
                className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
              >
                Full Schedule <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {/* Combine Today's Timetable classes & Today's Schedule items */}
              {(!data?.today_classes || data.today_classes.length === 0) &&
              (!data?.today_schedules || data.today_schedules.length === 0) ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  <Calendar className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600 mb-2" />
                  No classes or schedule items for today. Add one to plan your day!
                  <div className="mt-3">
                    <button
                      onClick={() => onOpenQuickAdd('schedule')}
                      className="rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:text-indigo-400"
                    >
                      + Add Schedule Item
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Today's Classes from Timetable */}
                  {data?.today_classes?.map((cls) => (
                    <div
                      key={`class-${cls.id}`}
                      className="flex items-center justify-between rounded-2xl border border-blue-100 bg-blue-50/40 p-3.5 dark:border-blue-900/30 dark:bg-blue-950/20"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm font-bold text-xs">
                          {cls.start_time}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-800 dark:text-slate-200">
                              {cls.subject_name || 'Class Lecture'}
                            </span>
                            <span className="rounded bg-blue-200/80 px-1.5 py-0.2 text-[9px] font-bold text-blue-800 dark:bg-blue-900 dark:text-blue-300">
                              Class
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {cls.start_time} - {cls.end_time} • Room {cls.room || 'LH'} • {cls.faculty}
                          </p>
                        </div>
                      </div>
                      <span className="rounded-lg bg-blue-100 px-2 py-1 text-[10px] font-semibold text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                        Timetable
                      </span>
                    </div>
                  ))}

                  {/* Today's Schedule items */}
                  {data?.today_schedules?.map((s) => (
                    <div
                      key={`sched-${s.id}`}
                      className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5 transition hover:bg-white dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-slate-800/80"
                    >
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => handleToggleScheduleStatus(s)}
                          title="Click to toggle completion"
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-lg border transition ${
                            s.status === 'Completed'
                              ? 'border-emerald-500 bg-emerald-500 text-white'
                              : 'border-slate-300 hover:border-indigo-500 dark:border-slate-600'
                          }`}
                        >
                          {s.status === 'Completed' && <CheckCircle2 className="h-3.5 w-3.5" />}
                        </button>
                        <div>
                          <div className="flex items-center gap-2">
                            <p
                              className={`text-xs font-bold ${
                                s.status === 'Completed'
                                  ? 'line-through text-slate-400 dark:text-slate-500'
                                  : 'text-slate-800 dark:text-slate-200'
                              }`}
                            >
                              {s.title}
                            </p>
                            <span
                              className={`rounded px-1.5 py-0.2 text-[9px] font-bold ${
                                s.category === 'Study'
                                  ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300'
                                  : s.category === 'Assignment'
                                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                                  : s.category === 'Exam'
                                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300'
                                  : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {s.category}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {s.start_time} - {s.end_time} {s.description ? `• ${s.description}` : ''}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          s.priority === 'High'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'
                            : s.priority === 'Medium'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {s.priority}
                      </span>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>

          {/* Today's Tasks Section (allows checking off directly!) */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Today's Tasks & To-Dos
                </h2>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  Check off items directly to boost your daily progress
                </p>
              </div>
              <button
                onClick={() => onNavigate('tasks')}
                className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
              >
                All Tasks <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {(!data?.today_tasks || data.today_tasks.length === 0) ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-500 mb-1" />
                  No tasks due today. Excellent work staying ahead!
                </div>
              ) : (
                data.today_tasks.map((task) => (
                  <div
                    key={task.id}
                    className={`flex items-center justify-between rounded-2xl p-3 border transition ${
                      task.status === 'Completed'
                        ? 'border-emerald-100 bg-emerald-50/40 dark:border-emerald-950/30 dark:bg-emerald-950/20'
                        : 'border-slate-200/70 bg-white dark:border-slate-800 dark:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleToggleTaskStatus(task)}
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-lg border transition ${
                          task.status === 'Completed'
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 hover:border-indigo-600 dark:border-slate-600'
                        }`}
                      >
                        {task.status === 'Completed' && <CheckCircle2 className="h-3.5 w-3.5" />}
                      </button>
                      <div>
                        <p
                          className={`text-xs font-semibold ${
                            task.status === 'Completed'
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {task.subject_name || 'General'} • {task.task_type}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        task.priority === 'High'
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'
                          : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                      }`}
                    >
                      {task.priority}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Mini Productivity Chart, Upcoming Deadlines, Upcoming Exams */}
        <div className="space-y-6">
          {/* Weekly Task Productivity Chart */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Weekly Task Completion
                </h3>
                <p className="text-[11px] text-slate-400">Mon - Sun progress</p>
              </div>
              <button
                onClick={() => onNavigate('analytics')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
              >
                Analytics →
              </button>
            </div>
            <div className="mt-3 h-44">
              <Bar data={chartData} options={chartOptions} />
            </div>
          </div>

          {/* Upcoming Deadlines */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Upcoming Deadlines
              </h3>
              <button
                onClick={() => onNavigate('tasks')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
              >
                View all
              </button>
            </div>
            <div className="mt-3 space-y-2.5">
              {(!data?.upcoming_deadlines || data.upcoming_deadlines.length === 0) ? (
                <p className="py-4 text-center text-xs text-slate-400">No upcoming deadlines.</p>
              ) : (
                data.upcoming_deadlines.slice(0, 4).map((dl) => (
                  <div
                    key={dl.id}
                    className="flex items-center justify-between rounded-xl p-2.5 bg-slate-50 dark:bg-slate-800/40"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {dl.title}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {dl.subject_name || 'Subject'} • Due {dl.due_date}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                        dl.is_overdue
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'
                          : dl.days_remaining === 0
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                          : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                      }`}
                    >
                      {dl.is_overdue
                        ? 'Overdue'
                        : dl.days_remaining === 0
                        ? 'Due Today'
                        : `${dl.days_remaining}d left`}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Upcoming Exams Countdown Card */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Exam Countdown
              </h3>
              <button
                onClick={() => onNavigate('exams')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
              >
                Planner →
              </button>
            </div>
            <div className="mt-3 space-y-3">
              {(!data?.upcoming_exams || data.upcoming_exams.length === 0) ? (
                <p className="py-4 text-center text-xs text-slate-400">No upcoming exams scheduled.</p>
              ) : (
                data.upcoming_exams.slice(0, 3).map((exam) => (
                  <div
                    key={exam.id}
                    className="flex items-center justify-between rounded-2xl border border-purple-100 bg-purple-50/40 p-3 dark:border-purple-900/30 dark:bg-purple-950/20"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {exam.subject_name || 'Midterm Exam'}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        {exam.exam_date} at {exam.exam_time} • {exam.venue || 'Exam Hall'}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="inline-block rounded-xl bg-purple-600 px-2.5 py-1 text-xs font-extrabold text-white shadow-sm">
                        {exam.days_remaining}d
                      </span>
                      <p className="text-[9px] text-purple-600 font-semibold dark:text-purple-400">remaining</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
