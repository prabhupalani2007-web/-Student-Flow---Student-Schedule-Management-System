import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  CheckSquare,
  Clock,
  TrendingUp,
  AlertCircle,
  PieChart as PieIcon,
  Activity,
} from 'lucide-react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  Filler,
} from 'chart.js';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api';
import { AnalyticsData } from '../types';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  Filler
);

export const AnalyticsPage: React.FC = () => {
  const { darkMode } = useAuth();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const res = await apiRequest<AnalyticsData>('/api/analytics');
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading || !data) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center text-xs text-slate-400">Loading productivity analytics...</div>
      </div>
    );
  }

  const { metrics, task_status_distribution, weekly_completion, subject_study_time, productivity_trend } =
    data;

  // Chart A: Weekly Completion Bar Chart
  const weeklyBarData = {
    labels: weekly_completion.labels,
    datasets: [
      {
        label: 'Tasks Completed',
        data: weekly_completion.data,
        backgroundColor: darkMode ? '#818cf8' : '#4f46e5',
        borderRadius: 8,
      },
      {
        label: 'Daily Target',
        data: weekly_completion.targets,
        backgroundColor: darkMode ? '#334155' : '#e2e8f0',
        borderRadius: 8,
      },
    ],
  };

  // Chart B: Subject Study Time Breakdown (Doughnut / Bar)
  const subjectLabels = subject_study_time.map((s) => s.subject);
  const subjectHours = subject_study_time.map((s) => s.hours);
  const subjectColors = subject_study_time.map((s) => s.color || '#6366f1');

  const subjectChartData = {
    labels: subjectLabels.length > 0 ? subjectLabels : ['No Data'],
    datasets: [
      {
        data: subjectHours.length > 0 ? subjectHours : [1],
        backgroundColor:
          subjectColors.length > 0
            ? subjectColors
            : ['#cbd5e1'],
        borderWidth: 0,
      },
    ],
  };

  // Chart C: Task Status Distribution (Doughnut)
  const taskStatusData = {
    labels: ['Completed', 'In Progress', 'Pending'],
    datasets: [
      {
        data: [
          task_status_distribution.completed,
          task_status_distribution.in_progress,
          task_status_distribution.pending,
        ],
        backgroundColor: ['#10b981', '#3b82f6', '#f59e0b'],
        borderWidth: 0,
      },
    ],
  };

  // Chart D: Productivity Trend (Line Chart)
  const trendData = {
    labels: productivity_trend.labels,
    datasets: [
      {
        label: 'Productivity Score',
        data: productivity_trend.scores,
        borderColor: '#6366f1',
        backgroundColor: darkMode ? 'rgba(99, 102, 241, 0.15)' : 'rgba(99, 102, 241, 0.08)',
        fill: true,
        tension: 0.35,
        pointBackgroundColor: '#6366f1',
        pointRadius: 4,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: {
          color: darkMode ? '#94a3b8' : '#64748b',
          font: { size: 11 },
          padding: 15,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: darkMode ? '#94a3b8' : '#64748b' },
      },
      y: {
        grid: { color: darkMode ? '#334155' : '#f1f5f9' },
        ticks: { color: darkMode ? '#94a3b8' : '#64748b' },
      },
    },
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: {
          color: darkMode ? '#94a3b8' : '#64748b',
          font: { size: 11 },
          padding: 12,
        },
      },
    },
    cutout: '70%',
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
          Productivity Analytics & Statistics
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Real-time metrics calculated from your SQLite study sessions and task completions
        </p>
      </div>

      {/* 5 Top Summary Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-400">Tasks Completed</span>
          <p className="mt-2 text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {metrics.tasks_completed}
          </p>
          <p className="text-[10px] text-slate-400 mt-1">Finished on time</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-400">Tasks Pending</span>
          <p className="mt-2 text-2xl font-black text-amber-600 dark:text-amber-400">
            {metrics.tasks_pending}
          </p>
          <p className="text-[10px] text-slate-400 mt-1">Active items</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-400">Overdue Tasks</span>
          <p className="mt-2 text-2xl font-black text-rose-600 dark:text-rose-400">
            {metrics.tasks_overdue}
          </p>
          <p className="text-[10px] text-slate-400 mt-1">Passed due date</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-400">Total Study Hours</span>
          <p className="mt-2 text-2xl font-black text-indigo-600 dark:text-indigo-400">
            {metrics.study_hours}h
          </p>
          <p className="text-[10px] text-slate-400 mt-1">All logged sessions</p>
        </div>

        <div className="col-span-2 sm:col-span-1 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-400">Completion Rate</span>
          <p className="mt-2 text-2xl font-black text-purple-600 dark:text-purple-400">
            {metrics.completion_percentage}%
          </p>
          <p className="text-[10px] text-slate-400 mt-1">Total efficiency</p>
        </div>
      </div>

      {/* 4 Interactive Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart A: Weekly Task Completion Bar Chart */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                Weekly Task Completion Chart
              </h3>
              <p className="text-xs text-slate-400">Monday through Sunday performance</p>
            </div>
            <BarChart3 className="h-5 w-5 text-indigo-600" />
          </div>
          <div className="mt-4 h-64">
            <Bar data={weeklyBarData} options={chartOptions} />
          </div>
        </div>

        {/* Chart B: Subject-wise Study Time Chart */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                Subject-Wise Study Time
              </h3>
              <p className="text-xs text-slate-400">Total hours dedicated per subject</p>
            </div>
            <Clock className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="mt-4 h-64">
            <Doughnut data={subjectChartData} options={doughnutOptions} />
          </div>
        </div>

        {/* Chart C: Task Status Distribution */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                Task Status Breakdown
              </h3>
              <p className="text-xs text-slate-400">Completed vs In Progress vs Pending</p>
            </div>
            <PieIcon className="h-5 w-5 text-amber-600" />
          </div>
          <div className="mt-4 h-64">
            <Doughnut data={taskStatusData} options={doughnutOptions} />
          </div>
        </div>

        {/* Chart D: Weekly Productivity Trend */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                Weekly Productivity Trend
              </h3>
              <p className="text-xs text-slate-400">Consistency curve over the past 7 days</p>
            </div>
            <Activity className="h-5 w-5 text-purple-600" />
          </div>
          <div className="mt-4 h-64">
            <Line data={trendData} options={chartOptions} />
          </div>
        </div>
      </div>
    </div>
  );
};
