import React, { useState, useEffect } from 'react';
import {
  BookMarked,
  Plus,
  Clock,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Trash2,
  Edit,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { apiRequest } from '../api';
import { StudySession, Subject } from '../types';

export const StudyPage: React.FC = () => {
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [stats, setStats] = useState({ today_hours: 0, weekly_hours: 0, monthly_hours: 0 });
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Quick Study Timer state
  const [timerSeconds, setTimerSeconds] = useState(1500); // 25 min default pomodoro
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    let interval: any = null;
    if (timerRunning && timerSeconds > 0) {
      interval = setInterval(() => setTimerSeconds((prev) => prev - 1), 1000);
    } else if (timerSeconds === 0 && timerRunning) {
      setTimerRunning(false);
      confetti({ particleCount: 50 });
      alert('Pomodoro study block completed! Great focus!');
    }
    return () => clearInterval(interval);
  }, [timerRunning, timerSeconds]);

  const [formData, setFormData] = useState({
    subject_id: '',
    topic: '',
    date: new Date().toISOString().split('T')[0],
    start_time: '18:00',
    end_time: '19:30',
    duration_minutes: 90,
    status: 'Pending' as 'Pending' | 'In Progress' | 'Completed',
    notes: '',
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [sessRes, subRes, statsRes] = await Promise.all([
        apiRequest<StudySession[]>('/api/study-sessions'),
        apiRequest<Subject[]>('/api/subjects'),
        apiRequest<{ today_hours: number; weekly_hours: number; monthly_hours: number }>('/api/study-sessions/stats'),
      ]);
      setSessions(sessRes);
      setSubjects(subRes);
      setStats(statsRes);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenAdd = () => {
    setEditingSession(null);
    setFormData({
      subject_id: subjects.length > 0 ? String(subjects[0].id) : '',
      topic: '',
      date: new Date().toISOString().split('T')[0],
      start_time: '18:00',
      end_time: '19:30',
      duration_minutes: 90,
      status: 'Pending',
      notes: '',
    });
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (ss: StudySession) => {
    setEditingSession(ss);
    setFormData({
      subject_id: ss.subject_id ? String(ss.subject_id) : '',
      topic: ss.topic,
      date: ss.date,
      start_time: ss.start_time,
      end_time: ss.end_time,
      duration_minutes: ss.duration_minutes,
      status: ss.status,
      notes: ss.notes || '',
    });
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    try {
      const payload = {
        ...formData,
        subject_id: formData.subject_id ? Number(formData.subject_id) : null,
      };

      if (editingSession) {
        await apiRequest(`/api/study-sessions/${editingSession.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setSuccessMsg('Study session updated!');
      } else {
        await apiRequest('/api/study-sessions', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setSuccessMsg('Study session added to schedule!');
      }

      setModalOpen(false);
      setTimeout(() => setSuccessMsg(null), 3000);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save study session.');
    }
  };

  const handleToggleStatus = async (ss: StudySession) => {
    const nextStatus = ss.status === 'Completed' ? 'Pending' : 'Completed';
    try {
      if (nextStatus === 'Completed') {
        confetti({ particleCount: 40 });
      }
      await apiRequest(`/api/study-sessions/${ss.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this study session?')) return;
    try {
      await apiRequest(`/api/study-sessions/${id}`, { method: 'DELETE' });
      setSuccessMsg('Study session deleted.');
      setTimeout(() => setSuccessMsg(null), 3000);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const formatTimer = () => {
    const mins = Math.floor(timerSeconds / 60);
    const secs = timerSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            Study Planner & Revision
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Log topic-wise revision blocks, track total study hours, and stay focused
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          Plan Study Session
        </button>
      </div>

      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {successMsg}
        </div>
      )}

      {/* 3 Metric Cards + Pomodoro Quick Block */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 shadow-sm">
          <span className="text-xs font-semibold text-slate-400">Today's Study Time</span>
          <p className="mt-2 text-2xl font-black text-slate-800 dark:text-white">
            {stats.today_hours} hours
          </p>
          <p className="mt-1 text-[11px] text-emerald-600 font-semibold">Completed focus blocks</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 shadow-sm">
          <span className="text-xs font-semibold text-slate-400">Weekly Study Time</span>
          <p className="mt-2 text-2xl font-black text-slate-800 dark:text-white">
            {stats.weekly_hours} hours
          </p>
          <p className="mt-1 text-[11px] text-indigo-600 font-semibold">Last 7 days total</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 shadow-sm">
          <span className="text-xs font-semibold text-slate-400">Monthly Study Time</span>
          <p className="mt-2 text-2xl font-black text-slate-800 dark:text-white">
            {stats.monthly_hours} hours
          </p>
          <p className="mt-1 text-[11px] text-purple-600 font-semibold">Current month milestone</p>
        </div>

        {/* Quick Pomodoro Widget */}
        <div className="rounded-2xl border border-indigo-100 bg-gradient-to-tr from-indigo-50 to-indigo-100/50 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
              Focus Pomodoro
            </span>
            <Sparkles className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-1 flex items-center justify-between">
            <span className="text-2xl font-black tracking-tight text-indigo-700 dark:text-indigo-300 font-mono">
              {formatTimer()}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setTimerRunning(!timerRunning)}
                className="rounded-lg bg-indigo-600 p-2 text-white shadow-sm hover:bg-indigo-500"
              >
                {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <button
                onClick={() => {
                  setTimerRunning(false);
                  setTimerSeconds(1500);
                }}
                className="rounded-lg bg-slate-200 p-2 text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Study Sessions List */}
      {loading ? (
        <div className="py-16 text-center text-xs text-slate-400">Loading study sessions...</div>
      ) : sessions.length === 0 ? (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-12 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <BookMarked className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600 mb-3" />
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
            No study sessions planned.
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Plan your revision topics, problem sets, and textbook readings.
          </p>
          <button
            onClick={handleOpenAdd}
            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500"
          >
            + Plan Study Session
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map((ss) => (
            <div
              key={ss.id}
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border p-4 shadow-sm transition ${
                ss.status === 'Completed'
                  ? 'border-emerald-100 bg-emerald-50/25 dark:border-emerald-950/30 dark:bg-emerald-950/15'
                  : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex items-start sm:items-center gap-3">
                <button
                  onClick={() => handleToggleStatus(ss)}
                  title="Toggle completed"
                  className={`mt-0.5 sm:mt-0 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition ${
                    ss.status === 'Completed'
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-300 hover:border-indigo-600 dark:border-slate-600'
                  }`}
                >
                  {ss.status === 'Completed' && <CheckCircle2 className="h-4 w-4" />}
                </button>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-sm font-bold ${
                        ss.status === 'Completed'
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {ss.topic}
                    </span>

                    {ss.subject_name && (
                      <span
                        className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                        style={{ backgroundColor: ss.subject_color || '#4f46e5' }}
                      >
                        {ss.subject_name}
                      </span>
                    )}

                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                      {ss.duration_minutes} mins ({(ss.duration_minutes / 60).toFixed(1)}h)
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {ss.date}
                    </span>{' '}
                    • {ss.start_time} - {ss.end_time}
                    {ss.notes && ` • ${ss.notes}`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                    ss.status === 'Completed'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300'
                      : ss.status === 'In Progress'
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {ss.status}
                </span>

                <button
                  onClick={() => handleOpenEdit(ss)}
                  title="Edit session"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                >
                  <Edit className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(ss.id)}
                  title="Delete session"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Add / Edit Study Session */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {editingSession ? 'Edit Study Session' : 'Plan Study Session'}
            </h3>
            <p className="text-xs text-slate-400">
              Set revision topics, estimated duration, and dates.
            </p>

            {errorMsg && (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-rose-50 p-2.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Topic / Chapter *
                </label>
                <input
                  type="text"
                  required
                  value={formData.topic}
                  onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
                  placeholder="e.g. Memory Management & Paging Algorithms"
                  className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Subject
                </label>
                <select
                  value={formData.subject_id}
                  onChange={(e) => setFormData({ ...formData, subject_id: e.target.value })}
                  className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="">No Subject (General)</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Start Time
                  </label>
                  <input
                    type="time"
                    value={formData.start_time}
                    onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                    className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    End Time
                  </label>
                  <input
                    type="time"
                    value={formData.end_time}
                    onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                    className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    min={15}
                    step={15}
                    value={formData.duration_minutes}
                    onChange={(e) => setFormData({ ...formData, duration_minutes: Number(e.target.value) })}
                    className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500 shadow-md shadow-indigo-600/20"
                >
                  {editingSession ? 'Update Session' : 'Save Session'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
