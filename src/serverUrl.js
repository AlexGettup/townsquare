/**
 * Where the Worker (live session, voice and text chat) is: VUE_APP_VOICE_URL
 * in .env, either a full URL or "/" for the site that serves the app (the
 * Worker serves it too). Empty means there is none: no voice or text chat,
 * and games sync through the original project's server.
 */
const configured = (process.env.VUE_APP_VOICE_URL || "").trim();

export default configured
  ? new URL(configured, window.location.origin).href.replace(/\/$/, "")
  : "";
