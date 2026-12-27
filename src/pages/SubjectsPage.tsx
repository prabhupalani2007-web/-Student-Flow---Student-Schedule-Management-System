import React, { useState, useEffect } from 'react';
import { BookOpen, Plus, Trash2, Edit, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import { apiRequest } from '../api';
import { Subject } from '../types';

export const SubjectsPage: React.FC = () => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    faculty: '',
    color: '#4f46e5',
  });

  const colors = [
    '#4f46e5', // indigo
    '#0284c7', // sky
    '#059669', // emerald
    '#d97706', // amber
    '#9333ea', // purple
    '#e11d48', // rose
    '#0d9488', // teal
    '#475569', // slate
  ];

  const fetchSubjects = async () => {
    try {
      setLoading(true);
      const data = await apiRequest<Subject[]>('/api/subjects');
      setSubjects(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubjects();
  }, []);

  const handleOpenAdd = () => {
    setEditingSubject(null);
    setFormData({
      name: '',
      code: '',
      faculty: '',
      color: colors[subjects.length % colors.length],
    });
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (sub: Subject) => {
    setEditingSubject(sub);
    setFormData({
      name: sub.name,
      code: sub.code,
      faculty: sub.faculty || '',
      color: sub.color || '#4f46e5',
    });
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    try {
      if (editingSubject) {
        await apiRequest(`/api/subjects/${editingSubject.id}`, {
          method: 'PUT',
          body: JSON.stringify(formData),
        });
        setSuccessMsg('Subject updated successfully!');
      } else {
        await apiRequest('/api/subjects', {
          method: 'POST',
          body: JSON.stringify(formData),
        });
        setSuccessMsg('Subject added!');
      }

      setModalOpen(false);
      setTimeout(() => setSuccessMsg(null), 3000);
      fetchSubjects();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save subject.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this subject? Connected timetable slots and tasks will lose their subject link.')) return;
    try {
      await apiRequest(`/api/subjects/${id}`, { method: 'DELETE' });
      setSuccessMsg('Subject deleted.');
      setTimeout(() => setSuccessMsg(null), 3000);
      fetchSubjects();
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
            Subjects & Courses
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage your academic subjects, codes, and professors
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          Add Subject
        </button>
      </div>

      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {successMsg}
        </div>
      )}

      {/* Subjects Grid */}
      {loading ? (
        <div className="py-16 text-center text-xs text-slate-400">Loading subjects...</div>
      ) : subjects.length === 0 ? (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-12 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <BookOpen className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600 mb-3" />
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
            No subjects added yet.
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Add your semester courses to enable timetable, tasks, exams, and study planning!
          </p>
          <button
            onClick={handleOpenAdd}
            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500"
          >
            + Add First Subject
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map((sub) => (
            <div
              key={sub.id}
              className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
            >
              <div
                className="absolute top-0 left-0 right-0 h-2"
                style={{ backgroundColor: sub.color || '#4f46e5' }}
              />

              <div className="flex items-start justify-between">
                <div>
                  <span
                    className="inline-block rounded-lg px-2 py-0.5 text-[10px] font-bold text-white"
                    style={{ backgroundColor: sub.color || '#4f46e5' }}
                  >
                    {sub.code}
                  </span>
                  <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                    {sub.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {sub.faculty ? `Faculty: ${sub.faculty}` : 'Faculty: Not assigned'}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEdit(sub)}
                    title="Edit subject"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(sub.id)}
                    title="Delete subject"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <span>{sub.weekly_classes_count || 0} classes/week</span>
                <span>{sub.pending_tasks_count || 0} pending tasks</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Add / Edit Subject */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {editingSubject ? 'Edit Subject' : 'Add New Subject'}
            </h3>
            <p className="text-xs text-slate-400">
              Provide course name, code, faculty, and color badge.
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
                  Subject Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Data Structures & Algorithms"
                  className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Subject Code *
                </label>
                <input
                  type="text"
                  required
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  placeholder="e.g. 21CS32"
                  className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Faculty / Professor Name
                </label>
                <input
                  type="text"
                  value={formData.faculty}
                  onChange={(e) => setFormData({ ...formData, faculty: e.target.value })}
                  placeholder="e.g. Prof. V. Kumar"
                  className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Color Tag
                </label>
                <div className="flex items-center gap-2">
                  {colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setFormData({ ...formData, color: c })}
                      className={`h-7 w-7 rounded-full border-2 transition ${
                        formData.color === c ? 'border-indigo-600 scale-110 shadow-sm' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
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
                  {editingSubject ? 'Update Subject' : 'Add Subject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
