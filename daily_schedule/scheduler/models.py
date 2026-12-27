from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone

class Subject(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='subjects')
    name = models.CharField(max_length=150)
    code = models.CharField(max_length=30)
    faculty = models.CharField(max_length=150, blank=True)
    color = models.CharField(max_length=20, default='#4f46e5')
    created_at = models.DateField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.code})"

class Timetable(models.Model):
    DAYS = [
        ('Monday', 'Monday'),
        ('Tuesday', 'Tuesday'),
        ('Wednesday', 'Wednesday'),
        ('Thursday', 'Thursday'),
        ('Friday', 'Friday'),
        ('Saturday', 'Saturday'),
        ('Sunday', 'Sunday'),
    ]
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='timetables')
    subject = models.ForeignKey(Subject, on_delete=models.SET_NULL, null=True, blank=True)
    day = models.CharField(max_length=15, choices=DAYS)
    start_time = models.TimeField()
    end_time = models.TimeField()
    room = models.CharField(max_length=50, blank=True)
    faculty = models.CharField(max_length=150, blank=True)
    notes = models.TextField(blank=True)

    def __str__(self):
        return f"{self.day}: {self.subject} ({self.start_time} - {self.end_time})"

class Task(models.Model):
    TASK_TYPES = [
        ('Assignment', 'Assignment'),
        ('Lab record', 'Lab record'),
        ('Project', 'Project'),
        ('Homework', 'Homework'),
        ('Revision task', 'Revision task'),
        ('Other task', 'Other task'),
    ]
    PRIORITIES = [
        ('Low', 'Low'),
        ('Medium', 'Medium'),
        ('High', 'High'),
    ]
    STATUSES = [
        ('Pending', 'Pending'),
        ('In Progress', 'In Progress'),
        ('Completed', 'Completed'),
    ]
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='tasks')
    subject = models.ForeignKey(Subject, on_delete=models.SET_NULL, null=True, blank=True)
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    task_type = models.CharField(max_length=50, choices=TASK_TYPES, default='Assignment')
    due_date = models.DateField()
    priority = models.CharField(max_length=10, choices=PRIORITIES, default='Medium')
    status = models.CharField(max_length=20, choices=STATUSES, default='Pending')
    created_at = models.DateField(auto_now_add=True)
    completed_at = models.DateField(null=True, blank=True)

    def is_overdue(self):
        return self.status != 'Completed' and self.due_date < timezone.now().date()

    def __str__(self):
        return self.title

class Schedule(models.Model):
    CATEGORIES = [
        ('Class', 'Class'),
        ('Study', 'Study'),
        ('Assignment', 'Assignment'),
        ('Exam', 'Exam'),
        ('Personal', 'Personal'),
        ('Other', 'Other'),
    ]
    PRIORITIES = [('Low', 'Low'), ('Medium', 'Medium'), ('High', 'High')]
    STATUSES = [('Pending', 'Pending'), ('In Progress', 'In Progress'), ('Completed', 'Completed')]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='schedules')
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    category = models.CharField(max_length=20, choices=CATEGORIES, default='Class')
    priority = models.CharField(max_length=10, choices=PRIORITIES, default='Medium')
    status = models.CharField(max_length=20, choices=STATUSES, default='Pending')

    def __str__(self):
        return f"{self.date} {self.start_time}: {self.title}"

class Exam(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='exams')
    subject = models.ForeignKey(Subject, on_delete=models.SET_NULL, null=True, blank=True)
    exam_date = models.DateField()
    exam_time = models.TimeField()
    venue = models.CharField(max_length=150, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateField(auto_now_add=True)

    def days_remaining(self):
        delta = (self.exam_date - timezone.now().date()).days
        return delta if delta >= 0 else 0

    def is_completed(self):
        return (self.exam_date - timezone.now().date()).days < 0

    def __str__(self):
        return f"{self.subject} Exam on {self.exam_date}"

class StudySession(models.Model):
    STATUSES = [('Pending', 'Pending'), ('In Progress', 'In Progress'), ('Completed', 'Completed')]
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='study_sessions')
    subject = models.ForeignKey(Subject, on_delete=models.SET_NULL, null=True, blank=True)
    topic = models.CharField(max_length=200)
    date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    duration_minutes = models.PositiveIntegerField(default=60)
    status = models.CharField(max_length=20, choices=STATUSES, default='Pending')
    notes = models.TextField(blank=True)

    def __str__(self):
        return f"{self.topic} ({self.duration_minutes} min)"

class Reminder(models.Model):
    CATEGORIES = [('Task', 'Task'), ('Exam', 'Exam'), ('Class', 'Class'), ('Study', 'Study'), ('Custom', 'Custom')]
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reminders')
    title = models.CharField(max_length=200)
    message = models.TextField()
    reminder_time = models.DateTimeField()
    category = models.CharField(max_length=20, choices=CATEGORIES, default='Custom')
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title
