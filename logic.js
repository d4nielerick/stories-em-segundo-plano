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

  root.StoriesBgLogic = {
    isStoryPath,
    storyUsername,
    isEnabledFlag,
    shouldKeepStoryAlive,
    shouldResumeMedia,
    shouldHoldCurrentPerson,
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
