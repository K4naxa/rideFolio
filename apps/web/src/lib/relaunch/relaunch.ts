import { getCurrentScope, onScopeDispose } from "vue";
import { announce, coverSplash, inAppShell, relaunched } from "./splash";

/*
  "Update" is a relaunch, like Chrome's: cover the app, save open form drafts, let the
  waiting service worker take control, reload. The reload doesn't show: index.html
  paints the same splash frame before any JavaScript (data-boot="resume"), and forms
  lay their drafts back over themselves when they mount.

  The tap calls relaunch(activate). Once the new worker controls the page,
  vite-plugin-pwa calls onNeedReload, which is relaunch() again and reloads. Other open
  tabs only get that second call, so they cover, save and reload on their own.
*/

const HANDOFF_KEY = "rf-relaunch"; // read by the inline script in index.html
const DRAFT_PREFIX = "rf-draft:";
// If the new worker never takes control, reload anyway: it is in place either way.
const RELOAD_FALLBACK_MS = 4000;

let phase: "idle" | "covering" | "waiting" = "idle";
let reloadWhenCovered = false;
const draftSavers = new Set<() => void>();

function reload() {
  for (const save of draftSavers) save();
  try {
    sessionStorage.setItem(HANDOFF_KEY, String(Date.now()));
  } catch {
    // Without sessionStorage the new page just launches normally.
  }
  window.location.reload();
}

export async function relaunch(activate?: () => Promise<void>) {
  // Guest pages have no splash and no drafts to keep.
  if (!inAppShell()) return window.location.reload();
  if (phase === "waiting") return reload();
  if (phase === "covering") {
    reloadWhenCovered = true;
    return;
  }

  phase = "covering";
  announce("Relaunching RideFolio to finish the update");
  const app = document.getElementById("app");
  if (app) app.inert = true;
  await coverSplash();

  if (!activate || reloadWhenCovered) return reload();
  phase = "waiting";
  setTimeout(reload, RELOAD_FALLBACK_MS);
  await activate();
}

// Drafts are keyed by URL: forms are overlay routes, so the reload lands on the same one.
const draftKey = () => DRAFT_PREFIX + window.location.pathname + window.location.search;
let restoredDrafts = 0;

/** Saves what `getDraft` returns for this URL if the app relaunches while the caller is alive. */
export function keepDraftOnRelaunch(getDraft: () => object | undefined) {
  if (typeof window === "undefined") return;
  const key = draftKey();
  const save = () => {
    const draft = getDraft();
    if (!draft) return;
    try {
      // Files can't survive a reload, and JSON would turn them into empty objects.
      sessionStorage.setItem(
        key,
        JSON.stringify(draft, (_, value) => (value instanceof Blob ? undefined : value)),
      );
    } catch {
      // Storage full or blocked: the draft is lost, the update still happens.
    }
  };
  draftSavers.add(save);
  if (getCurrentScope()) onScopeDispose(() => draftSavers.delete(save));
}

/** The draft the relaunch that started this page load saved for this URL. Handed out once. */
export function takeRelaunchDraft(): Record<string, unknown> | undefined {
  if (!relaunched) return undefined;
  try {
    const key = draftKey();
    const raw = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    if (!raw) return undefined;
    restoredDrafts++;
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

export const hasRestoredDraft = () => restoredDrafts > 0;
