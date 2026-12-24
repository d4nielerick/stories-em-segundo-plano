const KEY = "storiesBackgroundEnabled";

async function readEnabled() {
  const data = await chrome.storage.local.get({ [KEY]: true });
  return Boolean(data[KEY]);
}

async function syncBadge() {
  const enabled = await readEnabled();
  await chrome.action.setBadgeText({ text: enabled ? "ON" : "OFF" });
  await chrome.action.setBadgeBackgroundColor({
    color: enabled ? "#1f8f4e" : "#6b6b73",
  });
}

chrome.runtime.onInstalled.addListener(async () => {
  const data = await chrome.storage.local.get(KEY);
  if (typeof data[KEY] !== "boolean") {
    await chrome.storage.local.set({ [KEY]: true });
  }
  await syncBadge();
});

chrome.runtime.onStartup.addListener(() => {
  syncBadge();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes[KEY]) {
    syncBadge();
  }
});

syncBadge();
