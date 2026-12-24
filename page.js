(() => {
  const logic = globalThis.StoriesBgLogic;
  if (!logic) return;

  const nativeHidden = Object.getOwnPropertyDescriptor(Document.prototype, "hidden");
  const nativeVisibility = Object.getOwnPropertyDescriptor(
    Document.prototype,
    "visibilityState"
  );
  const nativeHasFocus = Document.prototype.hasFocus;

  let userPaused = false;
  let lockedUsername = null;
  let lastStoryHref = null;
  let windowBlurred = false;
  let restoring = false;
  let syncing = false;
  let wasSpoofing = false;
  let lastUserGesture = 0;
  let gestureWhilePlaying = false;
  let pauseGeneration = 0;
  const LOCK_KEY = "storiesBgCurrentPerson";
  const PLAY_KEY = "storiesBgPlayback";
  let playbackRestored = false;
  let restorePending = true;

  function recentGesture() {
    return Date.now() - lastUserGesture < 1000;
  }

  function markGesture() {
    lastUserGesture = Date.now();
    const media = storyMedia();
    gestureWhilePlaying = Boolean(media && !media.paused);
  }

  function pauseMedia() {
    document.querySelectorAll("video, audio").forEach((media) => {
      if (!media.paused && !media.ended) media.pause();
    });
  }

  function storyMedia() {
    const items = [...document.querySelectorAll("video, audio")];
    const visible = items.filter(
      (media) => !media.hidden && media.getClientRects().length > 0
    );
    const pool = visible.length ? visible : items;
    return (
      pool.find((media) => !media.paused && !media.ended) ||
      pool.find((media) => !media.ended) ||
      pool[0] ||
      null
    );
  }

  function noteManualPause(allowUnfocused, media = storyMedia()) {
    if (!enabled() || !onStoryPage()) return;
    if (!allowUnfocused && backgrounded()) return;
    if (!media || media.ended || !media.paused) return;
    if (!recentGesture() || !gestureWhilePlaying) return;
    if (!userPaused) pauseGeneration += 1;
    userPaused = true;
    savePlayback();
  }

  function savePlayback() {
    if (!onStoryPage()) return;
    const lock = readLock();
    if (lock && currentUsername() !== lock.username) return;
    if (restorePending) return;
    const media = storyMedia();
    if (!media) return;
    sessionStorage.setItem(
      PLAY_KEY,
      JSON.stringify({
        path: location.pathname,
        currentTime: media.currentTime,
        paused: Boolean(media.paused || userPaused),
        userPaused,
      })
    );
  }

  function readPlayback() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(PLAY_KEY) || "null");
      if (!saved || typeof saved.path !== "string") return null;
      return saved;
    } catch {
      return null;
    }
  }

  function seekableEnd(media) {
    try {
      if (!media.seekable || !media.seekable.length) return 0;
      return media.seekable.end(media.seekable.length - 1);
    } catch {
      return 0;
    }
  }

  function restorePlayback() {
    if (!restorePending || playbackRestored || !onStoryPage()) return;
    const saved = readPlayback();
    if (!saved || saved.path !== location.pathname) {
      restorePending = false;
      return;
    }
    const media = storyMedia();
    if (!media) return;
    if (saved.userPaused) userPaused = true;
    const apply = () => {
      if (playbackRestored) return;
      const target = saved.currentTime;
      if (Number.isFinite(target) && target > 0 && seekableEnd(media) + 0.05 < target) {
        return;
      }
      if (Number.isFinite(target) && Math.abs(media.currentTime - target) > 0.35) {
        try {
          media.currentTime = target;
        } catch {
          // Live streams cannot seek; keep the restarted position.
        }
        if (Math.abs(media.currentTime - target) > 0.35) return;
      }
      playbackRestored = true;
      restorePending = false;
      if (userPaused || saved.paused) {
        media.pause();
        return;
      }
      media.play().catch(() => {});
    };
    apply();
    if (!playbackRestored) {
      media.addEventListener("loadedmetadata", apply, { once: true });
      media.addEventListener("canplay", apply, { once: true });
      media.addEventListener("progress", apply);
      media.addEventListener("seeked", apply);
      media.addEventListener("timeupdate", apply);
    }
  }

  function enabled() {
    return logic.isEnabledFlag(document.documentElement?.dataset.storiesBg);
  }

  function reallyHidden() {
    return Boolean(nativeHidden.get.call(document));
  }

  function backgrounded() {
    if (reallyHidden()) return true;
    try {
      return !nativeHasFocus.call(document);
    } catch {
      return windowBlurred;
    }
  }

  function onStoryPage() {
    return logic.isStoryPath(location.pathname);
  }

  function currentUsername() {
    return logic.storyUsername(location.pathname);
  }

  function snapshot() {
    return {
      enabled: enabled(),
      onStoryPage: onStoryPage(),
      reallyHidden: reallyHidden(),
      windowBlurred: backgrounded() && !reallyHidden(),
      userPaused,
      lockedUsername,
      currentUsername: currentUsername(),
    };
  }

  function shouldSpoof() {
    return enabled() && onStoryPage();
  }

  function keepAlive() {
    return logic.shouldKeepStoryAlive(snapshot());
  }

  Object.defineProperty(Document.prototype, "hidden", {
    configurable: true,
    enumerable: true,
    get() {
      if (shouldSpoof()) return false;
      return nativeHidden.get.call(this);
    },
  });

  Object.defineProperty(Document.prototype, "visibilityState", {
    configurable: true,
    enumerable: true,
    get() {
      if (shouldSpoof()) return "visible";
      return nativeVisibility.get.call(this);
    },
  });

  Document.prototype.hasFocus = function () {
    if (shouldSpoof()) return true;
    return nativeHasFocus.call(this);
  };

  function blockLifecycle(event) {
    if (!shouldSpoof()) return;
    if (!keepAlive() && event.type !== "visibilitychange" && event.type !== "webkitvisibilitychange") {
      return;
    }
    if (
      (event.type === "blur" || event.type === "focusout") &&
      event.target !== window &&
      event.target !== document
    ) {
      return;
    }
    event.stopImmediatePropagation();
  }

  window.addEventListener("pagehide", savePlayback, true);
  document.addEventListener("pagehide", savePlayback, true);

  [
    "visibilitychange",
    "webkitvisibilitychange",
    "blur",
    "focusout",
    "pagehide",
    "freeze",
  ].forEach((type) => {
    window.addEventListener(type, blockLifecycle, true);
    document.addEventListener(type, blockLifecycle, true);
  });

  function mediaFrom(event) {
    return event.target instanceof HTMLMediaElement ? event.target : null;
  }

  document.addEventListener(
    "pause",
    (event) => {
      const media = mediaFrom(event);
      if (!media || !onStoryPage() || !enabled()) return;

      const hiddenNow = backgrounded();
      if (!hiddenNow) {
        noteManualPause(false, media);
        if (userPaused && !media.paused && !media.ended) media.pause();
        return;
      }
      if (userPaused) {
        if (!media.paused && !media.ended) media.pause();
        return;
      }

      if (
        logic.shouldResumeMedia({
          ...snapshot(),
          mediaPaused: media.paused,
          mediaEnded: media.ended,
        })
      ) {
        queueMicrotask(() => {
          if (!keepAlive() || userPaused || media.ended) return;
          media.play().catch(() => {});
        });
      }
    },
    true
  );

  document.addEventListener("pointerdown", markGesture, true);
  document.addEventListener("keydown", markGesture, true);
  document.addEventListener(
    "click",
    () => {
      queueMicrotask(noteManualPause);
    },
    true
  );
  document.addEventListener(
    "keyup",
    () => {
      queueMicrotask(noteManualPause);
    },
    true
  );

  document.addEventListener(
    "play",
    (event) => {
      const media = mediaFrom(event);
      if (!media) return;
      const visible = !backgrounded();
      if (userPaused) {
        if (visible && recentGesture() && !gestureWhilePlaying) {
          userPaused = false;
          return;
        }
        queueMicrotask(() => {
          if (userPaused && !media.ended) media.pause();
        });
        return;
      }
      if (visible && recentGesture()) userPaused = false;
    },
    true
  );

  function flagReady() {
    const value = document.documentElement?.dataset.storiesBg;
    return value === "on" || value === "off";
  }

  function readLock() {
    try {
      const raw = sessionStorage.getItem(LOCK_KEY);
      if (!raw) return null;
      const lock = logic.safeLockedStory(JSON.parse(raw), location.href);
      if (!lock) sessionStorage.removeItem(LOCK_KEY);
      return lock;
    } catch {
      sessionStorage.removeItem(LOCK_KEY);
      return null;
    }
  }

  function writeLock() {
    if (!lockedUsername || !lastStoryHref) return;
    const href = logic.safeStoryHref(lastStoryHref, location.href);
    if (!href || logic.storyUsername(new URL(href).pathname) !== lockedUsername) {
      return;
    }
    sessionStorage.setItem(
      LOCK_KEY,
      JSON.stringify({ username: lockedUsername, href })
    );
  }

  function rememberStory() {
    const username = currentUsername();
    if (!username) return;
    if (lastStoryHref) {
      try {
        const previousPath = new URL(lastStoryHref).pathname;
        if (previousPath !== location.pathname) userPaused = false;
      } catch {
        userPaused = false;
      }
    }
    lockedUsername = username;
    lastStoryHref = location.href;
    writeLock();
  }

  function restoreLockedPerson() {
    if (restoring || !flagReady() || !enabled()) return false;
    if (!backgrounded() || !onStoryPage()) return false;
    const lock = readLock();
    if (!lock) return false;
    if (currentUsername() === lock.username) {
      lockedUsername = lock.username;
      lastStoryHref = location.href;
      writeLock();
      return false;
    }
    savePlayback();
    restoring = true;
    location.replace(lock.href);
    queueMicrotask(() => {
      restoring = false;
    });
    return true;
  }

  function holdCurrentPerson() {
    if (restoring || !flagReady()) return;
    if (restoreLockedPerson()) return;
    const state = snapshot();
    if (!logic.shouldKeepStoryAlive(state)) {
      rememberStory();
      return;
    }
    if (!lockedUsername) {
      rememberStory();
      return;
    }
    const safeHref = lastStoryHref
      ? logic.safeStoryHref(lastStoryHref, location.href)
      : null;
    if (logic.shouldHoldCurrentPerson(state) && safeHref) {
      savePlayback();
      restoring = true;
      location.replace(safeHref);
      queueMicrotask(() => {
        restoring = false;
      });
      return;
    }
    if (state.currentUsername === lockedUsername) {
      rememberStory();
    }
  }

  function pauseIfBackground() {
    if (!backgrounded()) return;
    pauseMedia();
  }

  function keepManualPause() {
    if (userPaused) pauseMedia();
  }

  function syncMode() {
    if (syncing) return;
    syncing = true;
    try {
      if (!flagReady()) return;
      const active = enabled() && onStoryPage();
      if (!active) {
        if (!enabled() && onStoryPage()) pauseIfBackground();
        userPaused = false;
        if (!reallyHidden()) windowBlurred = false;
        // Instagram only missed the real hidden event while spoofing was on.
        if (wasSpoofing && reallyHidden()) {
          document.dispatchEvent(new Event("visibilitychange"));
        }
      }
      wasSpoofing = active;
      if (!keepAlive()) {
        rememberStory();
      }
      holdCurrentPerson();
      if (restoring) return;
      if (onStoryPage()) {
        restorePlayback();
      }
      savePlayback();
    } finally {
      syncing = false;
    }
  }

  window.addEventListener(
    "blur",
    () => {
      noteManualPause(true);
      windowBlurred = true;
      syncMode();
    },
    true
  );

  window.addEventListener(
    "focus",
    () => {
      windowBlurred = false;
      keepManualPause();
      syncMode();
    },
    true
  );

  document.addEventListener("visibilitychange", () => {
    if (!reallyHidden()) noteManualPause(false);
    if (!reallyHidden()) windowBlurred = false;
    keepManualPause();
    syncMode();
  });

  const observer = new MutationObserver(syncMode);
  const watchRoot = () => {
    if (!document.documentElement) {
      requestAnimationFrame(watchRoot);
      return;
    }
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-stories-bg"],
    });
  };
  watchRoot();

  window.addEventListener("popstate", holdCurrentPerson);
  setInterval(() => {
    holdCurrentPerson();
    if (onStoryPage()) {
      restorePlayback();
    }
    savePlayback();
  }, 250);
  syncMode();
})();
