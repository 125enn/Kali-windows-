const statusText = document.getElementById("statusText");
const environmentText = document.getElementById("environmentText");
const message = document.getElementById("message");
const setupButton = document.getElementById("setupButton");
function notify(text) { message.textContent = text; message.classList.add("show"); setTimeout(() => message.classList.remove("show"), 5500); }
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
setupButton.addEventListener("click", async () => {
  const label = setupButton.textContent;
  if (label.includes("Install")) await installKali(); else await refreshStatus();
});
document.getElementById("terminalButton").addEventListener("click", openTerminal);
document.getElementById("openTerminalCard").addEventListener("click", openTerminal);
document.getElementById("docsButton").addEventListener("click", () => window.kaliWindows.openDocs());
document.getElementById("terminalNav").addEventListener("click", openTerminal);
document.getElementById("toolsNav").addEventListener("click", () => notify("The curated tools manager is the next development milestone."));
refreshStatus();