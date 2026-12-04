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
  files: ["Linux workspace.", "Browse files stored inside your Kali distribution."]
};

function showPage(name) {
  document.querySelectorAll(".page").forEach(page => page.classList.toggle("active", page.id === name + "Page"));
  document.querySelectorAll("[data-page]").forEach(button => button.classList.toggle("active", button.dataset.page === name));
  pageTitle.textContent = pages[name][0];
  pageSubtitle.textContent = pages[name][1];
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
document.getElementById("openHome").addEventListener("click", openHome);
document.getElementById("filesTerminal").addEventListener("click", openTerminal);
document.getElementById("installSelected").addEventListener("click", () => {
  const selected = [...document.querySelectorAll(".tool-card input:checked")].map(input => input.value);
  const custom = document.getElementById("customPackages").value.trim();
  if (custom) selected.push(...custom.split(/[\s,]+/).filter(Boolean));
  if (!selected.length) return notify("Choose at least one package or enter package names.");
  installPackages(selected);
});
document.querySelectorAll("[data-page]").forEach(button => button.addEventListener("click", () => showPage(button.dataset.page)));
document.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => showPage(button.dataset.go)));
refreshStatus();