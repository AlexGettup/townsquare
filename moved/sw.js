// The app moved to https://townsquare.alexbotc.workers.dev/: the service
// worker the old address installed (it cached nothing) removes itself.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", () => self.registration.unregister());
