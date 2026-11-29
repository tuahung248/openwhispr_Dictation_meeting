import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { isIgnorableCaptureApp, matchMeetingUrl } = require("../src/helpers/meetingCaptureApps.js");

describe("matchMeetingUrl", () => {
  it("detects Google Meet, Teams Web, Zoom Web, Slack Huddle, and Discord", () => {
    assert.equal(matchMeetingUrl("https://meet.google.com/abc-defg-hij"), "Google Meet");
    assert.equal(matchMeetingUrl("https://teams.microsoft.com/l/meetup-join/123"), "Microsoft Teams (Web)");
    assert.equal(matchMeetingUrl("https://us06web.zoom.us/wc/join/12345"), "Zoom (Web)");
    assert.equal(matchMeetingUrl("https://app.slack.com/huddle/T123/C456"), "Slack Huddle");
    assert.equal(matchMeetingUrl("https://discord.com/channels/123/456"), "Discord");
  });

  it("returns null for non-meeting URLs", () => {
    assert.equal(matchMeetingUrl("https://www.youtube.com/watch?v=123"), null);
    assert.equal(matchMeetingUrl(""), null);
  });
});

describe("isIgnorableCaptureApp", () => {
  it("protects WhatsApp, Slack, Discord, and browsers from ignore list", () => {
    assert.equal(isIgnorableCaptureApp({ id: "whatsapp" }), false);
    assert.equal(isIgnorableCaptureApp({ id: "slack" }), false);
    assert.equal(isIgnorableCaptureApp({ id: "discord" }), false);
    assert.equal(isIgnorableCaptureApp({ id: "google chrome" }), false);
  });
});
