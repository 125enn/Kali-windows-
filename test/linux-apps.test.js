const test = require("node:test");
const assert = require("node:assert/strict");
const { getLinuxApps, validateLinuxAppId, buildLinuxAppInstallArgs, buildLinuxAppRemoveArgs, buildLinuxAppLaunchArgs } = require("../src/linux-apps");

test("provides a curated catalog of graphical Linux applications", () => {
  const apps = getLinuxApps();
  assert.ok(apps.some(app => app.id === "vlc"));
  assert.ok(apps.some(app => app.id === "firefox-esr"));
  assert.ok(apps.some(app => app.id === "gimp"));
  assert.ok(apps.every(app => app.name && app.description && app.category));
});

test("only accepts applications in the curated catalog", () => {
  assert.equal(validateLinuxAppId("vlc"), "vlc");
  assert.throws(() => validateLinuxAppId("vlc; rm -rf /"), /not supported/);
  assert.throws(() => validateLinuxAppId("../vlc"), /not supported/);
});

test("builds safe APT install and remove argument arrays", () => {
  assert.deepEqual(buildLinuxAppInstallArgs("vlc"), ["-d", "kali-linux", "--", "sudo", "apt-get", "install", "-y", "vlc"]);
  assert.deepEqual(buildLinuxAppRemoveArgs("vlc"), ["-d", "kali-linux", "--", "sudo", "apt-get", "remove", "-y", "vlc"]);
});

test("builds a direct WSL launch command without a shell", () => {
  assert.deepEqual(buildLinuxAppLaunchArgs("vlc"), ["-d", "kali-linux", "--", "vlc"]);
  assert.throws(() => buildLinuxAppLaunchArgs("unknown-app"), /not supported/);
});
