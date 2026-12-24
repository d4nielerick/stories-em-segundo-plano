const KEY = "storiesBackgroundEnabled";

function apply(enabled) {
  const root = document.documentElement;
  if (!root) return;
  root.dataset.storiesBg = enabled ? "on" : "off";
}

function start() {
  chrome.storage.local.get({ [KEY]: true }, (data) => {
    apply(Boolean(data[KEY]));
  });
}

function boot() {
  if (!document.documentElement) {
    requestAnimationFrame(boot);
    return;
  }
  start();
}

boot();

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes[KEY]) {
    apply(Boolean(changes[KEY].newValue));
  }
});
