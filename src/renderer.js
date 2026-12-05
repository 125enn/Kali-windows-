const statusText = document.getElementById("statusText");
const environmentText = document.getElementById("environmentText");
const message = document.getElementById("message");
const setupButton = document.getElementById("setupButton");
const pageTitle = document.getElementById("pageTitle");
const pageSubtitle = document.getElementById("pageSubtitle");

function notify(text) {
  message.textContent = text;
  message.classList.add("show");
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => message.classList.remove("show"), 5500);
}

const pages = {
  overview: ["Your security lab.", "A home for your Kali environment on Windows."],
  tools: ["Tools manager.", "Install and maintain packages in your Kali environment."],
  apps: ["Linux applications.", "Install and launch graphical Linux applications."],
  files: ["Linux workspace.", "Browse files stored inside your Kali distribution."],
  control: ["Advanced control center.", "Monitor and manage your Kali Linux environment."],
  terminal: ["Integrated Kali terminal.", "Run commands directly inside your Kali WSL environment."]
};

function showPage(name) {
  document.querySelectorAll(".page").forEach(page => page.classList.toggle("active", page.id === name + "Page"));
  document.querySelectorAll("[data-page]").forEach(button => button.classList.toggle("active", button.dataset.page === name));
  pageTitle.textContent = pages[name][0];
  pageSubtitle.textContent = pages[name][1];
}


function makeCell(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text == null ? "" : String(text);
  return element;
}

function renderRows(targetId, rows, emptyText, buildRow) {
  const target = document.getElementById(targetId);
  target.replaceChildren();
  if (!rows || !rows.length) {
    target.append(makeCell("p", "empty", emptyText));
    return;
  }
  rows.forEach(row => target.append(buildRow(row)));
}

function renderControlCenter(data) {
  if (data.cpu) {
    document.getElementById("cpuLoad").textContent = Number(data.cpu.usagePercent).toFixed(1) + "%";
    document.getElementById("cpuDetail").textContent = "Load average: " + Number(data.cpu.load1).toFixed(2) + " / " + Number(data.cpu.load5).toFixed(2) + " / " + Number(data.cpu.load15).toFixed(2) + " (1 / 5 / 15m)";
  }
  if (data.memory) {
    const used = data.memory.usedMb;
    const total = data.memory.totalMb;
    document.getElementById("memoryUsed").textContent = (used / 1024).toFixed(1) + " GB";
    document.getElementById("memoryDetail").textContent = (data.memory.availableMb / 1024).toFixed(1) + " GB available of " + (total / 1024).toFixed(1) + " GB";
  }
  const rootDisk = (data.disks || []).find(disk => disk.mount === "/") || (data.disks || [])[0];
  if (rootDisk) {
    document.getElementById("diskUsed").textContent = rootDisk.percent || "—";
    document.getElementById("diskDetail").textContent = (rootDisk.usedMb / 1024).toFixed(1) + " / " + (rootDisk.totalMb / 1024).toFixed(1) + " GB used";
  }
  renderRows("interfacesList", data.interfaces, "No active interfaces reported.", item => {
    const row = makeCell("div", "data-row");
    const label = makeCell("div", "row-main");
    label.append(makeCell("b", "", item.name), makeCell("small", "", item.address || "No address"));
    row.append(label, makeCell("span", "state-badge", item.state || "unknown"));
    return row;
  });
  renderRows("processList", data.processes, "No process information available.", item => {
    const row = makeCell("div", "data-row");
    const label = makeCell("div", "row-main");
    label.append(makeCell("b", "", item.name), makeCell("small", "", "PID " + item.pid));
    row.append(label, makeCell("span", "process-stats", Number(item.cpu).toFixed(1) + "% CPU · " + Number(item.memory).toFixed(1) + "% RAM"));
    return row;
  });
  renderRows("servicesList", data.services, "No services returned. systemd may not be enabled in WSL.", item => {
    const row = makeCell("div", "service-row");
    const label = makeCell("div", "row-main");
    label.append(makeCell("b", "", item.name), makeCell("small", "", item.active + " / " + item.sub));
    const controls = makeCell("div", "service-controls");
    ["start", "stop", "restart"].forEach(action => {
      const button = makeCell("button", "mini-button", action);
      button.type = "button";
      button.addEventListener("click", async () => {
        if (!window.confirm(action.toUpperCase() + " " + item.name + "? This changes the Linux service state.")) return;
        const result = await window.kaliWindows.serviceAction(item.name, action);
        notify(result.message || (result.ok ? "Service action opened." : "Could not run service action."));
      });
      controls.append(button);
    });
    row.append(label, controls);
    return row;
  });
  document.getElementById("metricsUpdated").textContent = "Updated " + new Date(data.updatedAt || Date.now()).toLocaleTimeString();
}

