# StudentFlow - Student Daily Schedule Management System
**College CSE Mini-Project for Individual Students**

> *"Plan your day. Manage your studies. Stay on track."*

---

## 📌 Project Overview
**StudentFlow** is a comprehensive, production-grade student productivity and schedule management web application designed specifically for college and university students (e.g., Computer Science & Engineering). It provides a unified dashboard to manage daily schedules, weekly class timetables, homework & lab assignments, upcoming midterm/final exams, topic-wise study sessions, and productivity analytics.

The application strictly isolates each student's data using secure authentication, password hashing, and user-specific database relationships.

---

## 🌟 Key Features

1. **User Authentication & Profiles**
   - Complete registration (Full Name, College, Course, Semester, Username, Password confirmation).
   - Secure login with remember-me and 1-Click CSE Demo Student Login (`Rahul Sharma`, 5th Sem CSE).
   - Strict data isolation: User A can never view or modify User B's records.

2. **Smart Student Dashboard**
   - Dynamic greetings ("Good Morning / Afternoon, [Student Name]!").
   - Dynamic current date formatted in local format.
   - 5 Real-Time Summary Cards: Today's Classes, Pending Tasks, Upcoming Exams, Study Hours, and Daily Completion %.
   - Today's Chronological Schedule & Classes list.
   - Today's Tasks checklist with immediate interactive completion & confetti celebration.
   - Upcoming Deadlines & Exam countdown cards ("8 days remaining", "14 days remaining").
   - Mini weekly task productivity bar chart.

3. **Daily Schedule (Full CRUD)**
   - Add, view, edit, and delete schedule items.
   - Fields: Title, Description, Date, Start Time, End Time, Category (Class, Study, Assignment, Exam, Personal, Other), Priority (Low, Medium, High), Status (Pending, In Progress, Completed).
   - Frontend and backend validation: prevents end time from preceding start time.
   - Quick filters: Today, Tomorrow, This Week, Completed, Pending, All.

4. **Weekly College Timetable**
   - Weekly lecture schedule from Monday to Sunday.
   - Direct subject, room number, faculty, and time slot association.
   - Classes automatically appear on the dashboard for the current day of the week.

5. **Task & Assignment Manager**
   - Track Assignments, Lab Records, Projects, Homework, Revision Tasks.
   - Due date countdown with automatic **OVERDUE** badge detection.
   - Filter by: Today, Upcoming, Overdue, High Priority, Completed, Pending.
   - Live debounced search and sorting by deadline or priority.

6. **Exam Planner**
   - Track midterm, final, and practical examination dates, timings, venues, and syllabus notes.
   - Automatic countdown ("X days remaining") and "Completed" badge for past exams.
   - Sorted in chronological order by nearest date.

