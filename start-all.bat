@echo off
echo.
echo  =========================================
echo   CodeGuardian - Starting All Services
echo  =========================================
echo.

if not exist "repo-service" (
    echo ERROR: Run this from inside the codeguardian folder!
    pause & exit /b 1
)

where node >nul 2>&1 || (echo Node.js not found - download from nodejs.org & pause & exit /b 1)

echo Checking dependencies...
if not exist "repo-service\node_modules"         cd repo-service         && npm install && cd ..
if not exist "ai-review-service\node_modules"    cd ai-review-service    && npm install && cd ..
if not exist "metrics-service\node_modules"      cd metrics-service      && npm install && cd ..
if not exist "notification-service\node_modules" cd notification-service && npm install && cd ..
if not exist "insight-service\node_modules"      cd insight-service      && npm install && cd ..
if not exist "frontend\node_modules"             cd frontend             && npm install && cd ..

echo.
echo Starting services in separate windows...
echo.

start "Repo Service :5001"         cmd /k "cd /d %~dp0repo-service && npm run dev"
timeout /t 1 /nobreak >nul
start "AI Review :5002"            cmd /k "cd /d %~dp0ai-review-service && npm run dev"
timeout /t 1 /nobreak >nul
start "Metrics :5003"              cmd /k "cd /d %~dp0metrics-service && npm run dev"
timeout /t 1 /nobreak >nul
start "Notifications :5004"        cmd /k "cd /d %~dp0notification-service && npm run dev"
timeout /t 1 /nobreak >nul
start "Insights :5005"             cmd /k "cd /d %~dp0insight-service && npm run dev"
timeout /t 4 /nobreak >nul
start "Frontend :3000"             cmd /k "cd /d %~dp0frontend && npm run dev"
timeout /t 3 /nobreak >nul

echo.
echo  All 6 windows opened!
echo  Opening browser at http://localhost:3000
echo.
start http://localhost:3000
pause
