import bcrypt from 'bcryptjs';
import { execute, queryOne, queryAll } from './db.js';

export async function seedDemoUserIfNeeded() {
  const existing = queryOne('SELECT id FROM users WHERE username = ?', ['demo']);
  if (existing) return existing.id;

  const passwordHash = await bcrypt.hash('student123', 10);
  const now = new Date().toISOString();

  const userRes = execute(
    'INSERT INTO users (username, email, password_hash, created_at) VALUES (?, ?, ?, ?)',
    ['demo', 'demo@studentflow.edu', passwordHash, now]
  );
  const userId = userRes.lastInsertRowId;

  // Student Profile
  execute(
    `INSERT INTO student_profiles (user_id, full_name, college, course, semester, phone, bio, avatar_color)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      'Rahul Sharma',
      'SJBIT Engineering College',
      'B.Tech Computer Science & Engineering',
      '5th Semester',
      '+91 98765 43210',
      'Passionate CSE student focusing on algorithms, backend systems, and full-stack development.',
      '#4f46e5',
    ]
  );

  // Settings
  execute(
    `INSERT INTO user_settings (user_id, dark_mode, email_notifications, study_reminders, default_view)
     VALUES (?, 0, 1, 1, 'dashboard')`,
    [userId]
  );

  // Seed sample data for user
  seedUserData(userId);

  return userId;
}

export function seedUserData(userId: number) {
  // Clear any existing data for clean re-seed
  execute('DELETE FROM timetable WHERE user_id = ?', [userId]);
  execute('DELETE FROM tasks WHERE user_id = ?', [userId]);
  execute('DELETE FROM schedules WHERE user_id = ?', [userId]);
  execute('DELETE FROM exams WHERE user_id = ?', [userId]);
  execute('DELETE FROM study_sessions WHERE user_id = ?', [userId]);
  execute('DELETE FROM reminders WHERE user_id = ?', [userId]);
  execute('DELETE FROM subjects WHERE user_id = ?', [userId]);

  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];

  const addDays = (days: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  };

  // Subjects
  const dsSub = execute(
    `INSERT INTO subjects (user_id, name, code, faculty, color, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, 'Data Structures & Algorithms', '21CS32', 'Prof. V. Kumar', '#4f46e5', todayStr]
  );
  const dbmsSub = execute(
    `INSERT INTO subjects (user_id, name, code, faculty, color, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, 'Database Management Systems', '21CS33', 'Prof. S. Ramesh', '#0284c7', todayStr]
  );
  const osSub = execute(
    `INSERT INTO subjects (user_id, name, code, faculty, color, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, 'Operating Systems', '21CS34', 'Prof. Anita Rao', '#059669', todayStr]
  );
  const cnSub = execute(
    `INSERT INTO subjects (user_id, name, code, faculty, color, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, 'Computer Networks', '21CS35', 'Prof. M. Joseph', '#d97706', todayStr]
  );
  const mathSub = execute(
    `INSERT INTO subjects (user_id, name, code, faculty, color, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, 'Discrete Mathematics', '21MAT31', 'Prof. P. Sharma', '#9333ea', todayStr]
  );

  const dsId = dsSub.lastInsertRowId;
  const dbmsId = dbmsSub.lastInsertRowId;
  const osId = osSub.lastInsertRowId;
  const cnId = cnSub.lastInsertRowId;
  const mathId = mathSub.lastInsertRowId;

  // Timetable
  const timetableEntries = [
    // Monday
    { subId: dsId, day: 'Monday', start: '09:00', end: '10:00', room: 'LH-302', faculty: 'Prof. V. Kumar' },
    { subId: dbmsId, day: 'Monday', start: '10:15', end: '11:15', room: 'LH-302', faculty: 'Prof. S. Ramesh' },
    { subId: osId, day: 'Monday', start: '11:30', end: '12:30', room: 'LH-304', faculty: 'Prof. Anita Rao' },
    { subId: dbmsId, day: 'Monday', start: '14:00', end: '16:00', room: 'Database Lab 2', faculty: 'Prof. S. Ramesh' },

    // Tuesday
    { subId: cnId, day: 'Tuesday', start: '09:00', end: '10:00', room: 'LH-302', faculty: 'Prof. M. Joseph' },
    { subId: mathId, day: 'Tuesday', start: '10:15', end: '11:15', room: 'LH-205', faculty: 'Prof. P. Sharma' },
    { subId: dsId, day: 'Tuesday', start: '11:30', end: '12:30', room: 'LH-302', faculty: 'Prof. V. Kumar' },
    { subId: dsId, day: 'Tuesday', start: '14:00', end: '16:00', room: 'Algorithms Lab 1', faculty: 'Prof. V. Kumar' },

    // Wednesday
    { subId: dbmsId, day: 'Wednesday', start: '09:00', end: '10:00', room: 'LH-302', faculty: 'Prof. S. Ramesh' },
    { subId: osId, day: 'Wednesday', start: '10:15', end: '11:15', room: 'LH-304', faculty: 'Prof. Anita Rao' },
    { subId: cnId, day: 'Wednesday', start: '11:30', end: '12:30', room: 'LH-302', faculty: 'Prof. M. Joseph' },

    // Thursday
    { subId: mathId, day: 'Thursday', start: '09:00', end: '10:00', room: 'LH-205', faculty: 'Prof. P. Sharma' },
    { subId: dsId, day: 'Thursday', start: '10:15', end: '11:15', room: 'LH-302', faculty: 'Prof. V. Kumar' },
    { subId: cnId, day: 'Thursday', start: '14:00', end: '16:00', room: 'Networks Lab 3', faculty: 'Prof. M. Joseph' },

    // Friday
    { subId: dbmsId, day: 'Friday', start: '09:00', end: '10:00', room: 'LH-302', faculty: 'Prof. S. Ramesh' },
    { subId: osId, day: 'Friday', start: '10:15', end: '11:15', room: 'LH-304', faculty: 'Prof. Anita Rao' },
    { subId: mathId, day: 'Friday', start: '11:30', end: '12:30', room: 'LH-205', faculty: 'Prof. P. Sharma' },
  ];

  for (const entry of timetableEntries) {
    execute(
      `INSERT INTO timetable (user_id, subject_id, day, start_time, end_time, room, faculty, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, '')`,
      [userId, entry.subId, entry.day, entry.start, entry.end, entry.room, entry.faculty]
    );
  }

  // Tasks
  const tasks = [
    {
      subId: dbmsId,
      title: 'Complete DBMS SQL Query Assignment',
      desc: 'Write and test complex JOIN and nested subquery exercises from Chapter 4.',
      type: 'Assignment',
      due: addDays(2),
      priority: 'High',
      status: 'In Progress',
    },
    {
      subId: dsId,
      title: 'Submit Data Structures Lab Record #4',
      desc: 'Complete BST insertion and AVL tree balance rotation documentation with code outputs.',
      type: 'Lab record',
      due: todayStr,
      priority: 'High',
      status: 'Pending',
    },
    {
      subId: osId,
      title: 'OS Memory Management Problem Set',
      desc: 'Calculate page fault rates for FIFO, LRU, and Optimal page replacement algorithms.',
      type: 'Homework',
      due: addDays(5),
      priority: 'Medium',
      status: 'Pending',
    },
    {
      subId: cnId,
      title: 'Wireshark Packet Tracing Project Report',
      desc: 'Analyze TCP three-way handshake and DNS query round-trip captures.',
      type: 'Project',
      due: addDays(10),
      priority: 'Medium',
      status: 'Pending',
    },
    {
      subId: mathId,
      title: 'Graph Theory & Trees Revision Practice',
      desc: 'Solve planar graph verification theorems and Eulerian circuit questions.',
      type: 'Revision task',
      due: addDays(-1),
      priority: 'Medium',
      status: 'Completed',
    },
  ];

  for (const t of tasks) {
    execute(
      `INSERT INTO tasks (user_id, subject_id, title, description, task_type, due_date, priority, status, created_at, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        t.subId,
        t.title,
        t.desc,
        t.type,
        t.due,
        t.priority,
        t.status,
        todayStr,
        t.status === 'Completed' ? todayStr : null,
      ]
    );
  }

  // Schedules (Today & Tomorrow)
  const schedules = [
    {
      title: 'Morning Quick Formula & Concept Revision',
      desc: 'Quick 30 min flashcard review of B-trees and indexing.',
      date: todayStr,
      start: '08:30',
      end: '09:00',
      cat: 'Study',
      pri: 'Medium',
      status: 'Completed',
    },
    {
      title: 'College Lectures (Morning Block)',
      desc: 'Attend CS32 and CS33 theory classes in Lecture Hall 302.',
      date: todayStr,
      start: '09:00',
      end: '12:30',
      cat: 'Class',
      pri: 'High',
      status: 'In Progress',
    },
    {
      title: 'DBMS Lab Practical Execution',
      desc: 'Implement index tuning exercises in MySQL workbench.',
      date: todayStr,
      start: '14:00',
      end: '16:00',
      cat: 'Assignment',
      pri: 'High',
      status: 'Pending',
    },
    {
      title: 'OS Deadlock & Semaphore Self-Study',
      desc: 'Read Unit 3 notes and understand Peterson algorithm solution.',
      date: todayStr,
      start: '18:00',
      end: '19:30',
      cat: 'Study',
      pri: 'Medium',
      status: 'Pending',
    },
    {
      title: 'Gym & Evening Refreshment',
      desc: 'Evening workout and personal break.',
      date: todayStr,
      start: '20:00',
      end: '21:00',
      cat: 'Personal',
      pri: 'Low',
      status: 'Pending',
    },
    {
      title: 'Algorithms Revision for Lab Exam',
      desc: 'Review quicksort and mergesort recurrence relations.',
      date: addDays(1),
      start: '09:00',
      end: '11:00',
      cat: 'Study',
      pri: 'High',
      status: 'Pending',
    },
  ];

  for (const s of schedules) {
    execute(
      `INSERT INTO schedules (user_id, title, description, date, start_time, end_time, category, priority, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, s.title, s.desc, s.date, s.start, s.end, s.cat, s.pri, s.status]
    );
  }

  // Exams
  const exams = [
    {
      subId: dbmsId,
      date: addDays(8),
      time: '10:00',
      venue: 'Main Exam Hall B (Room 401)',
      notes: 'Units 1-3: Relational Calculus, Normalization (1NF to BCNF), and ER diagrams.',
    },
    {
      subId: dsId,
      date: addDays(14),
      time: '09:30',
      venue: 'Computing Center Lab 2',
      notes: 'Hands-on coding exam: Linked Lists, Binary Search Trees, Graph BFS/DFS.',
    },
    {
      subId: osId,
      date: addDays(21),
      time: '14:00',
      venue: 'Main Exam Hall A (Room 402)',
      notes: 'Process scheduling algorithms, synchronization primitives, memory paging.',
    },
  ];

  for (const e of exams) {
    execute(
      `INSERT INTO exams (user_id, subject_id, exam_date, exam_time, venue, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [userId, e.subId, e.date, e.time, e.venue, e.notes, todayStr]
    );
  }

  // Study Sessions
  const studySessions = [
    {
      subId: dsId,
      topic: 'Binary Search Trees & AVL Balance Rotations',
      date: addDays(-2),
      start: '16:00',
      end: '17:30',
      duration: 90,
      status: 'Completed',
    },
    {
      subId: dbmsId,
      topic: 'Normalization 1NF through BCNF with Functional Dependencies',
      date: addDays(-1),
      start: '17:00',
      end: '19:00',
      duration: 120,
      status: 'Completed',
    },
    {
      subId: osId,
      topic: 'Process Synchronization & Banker Algorithm',
      date: todayStr,
      start: '07:30',
      end: '08:30',
      duration: 60,
      status: 'Completed',
    },
    {
      subId: cnId,
      topic: 'IPv4 Classless Subnetting & CIDR Calculations',
      date: todayStr,
      start: '18:00',
      end: '19:30',
      duration: 90,
      status: 'In Progress',
    },
    {
      subId: mathId,
      topic: 'Generating Functions & Recurrence Relations',
      date: addDays(1),
      start: '15:00',
      end: '16:30',
      duration: 90,
      status: 'Pending',
    },
  ];

  for (const ss of studySessions) {
    execute(
      `INSERT INTO study_sessions (user_id, subject_id, topic, date, start_time, end_time, duration_minutes, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, '')`,
      [userId, ss.subId, ss.topic, ss.date, ss.start, ss.end, ss.duration, ss.status]
    );
  }

  // Reminders
  const reminders = [
    {
      title: 'DS Lab Record Submission Tomorrow',
      msg: 'Ensure graph experiment outputs are printed and signed before 10 AM.',
      time: addDays(1) + ' 08:30',
      cat: 'Task',
    },
    {
      title: 'DBMS Midterm Exam in 8 Days',
      msg: 'Revise normalization proofs and relational algebra operators.',
      time: addDays(2) + ' 09:00',
      cat: 'Exam',
    },
    {
      title: 'Submit Wireshark Tracing Project',
      msg: 'Include Wireshark PCAP export alongside the PDF report.',
      time: addDays(5) + ' 17:00',
      cat: 'Task',
    },
    {
      title: 'Review Operating Systems Lecture Notes',
      msg: 'Re-read deadlock prevention vs avoidance chapters.',
      time: todayStr + ' 20:00',
      cat: 'Study',
    },
  ];

  for (const r of reminders) {
    execute(
      `INSERT INTO reminders (user_id, title, message, reminder_time, category, is_read, created_at)
       VALUES (?, ?, ?, ?, ?, 0, ?)`,
      [userId, r.title, r.msg, r.time, r.cat, todayStr]
    );
  }
}