async function refreshControlCenter() {
  const button = document.getElementById("refreshMetrics");
  button.disabled = true;
  try {
    const result = await window.kaliWindows.getControlCenterMetrics();
    if (!result.ok) { notify(result.message || "Could not read Linux metrics."); return; }
    renderControlCenter(result.data);
  } catch (error) { notify(error.message || "Could not refresh system metrics."); }
  finally { button.disabled = false; }
}

async function refreshStatus() {
  statusText.textContent = "Checking system…";
  setupButton.disabled = true;
  try {
    const status = await window.kaliWindows.getWslStatus();
    if (!status.available) {
      statusText.textContent = "WSL needs setup";
      environmentText.textContent = "Kali/WSL is not registered yet. Install will open a Windows administrator prompt and may require a restart.";
      setupButton.textContent = "Install WSL + Kali";
    } else if (status.installed) {
      statusText.textContent = "Kali is ready";
      environmentText.textContent = "Kali Linux is registered in WSL and ready to launch.";
      setupButton.textContent = "Refresh status";
    } else {
      statusText.textContent = "Kali not installed";
      environmentText.textContent = "WSL is available, but the Kali Linux distribution was not found.";
      setupButton.textContent = "Install Kali";
    }
  } catch (error) {
    statusText.textContent = "Status unavailable";
    environmentText.textContent = error.message || "Could not check WSL status.";
  } finally { setupButton.disabled = false; }
}

async function installKali() {
  setupButton.disabled = true;
  setupButton.textContent = "Starting installer…";
  try {
    const result = await window.kaliWindows.installKali();
    notify(result.message || (result.ok ? "Installer started." : "Installer could not start."));
  } catch (error) { notify(error.message); }
  finally { await refreshStatus(); }
}

async function openTerminal() {
  const result = await window.kaliWindows.openKaliTerminal();
  if (!result.ok) notify(result.message);
}
async function openHome() {
  const result = await window.kaliWindows.openLinuxHome();
  if (!result.ok) notify(result.message);
}
async function updatePackages() {
  const result = await window.kaliWindows.updatePackageIndex();
  notify(result.message || "Could not start package list update.");
}
async function loadLinuxApps() {
  const target = document.getElementById("linuxAppsGrid");
  target.replaceChildren(makeCell("p", "empty", "Loading application catalog…"));
  try {
    const result = await window.kaliWindows.getLinuxApps();
    if (!result.ok) { target.replaceChildren(makeCell("p", "empty", result.message || "Could not load applications.")); return; }
    target.replaceChildren();
    result.apps.forEach(app => {
      const card = makeCell("article", "linux-app-card");
      const top = makeCell("div", "linux-app-top");
      top.append(makeCell("span", "linux-app-icon", app.name.slice(0, 1)), makeCell("em", "app-category", app.category));
      card.append(top, makeCell("h3", "", app.name), makeCell("p", "", app.description));
      const actions = makeCell("div", "linux-app-actions");
      const install = makeCell("button", "primary", "Install");
      install.type = "button";
      install.addEventListener("click", async () => {
        install.disabled = true;
        const outcome = await window.kaliWindows.installLinuxApp(app.id);
        notify(outcome.message || "Install request sent.");
        install.disabled = false;
      });
      const launch = makeCell("button", "secondary", "Launch");
      launch.type = "button";
      launch.addEventListener("click", async () => {
        const outcome = await window.kaliWindows.launchLinuxApp(app.id);
        notify(outcome.message || "Launch request sent.");
      });
      const remove = makeCell("button", "mini-button", "Remove");
      remove.type = "button";
      remove.addEventListener("click", async () => {
        if (!window.confirm("Remove " + app.name + " from Kali?")) return;
        const outcome = await window.kaliWindows.removeLinuxApp(app.id);
        notify(outcome.message || "Remove request sent.");
      });
      actions.append(install, launch, remove);
      card.append(actions);
      target.append(card);
    });
  } catch (error) {
    target.replaceChildren(makeCell("p", "empty", error.message || "Could not load applications."));
  }
}

async function installPackages(packages) {
  const result = await window.kaliWindows.installPackages(packages);
  if (result.ok) {
    document.querySelectorAll(".tool-card input").forEach(input => { input.checked = false; });
    document.getElementById("customPackages").value = "";
  }
  notify(result.message || (result.ok ? "Package installer opened." : "Could not start package installation."));
}

