@echo off
setlocal EnableExtensions
rem Windows deploy: build the site + image, ship it to the node over SSH, start it.
rem Mirrors deploy.sh. Uses OpenSSH (ssh/scp, bundled with Windows 10/11) and Docker.
rem Assumes the target node also runs Windows (its SSH default shell is cmd.exe),
rem so the remote-side commands are Windows commands. DEPLOY_DIR is relative to the
rem SSH login home and must not contain "~" (cmd does not expand it).
rem Run from the repo root:  deploy.cmd

rem --- Load config from .env (DEPLOY_HOST, DEPLOY_DIR, WEB_PORT, IMAGE) ---
if exist ".env" (
  for /f "usebackq eol=# tokens=1,* delims==" %%A in (".env") do set "%%A=%%B"
)

if not defined DEPLOY_HOST (
  echo ERROR: set DEPLOY_HOST in .env  ^(copy .env.example to .env first^)
  exit /b 1
)
if not defined DEPLOY_DIR set "DEPLOY_DIR=diariz-web"
if not defined IMAGE set "IMAGE=diariz-web:latest"
if not defined WEB_PORT set "WEB_PORT=8088"

set "TARFILE=%TEMP%\diariz-web-image.tar"

echo ==^> Building site
call npm ci || goto :err
call npm run build || goto :err

echo ==^> Building image %IMAGE%
docker build -t %IMAGE% . || goto :err

echo ==^> Saving + shipping image to %DEPLOY_HOST%
docker save -o "%TARFILE%" %IMAGE% || goto :err
ssh %DEPLOY_HOST% "if not exist %DEPLOY_DIR% mkdir %DEPLOY_DIR%" || goto :err
scp "%TARFILE%" "%DEPLOY_HOST%:%DEPLOY_DIR%/diariz-web-image.tar" || goto :err
ssh %DEPLOY_HOST% "docker load -i %DEPLOY_DIR%/diariz-web-image.tar" || goto :err
ssh %DEPLOY_HOST% "cd /d %DEPLOY_DIR% && del /f /q diariz-web-image.tar" || goto :err
del "%TARFILE%" >nul 2>&1

echo ==^> Copying compose + env
scp docker-compose.yml "%DEPLOY_HOST%:%DEPLOY_DIR%/docker-compose.yml" || goto :err
scp .env "%DEPLOY_HOST%:%DEPLOY_DIR%/.env" || goto :err

echo ==^> Starting container
ssh %DEPLOY_HOST% "cd /d %DEPLOY_DIR% && docker compose up -d" || goto :err

echo ==^> Done. Container listening on port %WEB_PORT% on the node.
exit /b 0

:err
echo.
echo DEPLOY FAILED ^(exit code %errorlevel%^). Nothing further was run.
del "%TARFILE%" >nul 2>&1
exit /b 1
