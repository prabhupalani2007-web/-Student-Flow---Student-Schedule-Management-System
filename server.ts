import express, { Request, Response, NextFunction } from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getDb, queryAll, queryOne, execute } from './server/db.js';
import { seedDemoUserIfNeeded, seedUserData } from './server/seed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JWT_SECRET = process.env.JWT_SECRET || 'studentflow_jwt_secret_dev_2026';
const PORT = 3000;

interface AuthUser {
  id: number;
  username: string;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());

  // Initialize SQLite database
  await getDb();
  // Ensure demo user exists
  await seedDemoUserIfNeeded();

  // Public project zip download endpoint
  app.get(['/api/download-zip', '/download'], (_req: Request, res: Response) => {
    const zipPath = path.resolve(__dirname, 'studentflow.zip');
    res.download(zipPath, 'studentflow.zip', (err) => {
      if (err) {
        console.error('Download error:', err);
        res.status(500).send('Could not generate download zip');
      }
    });
  });

  // Auth Middleware
  const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
    let token: string | undefined;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as AuthUser;
      const user = queryOne<AuthUser>('SELECT id, username, email FROM users WHERE id = ?', [decoded.id]);
      if (!user) {
        return res.status(401).json({ error: 'User account not found.' });
      }
      req.user = user;
      next();
    } catch (err) {
      return res.status(401).json({ error: 'Session expired or invalid token. Please log in again.' });
    }
  };

  // -------------------------------------------------------------
  // AUTH ROUTES
  // -------------------------------------------------------------
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    try {
      const { username, email, password, full_name, college, course, semester } = req.body;

      if (!username || !email || !password || !full_name) {
        return res.status(400).json({ error: 'Username, email, password, and full name are required.' });
      }

      if (password.length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      }

      const existingUser = queryOne('SELECT id FROM users WHERE username = ? OR email = ?', [
        username.trim().toLowerCase(),
        email.trim().toLowerCase(),
      ]);

      if (existingUser) {
        return res.status(400).json({ error: 'Username or email is already registered.' });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const now = new Date().toISOString();

      const userRes = execute(
        'INSERT INTO users (username, email, password_hash, created_at) VALUES (?, ?, ?, ?)',
        [username.trim().toLowerCase(), email.trim().toLowerCase(), passwordHash, now]
      );
      const userId = userRes.lastInsertRowId;

      execute(
        `INSERT INTO student_profiles (user_id, full_name, college, course, semester, phone, bio, avatar_color)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          full_name.trim(),
          college?.trim() || 'Engineering College',
          course?.trim() || 'Computer Science & Engineering',
          semester?.trim() || '1st Semester',
          '',
          'Student ready to organize studies and conquer exams!',
          '#6366f1',
        ]
      );

      execute(
        `INSERT INTO user_settings (user_id, dark_mode, email_notifications, study_reminders, default_view)
         VALUES (?, 0, 1, 1, 'dashboard')`,
        [userId]
      );

      // Seed 3 starter subjects so student can immediately add timetable/tasks
      const defaultSubs = [
        { name: 'Data Structures', code: 'CS101', faculty: 'Dr. Alan Turing', color: '#4f46e5' },
        { name: 'Operating Systems', code: 'CS102', faculty: 'Prof. Dennis Ritchie', color: '#059669' },
        { name: 'Database Systems', code: 'CS103', faculty: 'Prof. Edgar Codd', color: '#0284c7' },
      ];
      for (const s of defaultSubs) {
        execute(
          'INSERT INTO subjects (user_id, name, code, faculty, color, created_at) VALUES (?, ?, ?, ?, ?, ?)',
          [userId, s.name, s.code, s.faculty, s.color, now.split('T')[0]]
        );
      }

      const token = jwt.sign({ id: userId, username, email }, JWT_SECRET, { expiresIn: '7d' });
      const profile = queryOne('SELECT * FROM student_profiles WHERE user_id = ?', [userId]);
      const settings = queryOne('SELECT * FROM user_settings WHERE user_id = ?', [userId]);

      res.status(201).json({
        message: 'Account created successfully!',
        token,
        user: { id: userId, username, email },
        profile,
        settings,
      });
    } catch (err: any) {
      console.error('Registration error:', err);
      res.status(500).json({ error: 'Server error during registration: ' + err.message });
    }
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const { username, password, remember } = req.body;

      if (!username || !password) {
        return res.status(400).json({ error: 'Please enter both username/email and password.' });
      }

      const cleanUser = username.trim().toLowerCase();
      const user = queryOne<{ id: number; username: string; email: string; password_hash: string }>(
        'SELECT * FROM users WHERE username = ? OR email = ?',
        [cleanUser, cleanUser]
      );

      if (!user) {
        return res.status(400).json({ error: 'Invalid username/email or password.' });
      }

      const match = await bcrypt.compare(password, user.password_hash);
      if (!match) {
        return res.status(400).json({ error: 'Invalid username/email or password.' });
      }

      const expiresIn = remember ? '30d' : '7d';
      const token = jwt.sign({ id: user.id, username: user.username, email: user.email }, JWT_SECRET, {
        expiresIn,
      });

      const profile = queryOne('SELECT * FROM student_profiles WHERE user_id = ?', [user.id]);
      const settings = queryOne('SELECT * FROM user_settings WHERE user_id = ?', [user.id]);

      res.json({
        message: 'Welcome back!',
        token,
        user: { id: user.id, username: user.username, email: user.email },
        profile,
        settings,
      });
    } catch (err: any) {
      console.error('Login error:', err);
      res.status(500).json({ error: 'Server error during login: ' + err.message });
    }
  });

  app.post('/api/auth/demo', async (_req: Request, res: Response) => {
    try {
      const demoId = await seedDemoUserIfNeeded();
      const user = queryOne<{ id: number; username: string; email: string }>(
        'SELECT id, username, email FROM users WHERE id = ?',
        [demoId]
      );
      if (!user) {
        return res.status(500).json({ error: 'Could not initialize demo user.' });
      }

      const token = jwt.sign({ id: user.id, username: user.username, email: user.email }, JWT_SECRET, {
        expiresIn: '7d',
      });
      const profile = queryOne('SELECT * FROM student_profiles WHERE user_id = ?', [user.id]);
      const settings = queryOne('SELECT * FROM user_settings WHERE user_id = ?', [user.id]);

      res.json({
        message: 'Logged in as Demo Student (Rahul Sharma)!',
        token,
        user,
        profile,
        settings,
      });
    } catch (err: any) {
      console.error('Demo login error:', err);
      res.status(500).json({ error: 'Server error during demo login.' });
    }
  });

  app.get('/api/auth/me', authMiddleware, (req: Request, res: Response) => {
    const userId = req.user!.id;
    const user = queryOne('SELECT id, username, email FROM users WHERE id = ?', [userId]);
    const profile = queryOne('SELECT * FROM student_profiles WHERE user_id = ?', [userId]);
    const settings = queryOne('SELECT * FROM user_settings WHERE user_id = ?', [userId]);
    res.json({ user, profile, settings });
  });

  app.put('/api/auth/profile', authMiddleware, (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const { full_name, college, course, semester, phone, bio, avatar_color } = req.body;

      if (!full_name) {
        return res.status(400).json({ error: 'Full name cannot be empty.' });
      }

      execute(
        `UPDATE student_profiles
         SET full_name = ?, college = ?, course = ?, semester = ?, phone = ?, bio = ?, avatar_color = ?
         WHERE user_id = ?`,
        [
          full_name.trim(),
          college || '',
          course || '',
          semester || '',
          phone || '',
          bio || '',
          avatar_color || '#4f46e5',
          userId,
        ]
      );

      const updated = queryOne('SELECT * FROM student_profiles WHERE user_id = ?', [userId]);
      res.json({ message: 'Profile updated successfully!', profile: updated });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to update profile: ' + err.message });
    }
  });

  app.put('/api/auth/settings', authMiddleware, (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const { dark_mode, email_notifications, study_reminders, default_view } = req.body;

      execute(
        `UPDATE user_settings
         SET dark_mode = ?, email_notifications = ?, study_reminders = ?, default_view = ?
         WHERE user_id = ?`,
        [
          dark_mode ? 1 : 0,
          email_notifications ? 1 : 0,
          study_reminders ? 1 : 0,
          default_view || 'dashboard',
          userId,
        ]
      );

      const updated = queryOne('SELECT * FROM user_settings WHERE user_id = ?', [userId]);
      res.json({ message: 'Settings saved!', settings: updated });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to save settings: ' + err.message });
    }
  });

  app.post('/api/auth/seed-sample-data', authMiddleware, (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      seedUserData(userId);
      res.json({ message: 'Sample data loaded successfully!' });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to load sample data: ' + err.message });
    }
  });

  // -------------------------------------------------------------
  // DASHBOARD DYNAMIC METRICS
  // -------------------------------------------------------------
  app.get('/api/dashboard', authMiddleware, (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];

      const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const currentDayName = daysOfWeek[today.getDay()];

      // 1. Today's Classes from Timetable
      const todayClasses = queryAll(
        `SELECT t.*, s.name as subject_name, s.code as subject_code, s.color as subject_color
         FROM timetable t
         LEFT JOIN subjects s ON t.subject_id = s.id
         WHERE t.user_id = ? AND t.day = ?
         ORDER BY t.start_time ASC`,
        [userId, currentDayName]
      );

      // 2. Tasks stats
      const pendingTasksCount = queryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND status != 'Completed'`,
        [userId]
      )?.count || 0;

      const completedTasksCount = queryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND status = 'Completed'`,
        [userId]
      )?.count || 0;

      const overdueTasksCount = queryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND status != 'Completed' AND due_date < ?`,
        [userId, todayStr]
      )?.count || 0;

      // 3. Upcoming Exams (within next 30 days)
      const upcomingExams = queryAll(
        `SELECT e.*, s.name as subject_name, s.code as subject_code, s.color as subject_color
         FROM exams e
         LEFT JOIN subjects s ON e.subject_id = s.id
         WHERE e.user_id = ? AND e.exam_date >= ?
         ORDER BY e.exam_date ASC, e.exam_time ASC
         LIMIT 5`,
        [userId, todayStr]
      ).map((exam) => {
        const examDate = new Date(exam.exam_date + 'T' + (exam.exam_time || '00:00'));
        const diffDays = Math.ceil((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        return {
          ...exam,
          days_remaining: diffDays >= 0 ? diffDays : 0,
          is_completed: diffDays < 0,
        };
      });

      // 4. Study Hours
      const todayStudyMinutes = queryOne<{ total: number }>(
        `SELECT SUM(duration_minutes) as total FROM study_sessions
         WHERE user_id = ? AND date = ? AND status = 'Completed'`,
        [userId, todayStr]
      )?.total || 0;
      const todayStudyHours = parseFloat((todayStudyMinutes / 60).toFixed(1));

      // Weekly study hours (last 7 days)
      const weekAgo = new Date(today);
      weekAgo.setDate(weekAgo.getDate() - 6);
      const weekAgoStr = weekAgo.toISOString().split('T')[0];

      const weeklyStudyMinutes = queryOne<{ total: number }>(
        `SELECT SUM(duration_minutes) as total FROM study_sessions
         WHERE user_id = ? AND date >= ? AND status = 'Completed'`,
        [userId, weekAgoStr]
      )?.total || 0;
      const weeklyStudyHours = parseFloat((weeklyStudyMinutes / 60).toFixed(1));

      // 5. Today's Schedule items
      const todaySchedules = queryAll(
        `SELECT * FROM schedules
         WHERE user_id = ? AND date = ?
         ORDER BY start_time ASC`,
        [userId, todayStr]
      );

      // 6. Today's Tasks
      const todayTasks = queryAll(
        `SELECT t.*, s.name as subject_name, s.code as subject_code, s.color as subject_color
         FROM tasks t
         LEFT JOIN subjects s ON t.subject_id = s.id
         WHERE t.user_id = ? AND t.due_date = ?
         ORDER BY CASE t.priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END ASC`,
        [userId, todayStr]
      );

      // 7. Upcoming Deadlines (Next 5 pending tasks)
      const upcomingDeadlines = queryAll(
        `SELECT t.*, s.name as subject_name, s.code as subject_code, s.color as subject_color
         FROM tasks t
         LEFT JOIN subjects s ON t.subject_id = s.id
         WHERE t.user_id = ? AND t.status != 'Completed'
         ORDER BY t.due_date ASC, CASE t.priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END ASC
         LIMIT 6`,
        [userId]
      ).map((task) => {
        const dueDate = new Date(task.due_date);
        const diffDays = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        return {
          ...task,
          days_remaining: diffDays,
          is_overdue: diffDays < 0,
        };
      });

      // 8. Daily Completion Percentage
      // Based on today's tasks + today's schedule items
      const totalDailyItems = todayTasks.length + todaySchedules.length;
      const completedDailyItems =
        todayTasks.filter((t) => t.status === 'Completed').length +
        todaySchedules.filter((s) => s.status === 'Completed').length;
      const dailyCompletionPercentage =
        totalDailyItems > 0 ? Math.round((completedDailyItems / totalDailyItems) * 100) : 0;

      // 9. Weekly task completion bar chart data (Mon-Sun of current week)
      // Find Monday of current week
      const currentDayIdx = today.getDay(); // 0 is Sunday
      const mondayOffset = currentDayIdx === 0 ? -6 : 1 - currentDayIdx;
      const mondayDate = new Date(today);
      mondayDate.setDate(today.getDate() + mondayOffset);

      const weekDayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const weeklyCompletedCounts = [0, 0, 0, 0, 0, 0, 0];

      for (let i = 0; i < 7; i++) {
        const d = new Date(mondayDate);
        d.setDate(mondayDate.getDate() + i);
        const dateStr = d.toISOString().split('T')[0];
        const count = queryOne<{ count: number }>(
          `SELECT COUNT(*) as count FROM tasks
           WHERE user_id = ? AND status = 'Completed' AND completed_at = ?`,
          [userId, dateStr]
        )?.count || 0;
        weeklyCompletedCounts[i] = count;
      }

      res.json({
        today_date_formatted: today.toLocaleDateString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }),
        current_day_name: currentDayName,
        summary: {
          today_classes_count: todayClasses.length,
          pending_tasks_count: pendingTasksCount,
          completed_tasks_count: completedTasksCount,
          overdue_tasks_count: overdueTasksCount,
          upcoming_exams_count: upcomingExams.length,
          today_study_hours: todayStudyHours,
          weekly_study_hours: weeklyStudyHours,
          daily_completion_percentage: dailyCompletionPercentage,
        },
        today_classes: todayClasses,
        today_schedules: todaySchedules,
        today_tasks: todayTasks,
        upcoming_deadlines: upcomingDeadlines,
        upcoming_exams: upcomingExams,
        weekly_chart: {
          labels: weekDayLabels,
          data: weeklyCompletedCounts,
        },
      });
    } catch (err: any) {
      console.error('Dashboard error:', err);
      res.status(500).json({ error: 'Failed to load dashboard metrics: ' + err.message });
    }
  });

  // -------------------------------------------------------------
  // SUBJECTS CRUD
  // -------------------------------------------------------------
  app.get('/api/subjects', authMiddleware, (req: Request, res: Response) => {
    const subjects = queryAll(
      `SELECT s.*,
              (SELECT COUNT(*) FROM tasks WHERE subject_id = s.id AND status != 'Completed') as pending_tasks_count,
              (SELECT COUNT(*) FROM timetable WHERE subject_id = s.id) as weekly_classes_count
       FROM subjects s
       WHERE s.user_id = ?
       ORDER BY s.name ASC`,
      [req.user!.id]
    );
    res.json(subjects);
  });

  app.post('/api/subjects', authMiddleware, (req: Request, res: Response) => {
    const { name, code, faculty, color } = req.body;
    if (!name || !code) {
      return res.status(400).json({ error: 'Subject name and code are required.' });
    }
    const todayStr = new Date().toISOString().split('T')[0];
    const result = execute(
      'INSERT INTO subjects (user_id, name, code, faculty, color, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user!.id, name.trim(), code.trim(), faculty?.trim() || '', color || '#4f46e5', todayStr]
    );
    const created = queryOne('SELECT * FROM subjects WHERE id = ?', [result.lastInsertRowId]);
    res.status(201).json(created);
  });

  app.put('/api/subjects/:id', authMiddleware, (req: Request, res: Response) => {
    const { name, code, faculty, color } = req.body;
    const subId = req.params.id;
    if (!name || !code) {
      return res.status(400).json({ error: 'Subject name and code are required.' });
    }
    execute(
      'UPDATE subjects SET name = ?, code = ?, faculty = ?, color = ? WHERE id = ? AND user_id = ?',
      [name.trim(), code.trim(), faculty?.trim() || '', color || '#4f46e5', subId, req.user!.id]
    );
    const updated = queryOne('SELECT * FROM subjects WHERE id = ?', [subId]);
    res.json(updated);
  });

  app.delete('/api/subjects/:id', authMiddleware, (req: Request, res: Response) => {
    execute('DELETE FROM subjects WHERE id = ? AND user_id = ?', [req.params.id, req.user!.id]);
    res.json({ message: 'Subject deleted successfully.' });
  });

  // -------------------------------------------------------------
  // WEEKLY TIMETABLE CRUD
  // -------------------------------------------------------------
  app.get('/api/timetable', authMiddleware, (req: Request, res: Response) => {
    const list = queryAll(
      `SELECT t.*, s.name as subject_name, s.code as subject_code, s.color as subject_color
       FROM timetable t
       LEFT JOIN subjects s ON t.subject_id = s.id
       WHERE t.user_id = ?
       ORDER BY CASE t.day
         WHEN 'Monday' THEN 1
         WHEN 'Tuesday' THEN 2
         WHEN 'Wednesday' THEN 3
         WHEN 'Thursday' THEN 4
         WHEN 'Friday' THEN 5
         WHEN 'Saturday' THEN 6
         WHEN 'Sunday' THEN 7
       END, t.start_time ASC`,
      [req.user!.id]
    );
    res.json(list);
  });

  app.post('/api/timetable', authMiddleware, (req: Request, res: Response) => {
    const { subject_id, day, start_time, end_time, room, faculty, notes } = req.body;
    if (!day || !start_time || !end_time) {
      return res.status(400).json({ error: 'Day, start time, and end time are required.' });
    }
    if (end_time <= start_time) {
      return res.status(400).json({ error: 'End time must be later than start time.' });
    }

    const result = execute(
      `INSERT INTO timetable (user_id, subject_id, day, start_time, end_time, room, faculty, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user!.id,
        subject_id || null,
        day,
        start_time,
        end_time,
        room?.trim() || '',
        faculty?.trim() || '',
        notes?.trim() || '',
      ]
    );
    const created = queryOne(
      `SELECT t.*, s.name as subject_name, s.code as subject_code, s.color as subject_color
       FROM timetable t LEFT JOIN subjects s ON t.subject_id = s.id WHERE t.id = ?`,
      [result.lastInsertRowId]
    );
    res.status(201).json(created);
  });

  app.put('/api/timetable/:id', authMiddleware, (req: Request, res: Response) => {
    const { subject_id, day, start_time, end_time, room, faculty, notes } = req.body;
    if (!day || !start_time || !end_time) {
      return res.status(400).json({ error: 'Day, start time, and end time are required.' });
    }
    if (end_time <= start_time) {
      return res.status(400).json({ error: 'End time must be later than start time.' });
    }

    execute(
      `UPDATE timetable
       SET subject_id = ?, day = ?, start_time = ?, end_time = ?, room = ?, faculty = ?, notes = ?
       WHERE id = ? AND user_id = ?`,
      [
        subject_id || null,
        day,
        start_time,
        end_time,
        room?.trim() || '',
        faculty?.trim() || '',
        notes?.trim() || '',
        req.params.id,
        req.user!.id,
      ]
    );
    const updated = queryOne(
      `SELECT t.*, s.name as subject_name, s.code as subject_code, s.color as subject_color
       FROM timetable t LEFT JOIN subjects s ON t.subject_id = s.id WHERE t.id = ?`,
      [req.params.id]
    );
    res.json(updated);
  });

  app.delete('/api/timetable/:id', authMiddleware, (req: Request, res: Response) => {
    execute('DELETE FROM timetable WHERE id = ? AND user_id = ?', [req.params.id, req.user!.id]);
    res.json({ message: 'Timetable class deleted.' });
  });

  // -------------------------------------------------------------
  // DAILY SCHEDULE CRUD
  // -------------------------------------------------------------
  app.get('/api/schedules', authMiddleware, (req: Request, res: Response) => {
    const { filter, date } = req.query;
    const userId = req.user!.id;
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    let sql = 'SELECT * FROM schedules WHERE user_id = ?';
    const params: any[] = [userId];

    if (date) {
      sql += ' AND date = ?';
      params.push(date);
    } else if (filter === 'today') {
      sql += ' AND date = ?';
      params.push(todayStr);
    } else if (filter === 'tomorrow') {
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);
      sql += ' AND date = ?';
      params.push(tomorrow.toISOString().split('T')[0]);
    } else if (filter === 'this_week') {
      const nextWeek = new Date(today);
      nextWeek.setDate(today.getDate() + 7);
      sql += ' AND date >= ? AND date <= ?';
      params.push(todayStr, nextWeek.toISOString().split('T')[0]);
    } else if (filter === 'completed') {
      sql += " AND status = 'Completed'";
    } else if (filter === 'pending') {
      sql += " AND status != 'Completed'";
    }

    sql += ' ORDER BY date ASC, start_time ASC';
    const list = queryAll(sql, params);
    res.json(list);
  });

  app.post('/api/schedules', authMiddleware, (req: Request, res: Response) => {
    const { title, description, date, start_time, end_time, category, priority, status } = req.body;
    if (!title || !date || !start_time || !end_time) {
      return res.status(400).json({ error: 'Title, date, start time, and end time are required.' });
    }
    if (end_time <= start_time) {
      return res.status(400).json({ error: 'End time cannot be earlier than or equal to start time.' });
    }

    const result = execute(
      `INSERT INTO schedules (user_id, title, description, date, start_time, end_time, category, priority, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user!.id,
        title.trim(),
        description?.trim() || '',
        date,
        start_time,
        end_time,
        category || 'Personal',
        priority || 'Medium',
        status || 'Pending',
      ]
    );
    const created = queryOne('SELECT * FROM schedules WHERE id = ?', [result.lastInsertRowId]);
    res.status(201).json(created);
  });

  app.put('/api/schedules/:id', authMiddleware, (req: Request, res: Response) => {
    const { title, description, date, start_time, end_time, category, priority, status } = req.body;
    if (!title || !date || !start_time || !end_time) {
      return res.status(400).json({ error: 'Title, date, start time, and end time are required.' });
    }
    if (end_time <= start_time) {
      return res.status(400).json({ error: 'End time cannot be earlier than or equal to start time.' });
    }

    execute(
      `UPDATE schedules
       SET title = ?, description = ?, date = ?, start_time = ?, end_time = ?, category = ?, priority = ?, status = ?
       WHERE id = ? AND user_id = ?`,
      [
        title.trim(),
        description?.trim() || '',
        date,
        start_time,
        end_time,
        category || 'Personal',
        priority || 'Medium',
        status || 'Pending',
        req.params.id,
        req.user!.id,
      ]
    );
    const updated = queryOne('SELECT * FROM schedules WHERE id = ?', [req.params.id]);
    res.json(updated);
  });

  app.patch('/api/schedules/:id/status', authMiddleware, (req: Request, res: Response) => {
    const { status } = req.body;
    if (!['Pending', 'In Progress', 'Completed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status value.' });
    }
    execute('UPDATE schedules SET status = ? WHERE id = ? AND user_id = ?', [
      status,
      req.params.id,
      req.user!.id,
    ]);
    const updated = queryOne('SELECT * FROM schedules WHERE id = ?', [req.params.id]);
    res.json(updated);
  });

  app.delete('/api/schedules/:id', authMiddleware, (req: Request, res: Response) => {
    execute('DELETE FROM schedules WHERE id = ? AND user_id = ?', [req.params.id, req.user!.id]);
    res.json({ message: 'Schedule item deleted successfully.' });
  });

  // -------------------------------------------------------------
  // TASKS CRUD
  // -------------------------------------------------------------
  app.get('/api/tasks', authMiddleware, (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { filter, search, sort, subject_id } = req.query;
    const today = new Date().toISOString().split('T')[0];

    let sql = `
      SELECT t.*, s.name as subject_name, s.code as subject_code, s.color as subject_color
      FROM tasks t
      LEFT JOIN subjects s ON t.subject_id = s.id
      WHERE t.user_id = ?
    `;
    const params: any[] = [userId];

    if (subject_id) {
      sql += ' AND t.subject_id = ?';
      params.push(subject_id);
    }

    if (search) {
      sql += ' AND (t.title LIKE ? OR t.description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    if (filter === 'today') {
      sql += ' AND t.due_date = ?';
      params.push(today);
    } else if (filter === 'upcoming') {
      sql += " AND t.due_date > ? AND t.status != 'Completed'";
      params.push(today);
    } else if (filter === 'completed') {
      sql += " AND t.status = 'Completed'";
    } else if (filter === 'pending') {
      sql += " AND t.status != 'Completed'";
    } else if (filter === 'overdue') {
      sql += " AND t.due_date < ? AND t.status != 'Completed'";
      params.push(today);
    } else if (filter === 'high') {
      sql += " AND t.priority = 'High'";
    }

    if (sort === 'priority') {
      sql += " ORDER BY CASE t.priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END ASC, t.due_date ASC";
    } else {
      // Default: sort by deadline
      sql += ' ORDER BY t.due_date ASC, CASE t.priority WHEN ' + "'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END ASC";
    }

    const tasks = queryAll(sql, params).map((t) => {
      const diffDays = Math.ceil((new Date(t.due_date).getTime() - new Date(today).getTime()) / (1000 * 60 * 60 * 24));
      return {
        ...t,
        days_remaining: diffDays,
        is_overdue: diffDays < 0 && t.status !== 'Completed',
      };
    });

    res.json(tasks);
  });

  app.post('/api/tasks', authMiddleware, (req: Request, res: Response) => {
    const { title, description, subject_id, task_type, due_date, priority, status } = req.body;
    if (!title || !due_date) {
      return res.status(400).json({ error: 'Task title and due date are required.' });
    }

    const now = new Date().toISOString().split('T')[0];
    const taskStatus = status || 'Pending';
    const completedAt = taskStatus === 'Completed' ? now : null;

    const result = execute(
      `INSERT INTO tasks (user_id, subject_id, title, description, task_type, due_date, priority, status, created_at, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user!.id,
        subject_id || null,
        title.trim(),
        description?.trim() || '',
        task_type || 'Assignment',
        due_date,
        priority || 'Medium',
        taskStatus,
        now,
        completedAt,
      ]
    );

    const created = queryOne(
      `SELECT t.*, s.name as subject_name, s.code as subject_code, s.color as subject_color
       FROM tasks t LEFT JOIN subjects s ON t.subject_id = s.id WHERE t.id = ?`,
      [result.lastInsertRowId]
    );
    res.status(201).json(created);
  });

  app.put('/api/tasks/:id', authMiddleware, (req: Request, res: Response) => {
    const { title, description, subject_id, task_type, due_date, priority, status } = req.body;
    if (!title || !due_date) {
      return res.status(400).json({ error: 'Task title and due date are required.' });
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const completedAt = status === 'Completed' ? todayStr : null;

    execute(
      `UPDATE tasks
       SET title = ?, description = ?, subject_id = ?, task_type = ?, due_date = ?, priority = ?, status = ?, completed_at = ?
       WHERE id = ? AND user_id = ?`,
      [
        title.trim(),
        description?.trim() || '',
        subject_id || null,
        task_type || 'Assignment',
        due_date,
        priority || 'Medium',
        status || 'Pending',
        completedAt,
        req.params.id,
        req.user!.id,
      ]
    );

    const updated = queryOne(
      `SELECT t.*, s.name as subject_name, s.code as subject_code, s.color as subject_color
       FROM tasks t LEFT JOIN subjects s ON t.subject_id = s.id WHERE t.id = ?`,
      [req.params.id]
    );
    res.json(updated);
  });

  app.patch('/api/tasks/:id/status', authMiddleware, (req: Request, res: Response) => {
    const { status } = req.body;
    if (!['Pending', 'In Progress', 'Completed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid task status.' });
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const completedAt = status === 'Completed' ? todayStr : null;

    execute(
      'UPDATE tasks SET status = ?, completed_at = ? WHERE id = ? AND user_id = ?',
      [status, completedAt, req.params.id, req.user!.id]
    );

    const updated = queryOne(
      `SELECT t.*, s.name as subject_name, s.code as subject_code, s.color as subject_color
       FROM tasks t LEFT JOIN subjects s ON t.subject_id = s.id WHERE t.id = ?`,
      [req.params.id]
    );
    res.json(updated);
  });

  app.delete('/api/tasks/:id', authMiddleware, (req: Request, res: Response) => {
    execute('DELETE FROM tasks WHERE id = ? AND user_id = ?', [req.params.id, req.user!.id]);
    res.json({ message: 'Task deleted successfully.' });
  });

  // -------------------------------------------------------------
  // EXAM PLANNER CRUD
  // -------------------------------------------------------------
  app.get('/api/exams', authMiddleware, (req: Request, res: Response) => {
    const today = new Date();
    const exams = queryAll(
      `SELECT e.*, s.name as subject_name, s.code as subject_code, s.color as subject_color
       FROM exams e
       LEFT JOIN subjects s ON e.subject_id = s.id
       WHERE e.user_id = ?
       ORDER BY e.exam_date ASC, e.exam_time ASC`,
      [req.user!.id]
    ).map((exam) => {
      const examDate = new Date(exam.exam_date + 'T' + (exam.exam_time || '00:00'));
      const diffDays = Math.ceil((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      return {
        ...exam,
        days_remaining: diffDays,
        is_completed: diffDays < 0,
      };
    });
    res.json(exams);
  });

  app.post('/api/exams', authMiddleware, (req: Request, res: Response) => {
    const { subject_id, exam_date, exam_time, venue, notes } = req.body;
    if (!exam_date || !exam_time) {
      return res.status(400).json({ error: 'Exam date and time are required.' });
    }

    const now = new Date().toISOString().split('T')[0];
    const result = execute(
      `INSERT INTO exams (user_id, subject_id, exam_date, exam_time, venue, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.user!.id, subject_id || null, exam_date, exam_time, venue?.trim() || '', notes?.trim() || '', now]
    );

    const created = queryOne(
      `SELECT e.*, s.name as subject_name, s.code as subject_code, s.color as subject_color
       FROM exams e LEFT JOIN subjects s ON e.subject_id = s.id WHERE e.id = ?`,
      [result.lastInsertRowId]
    );
    res.status(201).json(created);
  });

  app.put('/api/exams/:id', authMiddleware, (req: Request, res: Response) => {
    const { subject_id, exam_date, exam_time, venue, notes } = req.body;
    if (!exam_date || !exam_time) {
      return res.status(400).json({ error: 'Exam date and time are required.' });
    }

    execute(
      `UPDATE exams
       SET subject_id = ?, exam_date = ?, exam_time = ?, venue = ?, notes = ?
       WHERE id = ? AND user_id = ?`,
      [subject_id || null, exam_date, exam_time, venue?.trim() || '', notes?.trim() || '', req.params.id, req.user!.id]
    );

    const updated = queryOne(
      `SELECT e.*, s.name as subject_name, s.code as subject_code, s.color as subject_color
       FROM exams e LEFT JOIN subjects s ON e.subject_id = s.id WHERE e.id = ?`,
      [req.params.id]
    );
    res.json(updated);
  });

  app.delete('/api/exams/:id', authMiddleware, (req: Request, res: Response) => {
    execute('DELETE FROM exams WHERE id = ? AND user_id = ?', [req.params.id, req.user!.id]);
    res.json({ message: 'Exam deleted successfully.' });
  });

  // -------------------------------------------------------------
  // STUDY PLANNER CRUD
  // -------------------------------------------------------------
  app.get('/api/study-sessions', authMiddleware, (req: Request, res: Response) => {
    const sessions = queryAll(
      `SELECT ss.*, s.name as subject_name, s.code as subject_code, s.color as subject_color
       FROM study_sessions ss
       LEFT JOIN subjects s ON ss.subject_id = s.id
       WHERE ss.user_id = ?
       ORDER BY ss.date DESC, ss.start_time DESC`,
      [req.user!.id]
    );
    res.json(sessions);
  });

  app.get('/api/study-sessions/stats', authMiddleware, (req: Request, res: Response) => {
    const userId = req.user!.id;
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    // Today's study time
    const todayMins = queryOne<{ total: number }>(
      `SELECT SUM(duration_minutes) as total FROM study_sessions
       WHERE user_id = ? AND date = ? AND status = 'Completed'`,
      [userId, todayStr]
    )?.total || 0;

    // Weekly study time (last 7 days)
    const weekAgo = new Date(today);
    weekAgo.setDate(today.getDate() - 6);
    const weekAgoStr = weekAgo.toISOString().split('T')[0];

    const weeklyMins = queryOne<{ total: number }>(
      `SELECT SUM(duration_minutes) as total FROM study_sessions
       WHERE user_id = ? AND date >= ? AND status = 'Completed'`,
       [userId, weekAgoStr]
    )?.total || 0;

    // Monthly study time (current month)
    const monthStart = todayStr.substring(0, 7) + '-01';
    const monthlyMins = queryOne<{ total: number }>(
      `SELECT SUM(duration_minutes) as total FROM study_sessions
       WHERE user_id = ? AND date >= ? AND status = 'Completed'`,
      [userId, monthStart]
    )?.total || 0;

    res.json({
      today_hours: parseFloat((todayMins / 60).toFixed(1)),
      weekly_hours: parseFloat((weeklyMins / 60).toFixed(1)),
      monthly_hours: parseFloat((monthlyMins / 60).toFixed(1)),
    });
  });

  app.post('/api/study-sessions', authMiddleware, (req: Request, res: Response) => {
    const { subject_id, topic, date, start_time, end_time, duration_minutes, status, notes } = req.body;
    if (!topic || !date) {
      return res.status(400).json({ error: 'Topic and date are required.' });
    }

    let calculatedDuration = Number(duration_minutes);
    if (!calculatedDuration && start_time && end_time) {
      const [sh, sm] = start_time.split(':').map(Number);
      const [eh, em] = end_time.split(':').map(Number);
      calculatedDuration = (eh * 60 + em) - (sh * 60 + sm);
    }
    if (calculatedDuration <= 0) {
      calculatedDuration = 60; // default 1 hr
    }

    const result = execute(
      `INSERT INTO study_sessions (user_id, subject_id, topic, date, start_time, end_time, duration_minutes, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user!.id,
        subject_id || null,
        topic.trim(),
        date,
        start_time || '18:00',
        end_time || '19:00',
        calculatedDuration,
        status || 'Pending',
        notes?.trim() || '',
      ]
    );

    const created = queryOne(
      `SELECT ss.*, s.name as subject_name, s.code as subject_code, s.color as subject_color
       FROM study_sessions ss LEFT JOIN subjects s ON ss.subject_id = s.id WHERE ss.id = ?`,
      [result.lastInsertRowId]
    );
    res.status(201).json(created);
  });

  app.put('/api/study-sessions/:id', authMiddleware, (req: Request, res: Response) => {
    const { subject_id, topic, date, start_time, end_time, duration_minutes, status, notes } = req.body;
    if (!topic || !date) {
      return res.status(400).json({ error: 'Topic and date are required.' });
    }

    let calculatedDuration = Number(duration_minutes) || 60;

    execute(
      `UPDATE study_sessions
       SET subject_id = ?, topic = ?, date = ?, start_time = ?, end_time = ?, duration_minutes = ?, status = ?, notes = ?
       WHERE id = ? AND user_id = ?`,
      [
        subject_id || null,
        topic.trim(),
        date,
        start_time,
        end_time,
        calculatedDuration,
        status || 'Pending',
        notes?.trim() || '',
        req.params.id,
        req.user!.id,
      ]
    );

    const updated = queryOne(
      `SELECT ss.*, s.name as subject_name, s.code as subject_code, s.color as subject_color
       FROM study_sessions ss LEFT JOIN subjects s ON ss.subject_id = s.id WHERE ss.id = ?`,
      [req.params.id]
    );
    res.json(updated);
  });

  app.patch('/api/study-sessions/:id/status', authMiddleware, (req: Request, res: Response) => {
    const { status } = req.body;
    execute(
      'UPDATE study_sessions SET status = ? WHERE id = ? AND user_id = ?',
      [status, req.params.id, req.user!.id]
    );
    const updated = queryOne(
      `SELECT ss.*, s.name as subject_name, s.code as subject_code, s.color as subject_color
       FROM study_sessions ss LEFT JOIN subjects s ON ss.subject_id = s.id WHERE ss.id = ?`,
      [req.params.id]
    );
    res.json(updated);
  });

  app.delete('/api/study-sessions/:id', authMiddleware, (req: Request, res: Response) => {
    execute('DELETE FROM study_sessions WHERE id = ? AND user_id = ?', [req.params.id, req.user!.id]);
    res.json({ message: 'Study session deleted successfully.' });
  });

  // -------------------------------------------------------------
  // REMINDERS CRUD
  // -------------------------------------------------------------
  app.get('/api/reminders', authMiddleware, (req: Request, res: Response) => {
    const list = queryAll(
      `SELECT * FROM reminders WHERE user_id = ? ORDER BY is_read ASC, reminder_time DESC`,
      [req.user!.id]
    );
    const unreadCount = list.filter((r) => !r.is_read).length;
    res.json({ reminders: list, unread_count: unreadCount });
  });

  app.post('/api/reminders', authMiddleware, (req: Request, res: Response) => {
    const { title, message, reminder_time, category } = req.body;
    if (!title || !message) {
      return res.status(400).json({ error: 'Title and message are required.' });
    }
    const now = new Date().toISOString();
    const result = execute(
      `INSERT INTO reminders (user_id, title, message, reminder_time, category, is_read, created_at)
       VALUES (?, ?, ?, ?, ?, 0, ?)`,
      [req.user!.id, title.trim(), message.trim(), reminder_time || now, category || 'Custom', now]
    );
    const created = queryOne('SELECT * FROM reminders WHERE id = ?', [result.lastInsertRowId]);
    res.status(201).json(created);
  });

  app.patch('/api/reminders/:id/read', authMiddleware, (req: Request, res: Response) => {
    execute('UPDATE reminders SET is_read = 1 WHERE id = ? AND user_id = ?', [req.params.id, req.user!.id]);
    res.json({ success: true });
  });

  app.post('/api/reminders/mark-all-read', authMiddleware, (req: Request, res: Response) => {
    execute('UPDATE reminders SET is_read = 1 WHERE user_id = ?', [req.user!.id]);
    res.json({ success: true });
  });

  app.delete('/api/reminders/:id', authMiddleware, (req: Request, res: Response) => {
    execute('DELETE FROM reminders WHERE id = ? AND user_id = ?', [req.params.id, req.user!.id]);
    res.json({ success: true });
  });

  // -------------------------------------------------------------
  // ANALYTICS (REAL DATABASE COMPUTATIONS)
  // -------------------------------------------------------------
  app.get('/api/analytics', authMiddleware, (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];

      // 1. Task counts
      const completedTasks = queryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND status = 'Completed'`,
        [userId]
      )?.count || 0;

      const pendingTasks = queryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND status = 'Pending'`,
        [userId]
      )?.count || 0;

      const inProgressTasks = queryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND status = 'In Progress'`,
        [userId]
      )?.count || 0;

      const overdueTasks = queryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND status != 'Completed' AND due_date < ?`,
        [userId, todayStr]
      )?.count || 0;

      const totalTasks = completedTasks + pendingTasks + inProgressTasks;
      const completionPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

      // 2. Study hours
      const totalStudyMinutes = queryOne<{ total: number }>(
        `SELECT SUM(duration_minutes) as total FROM study_sessions WHERE user_id = ? AND status = 'Completed'`,
        [userId]
      )?.total || 0;
      const totalStudyHours = parseFloat((totalStudyMinutes / 60).toFixed(1));

      // 3. Subject-wise study time breakdown
      const subjectStudyBreakdown = queryAll(
        `SELECT s.name, s.color, SUM(ss.duration_minutes) as total_minutes
         FROM study_sessions ss
         JOIN subjects s ON ss.subject_id = s.id
         WHERE ss.user_id = ? AND ss.status = 'Completed'
         GROUP BY s.id
         ORDER BY total_minutes DESC`,
        [userId]
      ).map((item) => ({
        subject: item.name,
        color: item.color,
        hours: parseFloat(((item.total_minutes || 0) / 60).toFixed(1)),
      }));

      // 4. Weekly task completion bar chart data (Monday-Sunday)
      const currentDayIdx = today.getDay();
      const mondayOffset = currentDayIdx === 0 ? -6 : 1 - currentDayIdx;
      const mondayDate = new Date(today);
      mondayDate.setDate(today.getDate() + mondayOffset);

      const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      const weeklyCompleted = [0, 0, 0, 0, 0, 0, 0];
      const weeklyTarget = [3, 4, 3, 4, 3, 2, 2]; // daily recommended target

      for (let i = 0; i < 7; i++) {
        const d = new Date(mondayDate);
        d.setDate(mondayDate.getDate() + i);
        const dateStr = d.toISOString().split('T')[0];
        const count = queryOne<{ count: number }>(
          `SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND status = 'Completed' AND completed_at = ?`,
          [userId, dateStr]
        )?.count || 0;
        weeklyCompleted[i] = count;
      }

      // 5. Weekly Productivity Trend (Last 7 days efficiency score)
      const trendDays: string[] = [];
      const trendScores: number[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const dStr = d.toISOString().split('T')[0];
        const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short', month: 'numeric', day: 'numeric' });
        trendDays.push(dayLabel);

        // Daily completed tasks + completed study sessions count
        const taskDone = queryOne<{ count: number }>(
          `SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND status = 'Completed' AND completed_at = ?`,
          [userId, dStr]
        )?.count || 0;
        const studyDone = queryOne<{ count: number }>(
          `SELECT COUNT(*) as count FROM study_sessions WHERE user_id = ? AND status = 'Completed' AND date = ?`,
          [userId, dStr]
        )?.count || 0;
        trendScores.push(taskDone * 25 + studyDone * 20);
      }

      res.json({
        metrics: {
          tasks_completed: completedTasks,
          tasks_pending: pendingTasks,
          tasks_in_progress: inProgressTasks,
          tasks_overdue: overdueTasks,
          total_tasks: totalTasks,
          completion_percentage: completionPercentage,
          study_hours: totalStudyHours,
        },
        task_status_distribution: {
          completed: completedTasks,
          in_progress: inProgressTasks,
          pending: pendingTasks,
        },
        weekly_completion: {
          labels: daysOfWeek,
          data: weeklyCompleted,
          targets: weeklyTarget,
        },
        subject_study_time: subjectStudyBreakdown,
        productivity_trend: {
          labels: trendDays,
          scores: trendScores,
        },
      });
    } catch (err: any) {
      console.error('Analytics error:', err);
      res.status(500).json({ error: 'Failed to generate analytics: ' + err.message });
    }
  });

  // -------------------------------------------------------------
  // GLOBAL SEARCH (Across Tasks, Subjects, Exams, Schedules, Study)
  // -------------------------------------------------------------
  app.get('/api/search', authMiddleware, (req: Request, res: Response) => {
    const q = ((req.query.q as string) || '').trim();
    if (!q) {
      return res.json({ tasks: [], subjects: [], exams: [], schedules: [], study_sessions: [] });
    }

    const userId = req.user!.id;
    const term = `%${q}%`;

    const tasks = queryAll(
      `SELECT t.*, s.name as subject_name FROM tasks t
       LEFT JOIN subjects s ON t.subject_id = s.id
       WHERE t.user_id = ? AND (t.title LIKE ? OR t.description LIKE ?)`,
      [userId, term, term]
    );

    const subjects = queryAll(
      `SELECT * FROM subjects WHERE user_id = ? AND (name LIKE ? OR code LIKE ? OR faculty LIKE ?)`,
      [userId, term, term, term]
    );

    const exams = queryAll(
      `SELECT e.*, s.name as subject_name FROM exams e
       LEFT JOIN subjects s ON e.subject_id = s.id
       WHERE e.user_id = ? AND (s.name LIKE ? OR e.venue LIKE ? OR e.notes LIKE ?)`,
      [userId, term, term, term]
    );

    const schedules = queryAll(
      `SELECT * FROM schedules WHERE user_id = ? AND (title LIKE ? OR description LIKE ? OR category LIKE ?)`,
      [userId, term, term, term]
    );

    const study_sessions = queryAll(
      `SELECT ss.*, s.name as subject_name FROM study_sessions ss
       LEFT JOIN subjects s ON ss.subject_id = s.id
       WHERE ss.user_id = ? AND (ss.topic LIKE ? OR s.name LIKE ?)`,
      [userId, term, term]
    );

    res.json({ tasks, subjects, exams, schedules, study_sessions });
  });

  // -------------------------------------------------------------
  // CALENDAR AGGREGATE VIEW
  // -------------------------------------------------------------
  app.get('/api/calendar', authMiddleware, (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { month } = req.query; // YYYY-MM
    const currentPrefix = (month as string) || new Date().toISOString().substring(0, 7);

    // Schedule items for this month
    const schedules = queryAll(
      `SELECT * FROM schedules WHERE user_id = ? AND date LIKE ? ORDER BY start_time ASC`,
      [userId, `${currentPrefix}%`]
    );

    // Tasks with due dates in this month
    const tasks = queryAll(
      `SELECT t.*, s.name as subject_name, s.color as subject_color
       FROM tasks t LEFT JOIN subjects s ON t.subject_id = s.id
       WHERE t.user_id = ? AND t.due_date LIKE ? ORDER BY t.priority ASC`,
      [userId, `${currentPrefix}%`]
    );

    // Exams in this month
    const exams = queryAll(
      `SELECT e.*, s.name as subject_name, s.color as subject_color
       FROM exams e LEFT JOIN subjects s ON e.subject_id = s.id
       WHERE e.user_id = ? AND e.exam_date LIKE ? ORDER BY e.exam_time ASC`,
      [userId, `${currentPrefix}%`]
    );

    // Study sessions in this month
    const study_sessions = queryAll(
      `SELECT ss.*, s.name as subject_name, s.color as subject_color
       FROM study_sessions ss LEFT JOIN subjects s ON ss.subject_id = s.id
       WHERE ss.user_id = ? AND ss.date LIKE ? ORDER BY ss.start_time ASC`,
      [userId, `${currentPrefix}%`]
    );

    // Timetable items for reference
    const timetable = queryAll(
      `SELECT t.*, s.name as subject_name, s.color as subject_color
       FROM timetable t LEFT JOIN subjects s ON t.subject_id = s.id
       WHERE t.user_id = ?`,
      [userId]
    );

    res.json({
      month: currentPrefix,
      schedules,
      tasks,
      exams,
      study_sessions,
      timetable,
    });
  });

  // -------------------------------------------------------------
  // VITE DEV SERVER OR STATIC PRODUCTION BUILD
  // -------------------------------------------------------------
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    // Mount Vite dev server middleware
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StudentFlow server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server start error:', err);
  process.exit(1);
});
