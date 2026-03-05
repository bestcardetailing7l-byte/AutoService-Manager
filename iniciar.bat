@echo off
title AutoService Management Pro
color 0B
echo ===========================================
echo    Iniciando AutoService Management Pro
echo ===========================================
echo Aguarde enquanto o sistema e carregado...
echo.

:: Verifica se a porta 3000 esta em uso e tenta matar o processo (opcional, pode falhar se nao for admin)
FOR /F "tokens=5" %%a IN ('netstat -aon ^| find ":3000" ^| find "LISTENING"') DO (
    echo [INFO] Fechando aplicacao anterior na porta 3000 (PID: %%a)...
    taskkill /F /PID %%a > nul 2>&1
)

echo [INFO] Iniciando o servidor local...
call npm run dev

pause
