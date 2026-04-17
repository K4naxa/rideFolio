import { onBeforeUnmount, ref } from "vue";
import { toast } from "vue-sonner";

import { authClient, useAuth } from "@/lib/authClient";

export type SocialProvider = "google";

type OAuthResultMessage = {
  type: "rideFolio:oauth-link-result";
  ok: boolean;
  error: string | null;
  errorDescription: string | null;
};

type AuthUrlResult = {
  data?: { url?: string | null } | null;
  error?: { message?: string } | null;
};

type ToastErrorArgs = Parameters<typeof toast.error>;

function mapOAuthError(code: string | null | undefined, description?: string | null): ToastErrorArgs {
  switch (code) {
    case "email_doesn't_match":
      return ["Account's email doesn't match", { description: "Use the account that matches your sign-in email." }];
    case "account_already_linked_to_different_user":
      return [
        "Account is already linked to a different user.",
        { description: "Sign in with that account, or unlink it first." },
      ];
    case "unable_to_link_account":
      return ["We couldn't link that account.", { description: "Please try again." }];
    case "email_not_found":
      return [
        "No email returned by the provider.",
        { description: "An email address is required to link this account." },
      ];
    case "access_denied":
      return ["Connection cancelled."];
    default:
      return ["Could not complete the sign-in.", { description: description ?? "Please try again." }];
  }
}

function openCenteredPopup(): Window | null {
  const width = 520;
  const height = 680;
  const top = window.top;
  const x = top ? top.outerWidth / 2 + top.screenX - width / 2 : 0;
  const y = top ? top.outerHeight / 2 + top.screenY - height / 2 : 0;
  const features = `width=${width},height=${height},top=${y},left=${x},menubar=no,toolbar=no,location=no,status=no,scrollbars=yes`;
  return window.open("about:blank", "rideFolio-oauth", features);
}

export function useSocialAccounts() {
  const auth = useAuth();
  const activeProvider = ref<SocialProvider | null>(null);
  const callbackURL = `${window.location.origin}/auth/link-callback`;

  let popup: Window | null = null;
  let popupNavigated = false;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let handler: ((event: MessageEvent) => void) | null = null;

  // Once the popup navigates to a provider (Google), COOP severs the opener/popup
  // bridge permanently — even after it returns to our origin. So only close from
  // the opener while still blank; after that, the popup closes itself.
  function closePopupIfStillOurs() {
    if (popup && !popupNavigated) {
      try {
        popup.close();
      } catch {
        /* ignore */
      }
    }
  }

  function teardown() {
    if (handler) {
      window.removeEventListener("message", handler);
      handler = null;
    }
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    closePopupIfStillOurs();
    popup = null;
    popupNavigated = false;
    activeProvider.value = null;
  }

  async function runPopupFlow(provider: SocialProvider, request: () => Promise<AuthUrlResult>): Promise<boolean> {
    if (activeProvider.value) return false;

    // Open synchronously so browsers don't flag this as a popup.
    popup = openCenteredPopup();
    if (!popup) {
      toast.error("Popup was blocked. Allow popups for this site and try again.");
      return false;
    }
    activeProvider.value = provider;

    let res: AuthUrlResult;
    try {
      res = await request();
    } catch (err) {
      console.error("OAuth request failed", err);
      teardown();
      toast.error("Could not start the sign-in flow. Please try again.");
      return false;
    }

    const url = res?.data?.url;
    if (res?.error || !url) {
      teardown();
      toast.error(res?.error?.message ?? "Could not start the sign-in flow.");
      return false;
    }

    try {
      popup.location.href = url;
      popupNavigated = true;
    } catch (err) {
      console.error("Failed to navigate popup", err);
      teardown();
      toast.error("Could not start the sign-in flow. Please try again.");
      return false;
    }

    return await new Promise<boolean>((resolve) => {
      handler = async (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;
        const data = event.data as OAuthResultMessage | undefined;
        if (!data || data.type !== "rideFolio:oauth-link-result") return;

        const ok = data.ok;
        if (!ok) {
          toast.error(...mapOAuthError(data.error, data.errorDescription));
        } else {
          // better-auth's default atomListeners don't cover /sign-in/social or
          // /link-social, so the reactive session atom never auto-refetches after
          // our popup flow. `getSession()` fetches data but does NOT update the
          // atom that `useSession()` subscribes to — that's why `isAuthenticated`
          // stayed false. Calling the atom's own refetch both fetches fresh data
          // AND notifies all subscribers. `disableCookieCache` bypasses the
          // server-side signed session cookie so we don't pick up a stale pre-OAuth value.
          try {
            await authClient.$store.atoms.session.get().refetch({ query: { disableCookieCache: true } });
            console.log(`Session : ${auth.session.value}`);
            console.log(`is Authenticated? : ${auth.isAuthenticated.value}`);
          } catch (e) {
            console.error("Failed to refresh session after OAuth", e);
          }
        }
        teardown();
        resolve(ok);
      };
      window.addEventListener("message", handler);

      // Hard cap on how long we wait for the popup to report back. COOP prevents
      // us from detecting a user-closed popup, so a timeout is the only safety net.
      timeoutId = setTimeout(
        () => {
          teardown();
          resolve(false);
        },
        5 * 60 * 1000,
      );
    });
  }

  function signInWith(provider: SocialProvider) {
    return runPopupFlow(provider, () =>
      authClient.signIn.social({
        provider,
        callbackURL,
        errorCallbackURL: callbackURL,
        disableRedirect: true,
      }),
    );
  }

  function linkWith(provider: SocialProvider) {
    return runPopupFlow(provider, () =>
      authClient.linkSocial({
        provider,
        callbackURL,
        errorCallbackURL: callbackURL,
        disableRedirect: true,
      }),
    );
  }

  onBeforeUnmount(() => {
    teardown();
  });

  return {
    activeProvider,
    signInWith,
    linkWith,
  };
}
