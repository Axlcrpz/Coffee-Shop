@echo off
REM Stop the BREWfromHOME containers (data is kept in the db_data volume).
cd /d "%~dp0"
docker compose down
echo Stopped.
