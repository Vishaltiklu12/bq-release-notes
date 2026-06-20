@echo off
echo ===================================================
echo  BigQuery Release Notes Explorer Git Push Automator
echo ===================================================
echo.

:: Check if git is installed
where git >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Git is not installed or not in your PATH. Please install Git first.
    goto pauseEnd
)

:: Initialize git repository if not already initialized
if not exist .git (
    echo [1/4] Initializing Git repository...
    git init
    git branch -M main
) else (
    echo [*] Git repository already initialized.
)

:: Stage all files
echo [2/4] Staging project files...
git add .

:: Commit files
echo [3/4] Committing files...
git commit -m "Initial commit of BigQuery Release Notes Explorer"

echo.
echo [4/4] GitHub Repository Setup
echo ---------------------------------------------------
echo Option A: Using GitHub CLI (gh)
echo If you have the GitHub CLI installed and authenticated, we can create the repo automatically.
echo.
choice /C YN /M "Would you like to try creating and pushing the repository automatically using GitHub CLI (gh)?"
if errorlevel 2 goto optionB
if errorlevel 1 goto createRepo

:createRepo
echo.
echo Creating repository "BigQuery-event-talks-app" on GitHub...
gh repo create BigQuery-event-talks-app --public --source=. --remote=origin --push
if %errorlevel% neq 0 (
    echo.
    echo [WARNING] Failed to create repository via gh CLI. Proceeding to manual setup instructions...
    goto optionB
)
echo.
echo [SUCCESS] Repository created and pushed successfully!
goto end

:optionB
echo.
echo Option B: Manual GitHub Push
echo Please follow these steps:
echo 1. Go to https://github.com/new and create a new public repository named:
echo    BigQuery-event-talks-app
echo 2. Run the following commands in this terminal to set your remote and push:
echo.
echo    git remote add origin https://github.com/Vishaltiklu12/BigQuery-event-talks-app.git
echo    git push -u origin main
echo.
goto pauseEnd

:end
echo.
echo [COMPLETE] All git actions completed successfully!
:pauseEnd
pause
