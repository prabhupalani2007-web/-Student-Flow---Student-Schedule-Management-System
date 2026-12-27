from django.shortcuts import render, redirect
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from .models import StudentProfile
from .forms import StudentRegistrationForm

def register_view(request):
    if request.user.is_authenticated:
        return redirect('dashboard')

    if request.method == 'POST':
        form = StudentRegistrationForm(request.POST)
        if form.is_valid():
            username = form.cleaned_data['username']
            email = form.cleaned_data['email']
            password = form.cleaned_data['password']
            full_name = form.cleaned_data['full_name']

            user = User.objects.create_user(username=username, email=email, password=password)
            user.first_name = full_name
            user.save()

            StudentProfile.objects.create(
                user=user,
                college=form.cleaned_data['college'],
                course=form.cleaned_data['course'],
                semester=form.cleaned_data['semester'],
            )

            login(request, user)
            messages.success(request, f'Welcome to StudentFlow, {full_name}!')
            return redirect('dashboard')
    else:
        form = StudentRegistrationForm()

    return render(request, 'register.html', {'form': form})

def logout_view(request):
    logout(request)
    messages.info(request, 'You have been logged out.')
    return redirect('login')
