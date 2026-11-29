const { execFile } = require("child_process");
const { promisify } = require("util");
const processListCache = require("./processListCache");
const { isBrowserSignature } = require("./toneAppCategories");

const execFileAsync = promisify(execFile);

const BROWSER_URL_RULES = [
  { pattern: /(?:^|\/\/)meet\.google\.com(?:\/|$)/i, label: "Google Meet" },
  { pattern: /(?:^|\/\/)teams\.(?:microsoft|live)\.com(?:\/|$)/i, label: "Microsoft Teams (Web)" },
  { pattern: /(?:^|\/\/)[^/]*zoom\.us\/(?:wc|j)(?:\/|$)/i, label: "Zoom (Web)" },
  { pattern: /(?:^|\/\/)app\.slack\.com\/huddle(?:\/|$)/i, label: "Slack Huddle" },
  { pattern: /(?:^|\/\/)discord\.com\/channels(?:\/|$)/i, label: "Discord" },
];

const BROWSER_APPLESCRIPT = {
  "google chrome": 'tell application "Google Chrome" to get URL of active tab of front window',
  arc: 'tell application "Arc" to get URL of active tab of front window',
  "brave browser": 'tell application "Brave Browser" to get URL of active tab of front window',
  "microsoft edge": 'tell application "Microsoft Edge" to get URL of active tab of front window',
  safari: 'tell application "Safari" to get URL of front document',
};

function matchMeetingUrl(url) {
  if (!url) return null;
  for (const { pattern, label } of BROWSER_URL_RULES) {
    if (pattern.test(url)) return label;
  }
  return null;
}

async function resolveBrowserMeetingLabel(browserName) {
  if (process.platform !== "darwin" || !browserName) return null;
  const script = BROWSER_APPLESCRIPT[String(browserName).toLowerCase()];
  if (!script) return null;
  try {
    const { stdout } = await execFileAsync("osascript", ["-e", script], { timeout: 500 });
    return matchMeetingUrl(stdout.trim());
  } catch {
    return null;
  }
}

// Calling apps and the system processes calls run in, by whole token of the
// capture app's id: zoom.us / CptHost, Microsoft Teams / ms-teams_modulehost,
// Webex, FaceTime's avconferenced and callservicesd, Slack huddles, Discord,
// WhatsApp, and WebKit's GPU process, which captures for Safari and every WKWebView app.
const CALLING_APP_ID =
  /(?:^|[^a-z0-9])(?:zoom|cpthost|teams|webex|webexmeetingsapp|facetime|avconferenced|callservicesd|slack|discord|whatsapp|webkit)(?:$|[^a-z0-9])/;

// The app behind a microphone capture, as the meeting prompt names it and the
// ignore list stores it. macOS reports the process that opened the input, often
// a helper inside the app's bundle (Chromium, Electron), so the outermost bundle
// names the app there.
function captureAppFromProcess({ name, path }, platform = process.platform) {
  // ps-list leaves `path` empty for an executable path with many spaces (Chrome's
  // helpers) and reports the whole path as `name` instead.
  const executable = path || name || "";
  if (platform === "darwin") {
    const bundle = /\/([^/]+)\.app(?:\/|$)/.exec(executable);
    if (bundle) return { id: bundle[1].toLowerCase(), name: bundle[1] };
  }
  const fileName = executable.split(/[\\/]/).pop();
  if (!fileName) return null;
  return {
    id: fileName.toLowerCase(),
    name: platform === "win32" ? fileName.replace(/\.exe$/i, "") : fileName,
  };
}

// The card never offers to ignore a browser or a calling app: the id covers the
// whole app, so one false alarm would silence every real meeting held in it.
function isIgnorableCaptureApp({ id }) {
  return !isBrowserSignature(id) && !CALLING_APP_ID.test(id);
}

async function resolveCaptureApps(pids) {
  // Windows reports a session it can't attribute to one process as pid 0, which
  // the process list names "[System Process]": no app to name or ignore.
  const attributable = pids.filter((pid) => pid > 0);
  if (!attributable.length) return new Map();
  let processes = await processListCache.getProcesses();
  // Chromium starts its audio service on demand, so the capturing process can
  // be younger than the cached listing.
  if (attributable.some((pid) => !processes.some((proc) => proc.pid === pid))) {
    processListCache.invalidate();
    processes = await processListCache.getProcesses();
  }
  const apps = new Map();
  for (const proc of processes) {
    if (!attributable.includes(proc.pid)) continue;
    const app = captureAppFromProcess(proc);
    if (app) {
      if (process.platform === "darwin" && isBrowserSignature(app.id)) {
        const meetingLabel = await resolveBrowserMeetingLabel(app.name);
        if (meetingLabel) app.name = meetingLabel;
      }
      apps.set(proc.pid, app);
    }
  }
  return apps;
}

module.exports = {
  captureAppFromProcess,
  isIgnorableCaptureApp,
  matchMeetingUrl,
  resolveBrowserMeetingLabel,
  resolveCaptureApps,
};
