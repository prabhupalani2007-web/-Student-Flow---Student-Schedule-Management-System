import React, { useState, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  MapPin,
  CheckCircle2,
  X,
} from 'lucide-react';
import { apiRequest } from '../api';
import { ScheduleItem, Task, Exam, StudySession, TimetableEntry } from '../types';

export const CalendarPage: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [calendarData, setCalendarData] = useState<{
    schedules: ScheduleItem[];
    tasks: Task[];
    exams: Exam[];
    study_sessions: StudySession[];
    timetable: TimetableEntry[];
  }>({
    schedules: [],
    tasks: [],
    exams: [],
    study_sessions: [],
    timetable: [],
  });
  const [loading, setLoading] = useState(true);

  // Modal for clicking date to add item
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<'Class' | 'Study' | 'Assignment' | 'Exam' | 'Personal'>('Study');
  const [newStartTime, setNewStartTime] = useState('10:00');
  const [newEndTime, setNewEndTime] = useState('11:00');

  // Modal for clicking an event to view details
  const [selectedEvent, setSelectedEvent] = useState<{
    title: string;
    type: string;
    time?: string;
    details?: string;
    color?: string;
  } | null>(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-11
  const monthString = `${year}-${String(month + 1).padStart(2, '0')}`;

  const fetchMonthData = async () => {
    try {
      setLoading(true);
      const res = await apiRequest(`/api/calendar?month=${monthString}`);
      setCalendarData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMonthData();
  }, [monthString]);

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const todayMonth = () => {
    setCurrentDate(new Date());
  };

  // Generate calendar grid
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = (new Date(year, month, 1).getDay() + 6) % 7; // Monday as 0
  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const daysArray: (number | null)[] = [];
  for (let i = 0; i < firstDayIndex; i++) {
    daysArray.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    daysArray.push(d);
  }

  const handleDateClick = (dayNumber: number) => {
    const formatted = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNumber).padStart(2, '0')}`;
    setSelectedDate(formatted);
    setNewTitle('');
    setAddModalOpen(true);
  };

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate || !newTitle.trim()) return;

    try {
      await apiRequest('/api/schedules', {
        method: 'POST',
        body: JSON.stringify({
          title: newTitle.trim(),
          date: selectedDate,
          start_time: newStartTime,
          end_time: newEndTime,
          category: newCategory,
          priority: 'Medium',
          status: 'Pending',
        }),
      });
      setAddModalOpen(false);
      fetchMonthData();
    } catch (err) {
      console.error(err);
    }
  };

  const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            Academic Calendar
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Monthly aggregate view of classes, assignments, exams, and study sessions
          </p>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center gap-2">
          <button
            onClick={todayMonth}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          >
            Today
          </button>
          <button
            onClick={prevMonth}
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-32 text-center text-xs font-bold text-slate-800 dark:text-slate-200">
            {monthName}
          </span>
          <button
            onClick={nextMonth}
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
          <span className="text-slate-600 dark:text-slate-400">Schedule</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
          <span className="text-slate-600 dark:text-slate-400">Tasks Due</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
          <span className="text-slate-600 dark:text-slate-400">Exams</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          <span className="text-slate-600 dark:text-slate-400">Study Sessions</span>
        </div>
      </div>

      {/* Calendar Grid Container */}
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {/* Days of Week Header */}
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/70 text-center text-xs font-bold text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
          {daysOfWeek.map((d) => (
            <div key={d} className="py-3">
              {d}
            </div>
          ))}
        </div>

        {/* Days Cells */}
        <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-slate-100 dark:divide-slate-800">
          {daysArray.map((day, idx) => {
            if (!day) {
              return <div key={`empty-${idx}`} className="min-h-24 bg-slate-50/20 dark:bg-slate-900/30" />;
            }

            const dayString = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isToday = dayString === new Date().toISOString().split('T')[0];

            // Events on this date
            const daySchedules = calendarData.schedules.filter((s) => s.date === dayString);
            const dayTasks = calendarData.tasks.filter((t) => t.due_date === dayString);
            const dayExams = calendarData.exams.filter((e) => e.exam_date === dayString);
            const dayStudy = calendarData.study_sessions.filter((ss) => ss.date === dayString);

            return (
              <div
                key={dayString}
                onClick={() => handleDateClick(day)}
                className={`group min-h-24 p-2 transition cursor-pointer hover:bg-indigo-50/40 dark:hover:bg-slate-800/70 ${
                  isToday ? 'bg-indigo-50/30 dark:bg-indigo-950/20' : ''
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                      isToday
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {day}
                  </span>
                  <Plus className="h-3 w-3 text-slate-300 opacity-0 group-hover:opacity-100 hover:text-indigo-600 transition" />
                </div>

                {/* Event Tags */}
                <div className="space-y-1">
                  {dayExams.map((exam) => (
                    <div
                      key={`e-${exam.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEvent({
                          title: exam.subject_name || 'Exam',
                          type: 'Exam',
                          time: exam.exam_time,
                          details: `Venue: ${exam.venue || 'Exam Hall'}. ${exam.notes || ''}`,
                          color: '#e11d48',
                        });
                      }}
                      className="truncate rounded bg-rose-100 px-1.5 py-0.5 text-[9px] font-bold text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                    >
                      🎓 {exam.subject_code || 'EXAM'} {exam.exam_time}
                    </div>
                  ))}

                  {dayTasks.map((task) => (
                    <div
                      key={`t-${task.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEvent({
                          title: task.title,
                          type: 'Task Due',
                          time: task.due_date,
                          details: `${task.task_type} • Priority: ${task.priority} • Status: ${task.status}`,
                          color: '#f59e0b',
                        });
                      }}
                      className="truncate rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                    >
                      📝 {task.title}
                    </div>
                  ))}

                  {daySchedules.map((s) => (
                    <div
                      key={`s-${s.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEvent({
                          title: s.title,
                          type: 'Schedule',
                          time: `${s.start_time} - ${s.end_time}`,
                          details: `${s.category} • ${s.description || ''}`,
                          color: '#4f46e5',
                        });
                      }}
                      className="truncate rounded bg-indigo-100 px-1.5 py-0.5 text-[9px] font-bold text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
                    >
                      ⏱ {s.start_time} {s.title}
                    </div>
                  ))}

                  {dayStudy.map((ss) => (
                    <div
                      key={`ss-${ss.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEvent({
                          title: ss.topic,
                          type: 'Study Session',
                          time: `${ss.start_time} - ${ss.end_time}`,
                          details: `${ss.duration_minutes} min study block`,
                          color: '#10b981',
                        });
                      }}
                      className="truncate rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                    >
                      📖 {ss.topic}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal Add Item for Clicked Date */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Add Schedule Item for {selectedDate}
            </h3>
            <p className="text-xs text-slate-400">Quickly block out a slot in your calendar.</p>

            <form onSubmit={handleCreateSchedule} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Algorithms Revision / DBMS Lab"
                  className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as any)}
                  className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="Study">Study Session</option>
                  <option value="Class">Class</option>
                  <option value="Assignment">Assignment</option>
                  <option value="Exam">Exam</option>
                  <option value="Personal">Personal</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Start Time
                  </label>
                  <input
                    type="time"
                    value={newStartTime}
                    onChange={(e) => setNewStartTime(e.target.value)}
                    className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    End Time
                  </label>
                  <input
                    type="time"
                    value={newEndTime}
                    onChange={(e) => setNewEndTime(e.target.value)}
                    className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500 shadow-md shadow-indigo-600/20"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal View Event Details */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-800">
            <div className="flex items-start justify-between">
              <div>
                <span
                  className="rounded-lg px-2 py-0.5 text-[10px] font-bold text-white"
                  style={{ backgroundColor: selectedEvent.color || '#4f46e5' }}
                >
                  {selectedEvent.type}
                </span>
                <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                  {selectedEvent.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedEvent(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedEvent.time && (
              <p className="mt-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Time: {selectedEvent.time}
              </p>
            )}

            {selectedEvent.details && (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                {selectedEvent.details}
              </p>
            )}

            <button
              onClick={() => setSelectedEvent(null)}
              className="mt-5 w-full rounded-xl bg-slate-900 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
            >
              Close Details
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
