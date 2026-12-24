(function (root) {
  function isStoryPath(pathname) {
    return typeof pathname === "string" && pathname.startsWith("/stories/");
  }

  function storyUsername(pathname) {
    if (!isStoryPath(pathname)) return null;
    const parts = pathname.split("/").filter(Boolean);
    return parts[1] || null;
  }

  function isEnabledFlag(value) {
    return value !== "off";
  }

  function shouldKeepStoryAlive(state) {
    return Boolean(
      state.enabled &&
        state.onStoryPage &&
        (state.reallyHidden || state.windowBlurred)
    );
  }

  function shouldResumeMedia(state) {
    return Boolean(
      shouldKeepStoryAlive(state) &&
        !state.userPaused &&
        state.mediaPaused &&
        !state.mediaEnded
    );
  }

  function shouldHoldCurrentPerson(state) {
    if (!shouldKeepStoryAlive(state) || !state.lockedUsername) return false;
    if (!state.currentUsername) return true;
    return state.currentUsername !== state.lockedUsername;
  }

  function isSafeUsername(value) {
    return typeof value === "string" && /^[A-Za-z0-9._]{1,30}$/.test(value);
  }

  function safeStoryHref(href, currentHref) {
    if (typeof href !== "string" || typeof currentHref !== "string") return null;
    try {
      const current = new URL(currentHref);
      const target = new URL(href, currentHref);
      if (target.username || target.password) return null;
      if (target.origin !== current.origin) return null;
      if (target.protocol !== "https:" && target.protocol !== "http:") return null;
      if (!isStoryPath(target.pathname)) return null;
      if (!isSafeUsername(storyUsername(target.pathname))) return null;
      return target.href;
    } catch {
      return null;
    }
  }

  function safeLockedStory(lock, currentHref) {
    if (!lock || typeof lock !== "object") return null;
    if (!isSafeUsername(lock.username)) return null;
    const href = safeStoryHref(lock.href, currentHref);
    if (!href) return null;
    if (storyUsername(new URL(href).pathname) !== lock.username) return null;
    return { username: lock.username, href };
  }

  root.StoriesBgLogic = {
    isStoryPath,
    storyUsername,
    isEnabledFlag,
    shouldKeepStoryAlive,
    shouldResumeMedia,
    shouldHoldCurrentPerson,
    isSafeUsername,
    safeStoryHref,
    safeLockedStory,
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
