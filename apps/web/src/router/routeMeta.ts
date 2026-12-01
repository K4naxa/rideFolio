/**
 * Every key a route may set in `meta`, typed so a misspelt key fails the build.
 *
 * vue-router merges `meta` from parent to child records, so a key set on a
 * parent applies to every route under it: the auth layout's `requiresAuth`
 * covers the whole app, and an overlay parent makes all its children overlays.
 */

/**
 * - `"page"` (default): replaces the current page.
 * - `"overlay"`: opens over the page it was navigated from. Desktop shows it as
 *   a modal with that page kept alive behind it; mobile shows it as a
 *   full-screen page pushed onto the stack. See `lib/overlay/overlayRoutes.ts`.
 */
export type RoutePresentation = "page" | "overlay";

declare module "vue-router" {
  interface RouteMeta {
    /** How the route is shown. Omit for an ordinary page. */
    presentation?: RoutePresentation;

    /** Signed-in users only; anyone else is sent to login. */
    requiresAuth?: boolean;
    /** Signed-out users only; a signed-in user is sent to the dashboard. */
    guestOnly?: boolean;
    /** Admins only; anyone else gets Not Found. */
    adminOnly?: boolean;
    /** Bypasses the auth guard entirely, onboarding redirect included. */
    skipAuthGuard?: boolean;
    /** Title for the phone header the admin layout draws over a section's child page. */
    title?: string;
    /** The admin layout drops its page container, so the section fills the canvas edge to edge (a split view). */
    fullBleed?: boolean;
  }
}
