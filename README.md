# Kali Windows

An unofficial Electron desktop companion for running Kali Linux on Windows 11 through WSL2.

## Current features
- Electron desktop dashboard with WSL/Kali status.
- WSL2/Kali installation hand-off to the Windows administrator prompt.
- Multiple Kali terminal windows using Windows Terminal.
- Integrated xterm.js terminal powered by Windows ConPTY through node-pty, with ANSI colors, interactive keyboard input, dynamic resize, scrollback and support for full-screen TTY programs.
- Tools manager for installing selected APT packages and refreshing package lists.
- Curated starter packages: Nmap, Git, cURL, Python 3, WHOIS, DNS utilities, net-tools and htop.
- Custom package installation with strict package-name validation (no shell command strings).
- Linux home-folder shortcut that opens the WSL filesystem in Windows File Explorer.\n- Advanced Linux Control Center with CPU utilization and load averages, memory usage, root disk usage, network interfaces, top processes and service status.\n- Service start/stop/restart actions open a visible Kali terminal, request sudo when needed, and require confirmation in the UI.
- GitHub Actions workflow for Windows installer packaging.
- Automated unit tests for WSL parsing and package-name/command validation.

## Requirements
- Windows 11
- WSL2 and the Kali Linux distribution
- Windows Terminal for the integrated new-terminal actions (available separately from WSL)
- Node.js 22+ and Visual Studio C++ Build Tools (required to compile the native node-pty module when a compatible prebuild is unavailable)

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
The installer is written to `dist/`. You can also run **Build Windows installer** from the GitHub Actions tab.

## Install Kali in WSL2
Open PowerShell as Administrator and run:
```powershell
wsl --install
wsl --install -d kali-linux
```
Restart Windows if prompted, then complete Kali's first-run username and password setup.

## Using the tools manager
1. Open **Tools manager** in Kali Windows.
2. Select one or more curated packages, or enter Debian package names.
3. Choose **Install selected**. A new Kali terminal opens and runs APT so progress and any sudo password prompt remain visible.
4. Choose **Update package lists** before installing if APT reports stale package metadata.

The Linux files page opens the WSL home directory in File Explorer. Keep Linux project files inside the WSL filesystem for better Linux tool compatibility.\n\nThe Control Center reads Linux metrics from `/proc`, `df`, `ip`, `ps` and `systemctl`. It refreshes every 10 seconds while open. CPU load averages are separate from CPU utilization. Service listing and actions depend on systemd being enabled in WSL; if systemd is unavailable, the service panel may be empty. Service changes run in a visible terminal and can require your Linux sudo password.

## Safety
This application launches package-manager commands using fixed executable arguments and validates custom package names. Use Kali security tools only on systems and networks you own or are explicitly authorized to test. This project is not affiliated with Offensive Security or the Kali Linux project.