7. **Study Planner & Pomodoro Timer**
   - Log topic-wise study blocks (Subject, Topic, Duration, Date).
   - Automated total study time aggregation (Today's, Weekly, and Monthly study hours).
   - Built-in 25-minute Pomodoro focus timer with audio-visual completion.

8. **In-App Reminders & Notification Center**
   - Categorized alerts for Tasks, Exams, Lectures, and Study sessions.
   - Live unread notification badge counter in top navbar.
   - Create custom reminders and mark as read / mark all read.

9. **Analytics & Chart.js Visualizations**
   - Real-time database computations (No fake statistics).
   - **Chart A**: Weekly task completion bar chart (Monday - Sunday) with target lines.
   - **Chart B**: Subject-wise study time doughnut chart.
   - **Chart C**: Task status breakdown (Completed vs In Progress vs Pending).
   - **Chart D**: 7-day productivity score trend curve.

10. **Interactive Academic Calendar**
    - Month calendar grid with color-coded event chips for classes, deadlines, exams, and study sessions.
    - Click any calendar date to instantly create a scheduled item for that day.
    - Click any event chip to view full details modal.

11. **Global Search**
    - Instant hotkey search (Ctrl+K / ⌘K) across all Tasks, Subjects, Exams, Schedules, and Study Sessions with quick navigation.

12. **Theme & Customization**
    - Light mode and high-contrast Dark mode toggle.
    - Customizable avatar color themes.
    - 1-Click "Reload Sample CSE Student Data" button.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | HTML5, CSS3, JavaScript, TypeScript, Tailwind CSS, Bootstrap 5 UI semantics, Lucide Icons, Canvas Confetti |
| **Backend** | Node.js Express REST API (development dev server) / Python Django Full-Stack (mini-project submission) |
| **Database** | SQLite (`db.sqlite3`) with foreign key constraints & cascading deletes |
| **Charts** | Chart.js & react-chartjs-2 |
| **Auth** | JWT / Django Session & Password Hashing (bcrypt / PBKDF2) |

---

## 🗄️ Database Design

```sql
-- Users
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
);

-- Student Profile
CREATE TABLE student_profiles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    college TEXT NOT NULL,
    course TEXT NOT NULL,
    semester TEXT NOT NULL,
    phone TEXT,
    bio TEXT,
    avatar_color TEXT DEFAULT '#4f46e5'
);

-- Subjects
CREATE TABLE subjects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    faculty TEXT,
    color TEXT DEFAULT '#4f46e5',
    created_at TEXT NOT NULL
);

-- Timetable
CREATE TABLE timetable (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
    day TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    room TEXT,
    faculty TEXT,
    notes TEXT
);

-- Tasks
CREATE TABLE tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT,
    task_type TEXT NOT NULL,
    due_date TEXT NOT NULL,
    priority TEXT NOT NULL,
    status TEXT NOT NULL,
    created_at TEXT NOT NULL,
    completed_at TEXT
);

-- Schedules
CREATE TABLE schedules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    date TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    category TEXT NOT NULL,
    priority TEXT NOT NULL,
    status TEXT NOT NULL
);

-- Exams
CREATE TABLE exams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
    exam_date TEXT NOT NULL,
    exam_time TEXT NOT NULL,
    venue TEXT,
    notes TEXT,
    created_at TEXT NOT NULL
);

-- Study Sessions
CREATE TABLE study_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
    topic TEXT NOT NULL,
    date TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    duration_minutes INTEGER NOT NULL,
    status TEXT NOT NULL,
    notes TEXT
);

-- Reminders
CREATE TABLE reminders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    reminder_time TEXT NOT NULL,
    category TEXT DEFAULT 'Custom',
    is_read INTEGER DEFAULT 0,
    created_at TEXT NOT NULL
);

-- Settings
CREATE TABLE user_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    dark_mode INTEGER DEFAULT 0,
    email_notifications INTEGER DEFAULT 1,
    study_reminders INTEGER DEFAULT 1,
    default_view TEXT DEFAULT 'dashboard'
);
```

---

## 🚀 How to Run the Application

### Method 1: Running the Live Dev Server (Current Web Platform)
```bash
# 1. Start the full-stack server on port 3000
npm run dev

# 2. Build for production
npm run build
```
Access the application at `http://localhost:3000`.

---

### Method 2: Running with Python & Django
```bash
# 1. Navigate to the Django project directory
cd daily_schedule

# 2. Run database migrations
python manage.py makemigrations
python manage.py migrate

# 3. (Optional) Populate sample CSE student data
python manage.py populate_sample_data

# 4. Create an admin superuser
python manage.py createsuperuser

# 5. Start the development server
python manage.py runserver 8000
```
Access the Django application at `http://localhost:8000`.
Access the Django Admin panel at `http://localhost:8000/admin`.

---

## 📁 Project Directory Structure
```
├── server.ts                       # Express backend server with REST API
├── db.sqlite3                      # Persistent SQLite database file
├── server/
│   ├── db.ts                       # SQLite schema initialization and query helpers
│   └── seed.ts                     # Pre-populated CSE student demo dataset
├── src/
│   ├── App.tsx                     # Main application routing and navigation state
│   ├── api.ts                      # Client API caller with JWT Bearer handling
│   ├── types.ts                    # TypeScript models and interfaces
│   ├── index.css                   # Global styles & Tailwind theme definitions
│   ├── main.tsx                    # React 19 application entry point
│   ├── context/
│   │   └── AuthContext.tsx         # User authentication, dark mode & session provider
│   ├── components/
│   │   ├── Navbar.tsx              # Responsive top navigation & notification center
│   │   ├── Sidebar.tsx             # Sidebar with responsive mobile drawer
│   │   └── GlobalSearchModal.tsx   # Modal search across all models
│   └── pages/
│       ├── Dashboard.tsx           # Main dashboard with real-time statistics
│       ├── SchedulePage.tsx        # Daily schedule CRUD with chronological view
│       ├── TimetablePage.tsx       # Weekly class timetable grid
│       ├── TasksPage.tsx           # Task & assignment manager with overdue flags
│       ├── ExamsPage.tsx           # Semester exam planner with countdown timer
│       ├── StudyPage.tsx           # Topic study planner & Pomodoro widget
│       ├── RemindersPage.tsx       # In-app reminders and notifications
│       ├── AnalyticsPage.tsx       # Chart.js statistics & productivity scores
│       ├── CalendarPage.tsx        # Aggregate monthly academic calendar
│       ├── SubjectsPage.tsx        # Semester subjects & course codes
│       ├── ProfilePage.tsx         # Student profile & college info editor
│       ├── SettingsPage.tsx        # Theme settings & demo data loader
│       ├── LoginPage.tsx           # Login with 1-click CSE demo access
│       └── RegisterPage.tsx        # Student account registration
├── daily_schedule/                 # Complete Django Mini-Project directory
│   ├── manage.py                   # Django CLI utility
│   ├── daily_schedule/             # Settings, URLs, and WSGI entry points
│   ├── accounts/                   # Student authentication and profiles app
│   └── scheduler/                  # Core scheduler models, views, and admin
└── README.md                       # Complete documentation
```

---

## 🔮 Future Enhancements
- 🤖 **AI-Based Schedule Generation**: Automatic creation of balanced study schedules based on exam proximity and difficulty.
- 📅 **Google Calendar Integration**: Two-way synchronization with Google Calendar.
- 📲 **Push Notifications**: Native web and mobile push notifications for due dates.
- 📱 **Mobile Application**: Native React Native or Flutter mobile build.
- ⏱️ **Advanced Attendance Tracker**: Percentage attendance tracking per subject with minimum threshold warnings.
- ☁️ **Cloud Database Synchronization**: Multi-device synchronization via Cloud SQL or PostgreSQL.
