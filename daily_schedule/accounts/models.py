from django.db import models
from django.contrib.auth.models import User

class StudentProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    college = models.CharField(max_length=200, default='College of Engineering')
    course = models.CharField(max_length=150, default='B.Tech Computer Science & Engineering')
    semester = models.CharField(max_length=50, default='5th Semester')
    phone = models.CharField(max_length=20, blank=True, null=True)
    bio = models.TextField(blank=True, null=True)
    avatar_color = models.CharField(max_length=20, default='#4f46e5')

    def __str__(self):
        return f"{self.user.username} ({self.college})"
