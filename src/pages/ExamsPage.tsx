import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Plus,
  Clock,
  MapPin,
  Calendar,
  Trash2,
  Edit,
  CheckCircle2,
  AlertCircle,
  FileText,
} from 'lucide-react';
import { apiRequest } from '../api';
import { Exam, Subject } from '../types';

export const ExamsPage: React.FC = () => {
  const [exams, setExams] = useState<Exam[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    subject_id: '',
    exam_date: new Date().toISOString().split('T')[0],
    exam_time: '10:00',
    venue: '',
    notes: '',
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [examRes, subRes] = await Promise.all([
        apiRequest<Exam[]>('/api/exams'),
        apiRequest<Subject[]>('/api/subjects'),
      ]);
      setExams(examRes);
      setSubjects(subRes);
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
    setEditingExam(null);
    setFormData({
      subject_id: subjects.length > 0 ? String(subjects[0].id) : '',
      exam_date: new Date().toISOString().split('T')[0],
      exam_time: '10:00',
      venue: 'Main Examination Hall',
      notes: '',
    });
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (exam: Exam) => {
    setEditingExam(exam);
    setFormData({
      subject_id: exam.subject_id ? String(exam.subject_id) : '',
      exam_date: exam.exam_date,
      exam_time: exam.exam_time,
      venue: exam.venue || '',
      notes: exam.notes || '',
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

      if (editingExam) {
        await apiRequest(`/api/exams/${editingExam.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setSuccessMsg('Exam updated successfully!');
      } else {
        await apiRequest('/api/exams', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setSuccessMsg('Exam added to planner!');
      }

      setModalOpen(false);
      setTimeout(() => setSuccessMsg(null), 3000);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save exam.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this exam entry?')) return;
    try {
      await apiRequest(`/api/exams/${id}`, { method: 'DELETE' });
      setSuccessMsg('Exam entry removed.');
      setTimeout(() => setSuccessMsg(null), 3000);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            Semester Exam Planner
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track midterm exams, lab practicals, theory tests, and countdowns
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          Add Exam
        </button>
      </div>

      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {successMsg}
        </div>
      )}

      {/* Exams Grid */}
      {loading ? (
        <div className="py-16 text-center text-xs text-slate-400">Loading exams...</div>
      ) : exams.length === 0 ? (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-12 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <GraduationCap className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600 mb-3" />
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
            No upcoming exams.
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Add your midterms, finals, or lab practical dates to stay prepared!
          </p>
          <button
            onClick={handleOpenAdd}
            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500"
          >
            + Add Exam
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {exams.map((exam) => (
            <div
              key={exam.id}
              className={`relative overflow-hidden rounded-3xl border p-5 shadow-sm transition hover:shadow-md ${
                exam.is_completed
                  ? 'border-slate-200 bg-slate-50/70 opacity-75 dark:border-slate-800 dark:bg-slate-900/60'
                  : 'border-purple-100 bg-white dark:border-purple-950/40 dark:bg-slate-900'
              }`}
            >
              <div
                className="absolute top-0 left-0 right-0 h-2"
                style={{ backgroundColor: exam.subject_color || '#9333ea' }}
              />

              <div className="flex items-start justify-between">
                <div>
                  <span className="rounded-lg bg-purple-50 px-2 py-0.5 text-[10px] font-bold text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                    {exam.subject_code || 'EXAM'}
                  </span>
                  <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                    {exam.subject_name || 'Midterm Examination'}
                  </h3>
                </div>

                {/* Countdown Badge */}
                <div className="text-right">
                  {exam.is_completed ? (
                    <span className="rounded-xl bg-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      Completed
                    </span>
                  ) : (
                    <div className="rounded-2xl bg-gradient-to-tr from-purple-700 to-indigo-600 px-3 py-1.5 text-center text-white shadow-sm">
                      <span className="text-xs font-black">
                        {exam.days_remaining === 0 ? 'TODAY' : `${exam.days_remaining}d`}
                      </span>
                      <p className="text-[9px] font-medium leading-none text-purple-200">
                        {exam.days_remaining === 0 ? 'Exam Day' : 'remaining'}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-400">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {exam.exam_date}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-slate-400 shrink-0" />
                  <span>Time: {exam.exam_time}</span>
                </div>

                {exam.venue && (
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                    <span>Venue: {exam.venue}</span>
                  </div>
                )}

                {exam.notes && (
                  <div className="flex items-start gap-2 pt-1 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                    <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span className="text-slate-500 italic">{exam.notes}</span>
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-end gap-1 border-t border-slate-100 pt-3 dark:border-slate-800">
                <button
                  onClick={() => handleOpenEdit(exam)}
                  title="Edit exam"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                >
                  <Edit className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(exam.id)}
                  title="Delete exam"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Add / Edit Exam */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {editingExam ? 'Edit Exam' : 'Add New Exam'}
            </h3>
            <p className="text-xs text-slate-400">
              Schedule test dates, reporting times, syllabus units, and venue.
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
                  Subject *
                </label>
                <select
                  required
                  value={formData.subject_id}
                  onChange={(e) => setFormData({ ...formData, subject_id: e.target.value })}
                  className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="">Select Exam Subject</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Exam Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.exam_date}
                    onChange={(e) => setFormData({ ...formData, exam_date: e.target.value })}
                    className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Exam Time *
                  </label>
                  <input
                    type="time"
                    required
                    value={formData.exam_time}
                    onChange={(e) => setFormData({ ...formData, exam_time: e.target.value })}
                    className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Venue / Hall Location
                </label>
                <input
                  type="text"
                  value={formData.venue}
                  onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                  placeholder="e.g. Main Examination Hall B (Room 401) or Lab 2"
                  className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Syllabus Units & Notes
                </label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="e.g. Units 1 through 3: Relational Calculus, Normalization, ER diagrams"
                  className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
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
                  {editingExam ? 'Save Changes' : 'Schedule Exam'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
