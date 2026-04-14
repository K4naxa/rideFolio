import { useRegisterSW } from "virtual:pwa-register/vue";

const SW_CACHE_NAMES = ["file-cache", "default-cache"];
const intervalMS = 60 * 60 * 1000;
const { needRefresh, updateServiceWorker } = useRegisterSW({
  onRegisteredSW(swUrl, registration) {
    if (!registration) return;

    // Periodically check for updates (every hour)
    setInterval(async () => {
      if (registration.installing || !navigator) return;

      if ("connection" in navigator && !navigator.onLine) return;

      await registration.update();
    }, intervalMS);

    //   Check updates on visibility change
    document.addEventListener("visibilitychange", async () => {
      if (document.visibilityState === "visible") {
        if (registration.installing || !navigator) return;
        await registration.update();
      }
    });
  },
});

export function usePwa() {
  return {
    needRefresh,
    updateServiceWorker,
  };
}

export async function clearSwCaches() {
  await Promise.all(SW_CACHE_NAMES.map((name) => caches.delete(name)));
}
