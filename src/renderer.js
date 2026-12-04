const statusText = document.getElementById("statusText");
const environmentText = document.getElementById("environmentText");
const message = document.getElementById("message");
const setupButton = document.getElementById("setupButton");
function notify(text) { message.textContent = text; message.classList.add("show"); setTimeout(() => message.classList.remove("show"), 4500); }
async function refreshStatus() {
  statusText.textContent = "Checking system…";
  const status = await window.kaliWindows.getWslStatus();
  if (!status.available) {
    statusText.textContent = "WSL not detected";
    environmentText.textContent = "WSL could not be queried. This app is designed for Windows 11 with WSL2 enabled.";
    setupButton.textContent = "Check again";
  } else if (status.installed) {
    statusText.textContent = "Kali is ready";
    environmentText.textContent = "Kali Linux is registered in WSL and ready to launch.";
    setupButton.textContent = "Refresh status";
  } else {
    statusText.textContent = "Kali not installed";
    environmentText.textContent = "WSL is available, but the Kali Linux distribution was not found.";
    setupButton.textContent = "Check again";
  }
}
async function openTerminal() {
  const result = await window.kaliWindows.openKaliTerminal();
  if (!result.ok) notify(result.message);
}
setupButton.addEventListener("click", refreshStatus);
document.getElementById("terminalButton").addEventListener("click", openTerminal);
document.getElementById("openTerminalCard").addEventListener("click", openTerminal);
document.getElementById("docsButton").addEventListener("click", () => window.kaliWindows.openDocs());
document.getElementById("terminalNav").addEventListener("click", openTerminal);
document.getElementById("toolsNav").addEventListener("click", () => notify("The curated tools manager is planned for the next build."));
refreshStatus();