setupButton.addEventListener("click", async () => {
  if (setupButton.textContent.includes("Install")) await installKali();
  else await refreshStatus();
});
document.getElementById("terminalButton").addEventListener("click", openTerminal);
document.getElementById("openTerminalCard").addEventListener("click", openTerminal);
document.getElementById("sidebarTerminal").addEventListener("click", openTerminal);
document.getElementById("docsButton")?.addEventListener("click", () => window.kaliWindows.openDocs());
document.getElementById("updatePackages").addEventListener("click", updatePackages);
document.getElementById("refreshApps").addEventListener("click", loadLinuxApps);
document.getElementById("openHome").addEventListener("click", openHome);
document.getElementById("filesTerminal").addEventListener("click", openTerminal);
document.getElementById("refreshMetrics").addEventListener("click", refreshControlCenter);
document.getElementById("installSelected").addEventListener("click", () => {
  const selected = [...document.querySelectorAll(".tool-card input:checked")].map(input => input.value);
  const custom = document.getElementById("customPackages").value.trim();
  if (custom) selected.push(...custom.split(/[\s,]+/).filter(Boolean));
  if (!selected.length) return notify("Choose at least one package or enter package names.");
  installPackages(selected);
});
document.querySelectorAll("[data-page]").forEach(button => button.addEventListener("click", () => { showPage(button.dataset.page); if (button.dataset.page === "control") refreshControlCenter(); if (button.dataset.page === "apps") loadLinuxApps(); }));
document.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => showPage(button.dataset.go)));
refreshStatus();
setInterval(() => { if (document.getElementById("controlPage").classList.contains("active")) refreshControlCenter(); }, 10000);


const terminalViewport = document.getElementById("terminalViewport");
const terminalConnect = document.getElementById("terminalConnect");
const terminalDisconnect = document.getElementById("terminalDisconnect");
const terminalState = document.getElementById("terminalState");
const terminal = new window.Terminal({
  cursorBlink: true,
  convertEol: true,
  scrollback: 5000,
  fontFamily: '"Cascadia Code", Consolas, "Courier New", monospace',
  fontSize: 13,
  theme: {
    background: "#080b12", foreground: "#e5e7eb",
    cursor: "#a5a6ff", selectionBackground: "#45486b",
    black: "#10131b", brightBlack: "#6b7280",
    green: "#78dba5", brightGreen: "#9bf0bd",
    blue: "#8c9cff", brightBlue: "#aeb8ff",
    cyan: "#78dce8", brightCyan: "#a4f0f5",
    yellow: "#e8c77d", brightYellow: "#f5dfa8",
    red: "#ef8585", brightRed: "#ffaaaa"
  }
});
const fitAddon = new window.FitAddon.FitAddon();
terminal.loadAddon(fitAddon);
terminal.open(terminalViewport);
let terminalConnected = false;
let resizeTimer = null;

function fitTerminal() {
  if (!terminalViewport.clientWidth || !terminalViewport.clientHeight) return;
  try {
    fitAddon.fit();
    if (terminalConnected) window.kaliWindows.resizeTerminal(terminal.cols, terminal.rows);
  } catch (error) {
    notify("Terminal resize failed: " + error.message);
  }
}
terminal.onData(data => {
  if (!terminalConnected) return;
  window.kaliWindows.writeTerminal(data).then(result => {
    if (!result.ok) notify(result.message || "Could not send terminal input.");
  }).catch(error => notify(error.message));
});
window.kaliWindows.onTerminalData(data => terminal.write(data));
window.kaliWindows.onTerminalExit(code => {
  terminalConnected = false;
  terminalState.textContent = "Exited (" + code + ")";
  terminalConnect.disabled = false;
  terminalConnect.textContent = "Reconnect";
  terminalDisconnect.disabled = true;
  terminal.writeln("\\r\\n[Session ended]");
});
terminalConnect.addEventListener("click", async () => {
  terminalConnect.disabled = true;
  terminalState.textContent = "Connecting…";
  fitTerminal();
  const result = await window.kaliWindows.startTerminal();
  if (!result.ok) {
    terminalState.textContent = "Disconnected";
    notify(result.message || "Could not start the Kali terminal.");
    terminalConnect.disabled = false;
    return;
  }
  terminalConnected = true;
  terminalState.textContent = "Connected";
  terminalConnect.textContent = "Connected";
  terminalDisconnect.disabled = false;
  fitTerminal();
  terminal.focus();
});
terminalDisconnect.addEventListener("click", async () => {
  await window.kaliWindows.stopTerminal();
  terminalConnected = false;
  terminalState.textContent = "Disconnected";
  terminalConnect.disabled = false;
  terminalConnect.textContent = "Reconnect";
  terminalDisconnect.disabled = true;
});
document.getElementById("terminalClear").addEventListener("click", () => terminal.clear());
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(fitTerminal, 100);
});
if (window.ResizeObserver) {
  const terminalObserver = new ResizeObserver(() => fitTerminal());
  terminalObserver.observe(terminalViewport);
}
document.querySelectorAll("[data-page]").forEach(button => button.addEventListener("click", () => {
  if (button.dataset.page === "terminal") setTimeout(() => { fitTerminal(); terminal.focus(); }, 60);
}));
