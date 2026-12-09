import { onScopeDispose } from "vue";

/*
  The update splash painted by index.html (see the comment there for its data-boot
  states), driven from the app. A normal launch has none: it only covers the app
  before an update reload and is revealed after it. Reveal and cover are view transitions with the logo as the
  shared element "rf-brand": on desktop it flies between the centre of the splash and
  the sidebar's logo (marked data-brand-logo). Only one element may carry the name in
  each snapshot, so the name moves from one logo to the other inside the update.
  Without View Transitions both are a plain fade.

  The relaunch belongs to the signed-in app (AuthLayout, via useUpdatePrompt). If the
  reload lands outside it, say the session expired meanwhile, the splash just fades out.
*/
const BRAND = "rf-brand";

const html = () => document.documentElement;
const splash = () => document.getElementById("rf-splash");
const splashLogo = () => splash()?.querySelector<SVGSVGElement>(".rf-logo") ?? null;

let inShell = false;

/** Marks AuthLayout as mounted for as long as the calling scope lives. */
export function enterAppShell() {
  inShell = true;
  onScopeDispose(() => (inShell = false));
}

export const inAppShell = () => inShell;

/** True when this page load is the reload that finished an update. */
export const relaunched = typeof document !== "undefined" && document.documentElement.dataset.boot === "resume";

// The sidebar's logo, only while it's on screen and on top: on phones the sidebar is
// a drawer, and an open overlay form puts a scrim over it.
function brandLogo(): SVGElement | null {
  const logo = document.querySelector<SVGElement>("[data-brand-logo]");
  const box = logo?.getBoundingClientRect();
  if (!logo || !box || box.width === 0) return null;
  const top = document
    .elementsFromPoint(box.left + box.width / 2, box.top + box.height / 2)
    .find((element) => !splash()?.contains(element));
  return top && logo.contains(top) ? logo : null;
}

const name = (element: SVGElement | null, value: string | null) =>
  value
    ? element?.style.setProperty("view-transition-name", value)
    : element?.style.removeProperty("view-transition-name");

async function transition(kind: "reveal" | "cover", plain = false) {
  const boot = kind === "reveal" ? "app" : "cover";

  if (plain || !document.startViewTransition || document.visibilityState === "hidden") {
    const fade = [{ opacity: kind === "reveal" ? 1 : 0 }, { opacity: kind === "reveal" ? 0 : 1 }];
    if (kind === "cover") html().dataset.boot = boot;
    await splash()
      ?.animate(fade, { duration: 220, easing: "ease-out" })
      .finished.catch(() => {});
    html().dataset.boot = boot;
    return;
  }

  // Under reduced motion nothing is named, so the browser's plain cross-fade runs.
  const motion = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
  const from = kind === "reveal" ? splashLogo() : brandLogo();
  const to = kind === "reveal" ? brandLogo() : splashLogo();

  if (motion) name(from, BRAND);
  html().classList.add(`rf-${kind}`);
  const viewTransition = document.startViewTransition(() => {
    name(from, null);
    html().dataset.boot = boot;
    if (motion) name(to, BRAND);
  });

  try {
    await viewTransition.finished;
  } finally {
    name(to, null);
    html().classList.remove(`rf-${kind}`);
  }
}

let markRevealed: () => void;
/** Resolves once the app is on screen, after a launch or a relaunch. */
export const splashRevealed = new Promise<void>((resolve) => (markRevealed = resolve));

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** Call once the first route has rendered. Only does something after an update relaunch. */
export async function revealSplash() {
  // index.html's timeout may have hidden the splash already.
  if (html().dataset.boot !== "app") {
    // Let Vue's first render reach the screen, and Inter load, so the app doesn't
    // reflow right after it appears. Neither may hold the splash up for long.
    await Promise.race([
      Promise.all([frame().then(frame), document.fonts.ready]),
      new Promise((r) => setTimeout(r, 400)),
    ]);
    await transition("reveal", !inShell);
  }
  markRevealed();
}

/** Brings the splash back over the app. Resolves once the app is fully hidden. */
export function coverSplash() {
  return transition("cover");
}

/** Says something through the polite live region in index.html. */
export function announce(text: string) {
  const status = document.getElementById("rf-status");
  if (status) status.textContent = text;
}
