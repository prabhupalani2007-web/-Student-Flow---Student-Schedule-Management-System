from django.contrib import admin
from .models import StudentProfile

@admin.register(StudentProfile)
class StudentProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'college', 'course', 'semester', 'phone')
    search_fields = ('user__username', 'user__email', 'college', 'course')
    list_filter = ('semester', 'college')
