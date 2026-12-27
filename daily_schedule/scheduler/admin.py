from django.contrib import admin
from .models import Subject, Timetable, Task, Schedule, Exam, StudySession, Reminder

@admin.register(Subject)
class SubjectAdmin(admin.ModelAdmin):
    list_display = ('name', 'code', 'faculty', 'user', 'created_at')
    search_fields = ('name', 'code', 'faculty', 'user__username')
    list_filter = ('created_at',)

@admin.register(Timetable)
class TimetableAdmin(admin.ModelAdmin):
    list_display = ('subject', 'day', 'start_time', 'end_time', 'room', 'faculty', 'user')
    list_filter = ('day', 'subject')
    search_fields = ('subject__name', 'room', 'faculty', 'user__username')

@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display = ('title', 'subject', 'task_type', 'due_date', 'priority', 'status', 'user')
    list_filter = ('status', 'priority', 'task_type', 'due_date')
    search_fields = ('title', 'description', 'user__username')

@admin.register(Schedule)
class ScheduleAdmin(admin.ModelAdmin):
    list_display = ('title', 'date', 'start_time', 'end_time', 'category', 'priority', 'status', 'user')
    list_filter = ('category', 'priority', 'status', 'date')
    search_fields = ('title', 'description', 'user__username')

@admin.register(Exam)
class ExamAdmin(admin.ModelAdmin):
    list_display = ('subject', 'exam_date', 'exam_time', 'venue', 'user')
    list_filter = ('exam_date', 'subject')
    search_fields = ('subject__name', 'venue', 'notes', 'user__username')

@admin.register(StudySession)
class StudySessionAdmin(admin.ModelAdmin):
    list_display = ('topic', 'subject', 'date', 'duration_minutes', 'status', 'user')
    list_filter = ('status', 'date', 'subject')
    search_fields = ('topic', 'notes', 'user__username')

@admin.register(Reminder)
class ReminderAdmin(admin.ModelAdmin):
    list_display = ('title', 'reminder_time', 'category', 'is_read', 'user')
    list_filter = ('category', 'is_read')
    search_fields = ('title', 'message', 'user__username')
