import React, { useState, useEffect } from 'react';
import {
  Search,
  X,
  CheckSquare,
  BookOpen,
  GraduationCap,
  CalendarCheck,
  BookMarked,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { apiRequest } from '../api';
import { Task, Subject, Exam, ScheduleItem, StudySession } from '../types';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: string) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<{
    tasks: Task[];
    subjects: Subject[];
    exams: Exam[];
    schedules: ScheduleItem[];
    study_sessions: StudySession[];
  }>({
    tasks: [],
    subjects: [],
    exams: [],
    schedules: [],
    study_sessions: [],
  });

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setResults({ tasks: [], subjects: [], exams: [], schedules: [], study_sessions: [] });
      return;
    }

    const timer = setTimeout(async () => {
      if (query.trim().length > 0) {
        setLoading(true);
        try {
          const res = await apiRequest(`/api/search?q=${encodeURIComponent(query.trim())}`);
          setResults(res);
        } catch (err) {
          console.error(err);
        } finally {
          setLoading(false);
        }
      } else {
        setResults({ tasks: [], subjects: [], exams: [], schedules: [], study_sessions: [] });
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query, isOpen]);

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totalResults =
    results.tasks.length +
    results.subjects.length +
    results.exams.length +
    results.schedules.length +
    results.study_sessions.length;

  const handleSelect = (tab: string) => {
    onNavigate(tab);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-20 sm:pt-24 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-800 overflow-hidden">
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3 border-b border-slate-100 dark:border-slate-700 gap-3">
          <Search className="h-5 w-5 text-slate-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks, subjects, exams, schedules, study notes..."
            autoFocus
            className="w-full bg-transparent text-sm text-slate-800 placeholder-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder-slate-500"
          />
          {loading && <Loader2 className="h-4 w-4 animate-spin text-indigo-600 shrink-0" />}
          <button
            onClick={onClose}
            aria-label="Close search"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search Results Area */}
        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-4">
          {query.trim().length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">
              Type keywords like "DBMS", "Assignment", "Exam", "Lab", "Algorithm"...
            </div>
          ) : totalResults === 0 && !loading ? (
            <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No matching records found for "{query}".
            </div>
          ) : (
            <>
              {/* Tasks Results */}
              {results.tasks.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                    <CheckSquare className="h-3.5 w-3.5 text-indigo-500" />
                    Tasks ({results.tasks.length})
                  </div>
                  <div className="space-y-1">
                    {results.tasks.map((task) => (
                      <div
                        key={task.id}
                        onClick={() => handleSelect('tasks')}
                        className="group flex cursor-pointer items-center justify-between rounded-xl p-2 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition"
                      >
                        <div>
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                            {task.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {task.task_type} • Due: {task.due_date} • Priority: {task.priority}
                          </p>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-300 opacity-0 group-hover:opacity-100 group-hover:text-indigo-600 transition" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Subjects Results */}
              {results.subjects.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                    <BookOpen className="h-3.5 w-3.5 text-blue-500" />
                    Subjects ({results.subjects.length})
                  </div>
                  <div className="space-y-1">
                    {results.subjects.map((sub) => (
                      <div
                        key={sub.id}
                        onClick={() => handleSelect('subjects')}
                        className="group flex cursor-pointer items-center justify-between rounded-xl p-2 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition"
                      >
                        <div>
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                            {sub.name} ({sub.code})
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Faculty: {sub.faculty || 'Unassigned'}
                          </p>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-300 opacity-0 group-hover:opacity-100 group-hover:text-indigo-600 transition" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Exams Results */}
              {results.exams.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                    <GraduationCap className="h-3.5 w-3.5 text-rose-500" />
                    Exams ({results.exams.length})
                  </div>
                  <div className="space-y-1">
                    {results.exams.map((exam) => (
                      <div
                        key={exam.id}
                        onClick={() => handleSelect('exams')}
                        className="group flex cursor-pointer items-center justify-between rounded-xl p-2 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition"
                      >
                        <div>
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                            {exam.subject_name || 'Exam'}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Date: {exam.exam_date} at {exam.exam_time} • Venue: {exam.venue || 'TBA'}
                          </p>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-300 opacity-0 group-hover:opacity-100 group-hover:text-indigo-600 transition" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Schedules Results */}
              {results.schedules.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                    <CalendarCheck className="h-3.5 w-3.5 text-emerald-500" />
                    Schedule Items ({results.schedules.length})
                  </div>
                  <div className="space-y-1">
                    {results.schedules.map((s) => (
                      <div
                        key={s.id}
                        onClick={() => handleSelect('schedule')}
                        className="group flex cursor-pointer items-center justify-between rounded-xl p-2 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition"
                      >
                        <div>
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                            {s.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {s.date} • {s.start_time} - {s.end_time} • {s.category}
                          </p>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-300 opacity-0 group-hover:opacity-100 group-hover:text-indigo-600 transition" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Study Sessions Results */}
              {results.study_sessions.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                    <BookMarked className="h-3.5 w-3.5 text-purple-500" />
                    Study Sessions ({results.study_sessions.length})
                  </div>
                  <div className="space-y-1">
                    {results.study_sessions.map((ss) => (
                      <div
                        key={ss.id}
                        onClick={() => handleSelect('study')}
                        className="group flex cursor-pointer items-center justify-between rounded-xl p-2 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition"
                      >
                        <div>
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                            {ss.topic}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {ss.subject_name || 'Subject'} • {ss.duration_minutes} mins • {ss.date}
                          </p>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-300 opacity-0 group-hover:opacity-100 group-hover:text-indigo-600 transition" />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
