export interface User {
  id: number;
  username: string;
  email: string;
}

export interface StudentProfile {
  id: number;
  user_id: number;
  full_name: string;
  college: string;
  course: string;
  semester: string;
  phone?: string;
  bio?: string;
  avatar_color?: string;
}

export interface UserSettings {
  id: number;
  user_id: number;
  dark_mode: number;
  email_notifications: number;
  study_reminders: number;
  default_view: string;
}

export interface Subject {
  id: number;
  user_id: number;
  name: string;
  code: string;
  faculty?: string;
  color?: string;
  created_at?: string;
  pending_tasks_count?: number;
  weekly_classes_count?: number;
}

export interface TimetableEntry {
  id: number;
  user_id: number;
  subject_id?: number | null;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
  start_time: string;
  end_time: string;
  room?: string;
  faculty?: string;
  notes?: string;
  subject_name?: string;
  subject_code?: string;
  subject_color?: string;
}

export type TaskType = 'Assignment' | 'Lab record' | 'Project' | 'Homework' | 'Revision task' | 'Other task';
export type TaskPriority = 'Low' | 'Medium' | 'High';
export type TaskStatus = 'Pending' | 'In Progress' | 'Completed';

export interface Task {
  id: number;
  user_id: number;
  subject_id?: number | null;
  title: string;
  description?: string;
  task_type: TaskType;
  due_date: string;
  priority: TaskPriority;
  status: TaskStatus;
  created_at: string;
  completed_at?: string | null;
  subject_name?: string;
  subject_code?: string;
  subject_color?: string;
  days_remaining?: number;
  is_overdue?: boolean;
}

export type ScheduleCategory = 'Class' | 'Study' | 'Assignment' | 'Exam' | 'Personal' | 'Other';
export type SchedulePriority = 'Low' | 'Medium' | 'High';
export type ScheduleStatus = 'Pending' | 'In Progress' | 'Completed';

export interface ScheduleItem {
  id: number;
  user_id: number;
  title: string;
  description?: string;
  date: string;
  start_time: string;
  end_time: string;
  category: ScheduleCategory;
  priority: SchedulePriority;
  status: ScheduleStatus;
}

export interface Exam {
  id: number;
  user_id: number;
  subject_id?: number | null;
  exam_date: string;
  exam_time: string;
  venue?: string;
  notes?: string;
  created_at?: string;
  subject_name?: string;
  subject_code?: string;
  subject_color?: string;
  days_remaining?: number;
  is_completed?: boolean;
}

export interface StudySession {
  id: number;
  user_id: number;
  subject_id?: number | null;
  topic: string;
  date: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  status: 'Pending' | 'In Progress' | 'Completed';
  notes?: string;
  subject_name?: string;
  subject_code?: string;
  subject_color?: string;
}

export interface Reminder {
  id: number;
  user_id: number;
  title: string;
  message: string;
  reminder_time: string;
  category: 'Task' | 'Exam' | 'Class' | 'Study' | 'Custom';
  is_read: number;
  created_at: string;
}

export interface DashboardSummary {
  today_classes_count: number;
  pending_tasks_count: number;
  completed_tasks_count: number;
  overdue_tasks_count: number;
  upcoming_exams_count: number;
  today_study_hours: number;
  weekly_study_hours: number;
  daily_completion_percentage: number;
}

export interface DashboardData {
  today_date_formatted: string;
  current_day_name: string;
  summary: DashboardSummary;
  today_classes: TimetableEntry[];
  today_schedules: ScheduleItem[];
  today_tasks: Task[];
  upcoming_deadlines: Task[];
  upcoming_exams: Exam[];
  weekly_chart: {
    labels: string[];
    data: number[];
  };
}

export interface AnalyticsData {
  metrics: {
    tasks_completed: number;
    tasks_pending: number;
    tasks_in_progress: number;
    tasks_overdue: number;
    total_tasks: number;
    completion_percentage: number;
    study_hours: number;
  };
  task_status_distribution: {
    completed: number;
    in_progress: number;
    pending: number;
  };
  weekly_completion: {
    labels: string[];
    data: number[];
    targets: number[];
  };
  subject_study_time: Array<{
    subject: string;
    color: string;
    hours: number;
  }>;
  productivity_trend: {
    labels: string[];
    scores: number[];
  };
}
