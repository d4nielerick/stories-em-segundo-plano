import test from "node:test";
import assert from "node:assert/strict";
import "../logic.js";

const logic = globalThis.StoriesBgLogic;

test("reconhece só o visualizador de stories", () => {
  assert.equal(logic.isStoryPath("/stories/ana/123/"), true);
  assert.equal(logic.isStoryPath("/reel/abc/"), false);
  assert.equal(logic.storyUsername("/stories/ana/123/"), "ana");
  assert.equal(logic.storyUsername("/"), null);
});

test("fica ligado por padrão e desliga só com off", () => {
  assert.equal(logic.isEnabledFlag(undefined), true);
  assert.equal(logic.isEnabledFlag("on"), true);
  assert.equal(logic.isEnabledFlag("off"), false);
});

test("mantém o story só em segundo plano, na página de stories", () => {
  assert.equal(
    logic.shouldKeepStoryAlive({
      enabled: true,
      onStoryPage: true,
      reallyHidden: true,
      windowBlurred: false,
    }),
    true
  );
  assert.equal(
    logic.shouldKeepStoryAlive({
      enabled: true,
      onStoryPage: false,
      reallyHidden: true,
      windowBlurred: false,
    }),
    false
  );
  assert.equal(
    logic.shouldKeepStoryAlive({
      enabled: false,
      onStoryPage: true,
      reallyHidden: true,
      windowBlurred: false,
    }),
    false
  );
});

test("não retoma mídia pausada pelo usuário", () => {
  assert.equal(
    logic.shouldResumeMedia({
      enabled: true,
      onStoryPage: true,
      reallyHidden: true,
      windowBlurred: false,
      userPaused: true,
      mediaPaused: true,
      mediaEnded: false,
    }),
    false
  );
  assert.equal(
    logic.shouldResumeMedia({
      enabled: true,
      onStoryPage: true,
      reallyHidden: true,
      windowBlurred: false,
      userPaused: false,
      mediaPaused: true,
      mediaEnded: false,
    }),
    true
  );
});

test("aceita só um endereço de story da mesma origem", () => {
  const current = "https://www.instagram.com/stories/ana/1/";
  assert.equal(
    logic.safeStoryHref("https://www.instagram.com/stories/ana/2/", current),
    "https://www.instagram.com/stories/ana/2/"
  );
  assert.equal(logic.safeStoryHref("https://evil.example/stories/ana/1/", current), null);
  assert.equal(logic.safeStoryHref("https://www.instagram.com/accounts/login/", current), null);
  assert.equal(logic.safeStoryHref("javascript:alert(1)", current), null);
  assert.equal(
    logic.safeLockedStory(
      { username: "ana", href: "https://www.instagram.com/stories/bia/1/" },
      current
    ),
    null
  );
  assert.deepEqual(
    logic.safeLockedStory(
      { username: "ana", href: "https://www.instagram.com/stories/ana/1/" },
      current
    ),
    { username: "ana", href: "https://www.instagram.com/stories/ana/1/" }
  );
});

test("segura a sequência na pessoa atual", () => {
  assert.equal(
    logic.shouldHoldCurrentPerson({
      enabled: true,
      onStoryPage: true,
      reallyHidden: true,
      windowBlurred: false,
      lockedUsername: "ana",
      currentUsername: "bia",
    }),
    true
  );
  assert.equal(
    logic.shouldHoldCurrentPerson({
      enabled: true,
      onStoryPage: true,
      reallyHidden: true,
      windowBlurred: false,
      lockedUsername: "ana",
      currentUsername: "ana",
    }),
    false
  );
});
