# Kali Windows

An unofficial Electron desktop companion for running Kali Linux on Windows 11 through WSL2.

## Current foundation
- Electron desktop dashboard with a dark Kali-inspired interface.
- WSL distribution detection and Kali status display.
- Safe terminal launch through a fixed WSL command.
- Unit tests for WSL distribution parsing.
- GitHub Actions workflow that tests and packages a Windows installer.

## Requirements
- Windows 11
- WSL2 enabled
- Kali Linux distribution installed from a trusted source
- Node.js 22+ to build locally

## Run locally
```powershell
npm install
npm test
npm start
```

## Build the Windows installer
```powershell
npm run dist
```
The installer is written to `dist/`. You can also run the **Build Windows installer** workflow from the GitHub Actions tab.

## Install Kali in WSL2
Open PowerShell as Administrator and run:
```powershell
wsl --install
wsl --install -d kali-linux
```
Restart Windows if prompted, then complete Kali's first-run username and password setup.

## Safety
This project is a desktop launcher and learning environment. Use security tools only on systems and networks you own or are explicitly authorized to test. It is not affiliated with Offensive Security or the Kali Linux project.