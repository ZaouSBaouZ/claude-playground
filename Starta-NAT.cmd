@echo off
chcp 65001 >nul
title NAT - lokal server
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0nat-server.ps1"
