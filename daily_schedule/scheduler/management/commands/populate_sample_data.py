from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from accounts.models import StudentProfile
from scheduler.models import Subject, Timetable, Task, Schedule, Exam, StudySession, Reminder
from datetime import date, timedelta, time

class Command(BaseCommand):
    help = 'Populates the database with realistic sample CSE student data'

    def handle(self, *args, **options):
        # Create or fetch demo user
        user, created = User.objects.get_or_create(username='demo', defaults={
            'email': 'demo@studentflow.edu',
            'first_name': 'Rahul Sharma'
        })
        if created:
            user.set_password('student123')
            user.save()
            StudentProfile.objects.create(
                user=user,
                college='SJBIT Engineering College, Bangalore',
                course='B.Tech Computer Science & Engineering',
                semester='5th Semester',
                phone='+91 98765 43210',
                bio='Passionate CSE student focusing on systems and algorithms.'
            )
            self.stdout.write(self.style.SUCCESS("Created demo user 'demo' with password 'student123'."))

        # Clear old demo data
        Timetable.objects.filter(user=user).delete()
        Task.objects.filter(user=user).delete()
        Schedule.objects.filter(user=user).delete()
        Exam.objects.filter(user=user).delete()
        StudySession.objects.filter(user=user).delete()
        Reminder.objects.filter(user=user).delete()
        Subject.objects.filter(user=user).delete()

        today = date.today()

        # Subjects
        ds = Subject.objects.create(user=user, name='Data Structures & Algorithms', code='21CS32', faculty='Prof. V. Kumar', color='#4f46e5')
        dbms = Subject.objects.create(user=user, name='Database Management Systems', code='21CS33', faculty='Prof. S. Ramesh', color='#0284c7')
        os_sub = Subject.objects.create(user=user, name='Operating Systems', code='21CS34', faculty='Prof. Anita Rao', color='#059669')
        cn = Subject.objects.create(user=user, name='Computer Networks', code='21CS35', faculty='Prof. M. Joseph', color='#d97706')
        math = Subject.objects.create(user=user, name='Discrete Mathematics', code='21MAT31', faculty='Prof. P. Sharma', color='#9333ea')

        # Timetable
        Timetable.objects.create(user=user, subject=ds, day='Monday', start_time=time(9, 0), end_time=time(10, 0), room='LH-302', faculty='Prof. V. Kumar')
        Timetable.objects.create(user=user, subject=dbms, day='Monday', start_time=time(10, 15), end_time=time(11, 15), room='LH-302', faculty='Prof. S. Ramesh')
        Timetable.objects.create(user=user, subject=os_sub, day='Monday', start_time=time(11, 30), end_time=time(12, 30), room='LH-304', faculty='Prof. Anita Rao')
        Timetable.objects.create(user=user, subject=cn, day='Tuesday', start_time=time(9, 0), end_time=time(10, 0), room='LH-302', faculty='Prof. M. Joseph')
        Timetable.objects.create(user=user, subject=math, day='Tuesday', start_time=time(10, 15), end_time=time(11, 15), room='LH-205', faculty='Prof. P. Sharma')

        # Tasks
        Task.objects.create(user=user, subject=dbms, title='Complete DBMS SQL Query Assignment', description='JOIN and Subquery problems', task_type='Assignment', due_date=today + timedelta(days=2), priority='High', status='In Progress')
        Task.objects.create(user=user, subject=ds, title='Submit DS Lab Record #4', description='BST insertion & rotations documentation', task_type='Lab record', due_date=today, priority='High', status='Pending')
        Task.objects.create(user=user, subject=os_sub, title='OS Memory Management Problem Set', description='Page replacement exercises', task_type='Homework', due_date=today + timedelta(days=5), priority='Medium', status='Pending')

        # Schedules
        Schedule.objects.create(user=user, title='Morning Concept Revision', date=today, start_time=time(8, 30), end_time=time(9, 0), category='Study', priority='Medium', status='Completed')
        Schedule.objects.create(user=user, title='College Lectures Block', date=today, start_time=time(9, 0), end_time=time(12, 30), category='Class', priority='High', status='In Progress')
        Schedule.objects.create(user=user, title='DBMS Practical Lab', date=today, start_time=time(14, 0), end_time=time(16, 0), category='Assignment', priority='High', status='Pending')

        # Exams
        Exam.objects.create(user=user, subject=dbms, exam_date=today + timedelta(days=8), exam_time=time(10, 0), venue='Main Exam Hall B', notes='Units 1-3 Relational Calculus & Normalization')
        Exam.objects.create(user=user, subject=ds, exam_date=today + timedelta(days=14), exam_time=time(9, 30), venue='Lab 2 Computing Center', notes='Hands-on Trees & Graphs coding')

        # Study Sessions
        StudySession.objects.create(user=user, subject=ds, topic='Binary Search Trees & AVL Rotations', date=today - timedelta(days=1), start_time=time(16, 0), end_time=time(17, 30), duration_minutes=90, status='Completed')
        StudySession.objects.create(user=user, subject=os_sub, topic='Deadlocks & Banker Algorithm', date=today, start_time=time(18, 0), end_time=time(19, 30), duration_minutes=90, status='In Progress')

        # Reminders
        Reminder.objects.create(user=user, title='DS Lab Record Due Tomorrow', message='Print outputs and get signed by professor.', reminder_time=today + timedelta(days=1), category='Task')

        self.stdout.write(self.style.SUCCESS('Successfully populated sample student data for Rahul Sharma (demo)!'))
