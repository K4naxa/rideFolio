import { useRegisterSW } from "virtual:pwa-register/vue";

const SW_CACHE_NAMES = ["file-cache", "default-cache"];

const { needRefresh, updateServiceWorker } = useRegisterSW();

export function usePwa() {
  return {
    needRefresh,
    updateServiceWorker,
  };
}

export async function clearSwCaches() {
  await Promise.all(SW_CACHE_NAMES.map((name) => caches.delete(name)));
}
