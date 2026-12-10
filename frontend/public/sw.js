const CACHE_NAME = "fleetflow-shell-v2";
const APP_SHELL = ["/", "/employee", "/manifest.json", "/icon.svg"];
const APP_SHELL_PATHS = new Set(APP_SHELL);

self.addEventListener("install", (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)),
      self.skipWaiting(),
    ]),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      caches.keys().then((keys) =>
        keys
          .filter((key) => key.startsWith("fleetflow-shell-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      ),
      self.clients.claim(),
    ]),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);
  if (
    requestUrl.origin !== self.location.origin ||
    request.method !== "GET" ||
    requestUrl.pathname.startsWith("/api/") ||
    requestUrl.pathname.startsWith("/_next/") ||
    requestUrl.searchParams.has("_rsc") ||
    request.headers.has("rsc") ||
    !APP_SHELL_PATHS.has(requestUrl.pathname)
  ) {
    return;
  }

  event.respondWith(
    fetch(request)
      .then(async (response) => {
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      })
      .catch(async (error) => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(request);
        if (cached) return cached;
        throw error;
      }),
  );
});
