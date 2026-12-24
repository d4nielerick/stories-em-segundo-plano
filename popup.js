const KEY = "storiesBackgroundEnabled";
const toggle = document.getElementById("toggle");
const status = document.getElementById("status");

function render(enabled) {
  toggle.setAttribute("aria-pressed", String(enabled));
  toggle.textContent = enabled ? "Ligado" : "Desligado";
  status.textContent = enabled
    ? "Stories seguem em segundo plano."
    : "O Instagram volta a pausar ao sair da aba.";
}

chrome.storage.local.get({ [KEY]: true }, (data) => {
  render(Boolean(data[KEY]));
});

toggle.addEventListener("click", () => {
  const next = toggle.getAttribute("aria-pressed") !== "true";
  chrome.storage.local.set({ [KEY]: next }, () => render(next));
});
