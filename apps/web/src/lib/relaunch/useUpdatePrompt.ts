import { watch } from "vue";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";
import { usePwa } from "@/lib/composables/usePwa.ts";
import { hasRestoredDraft, relaunch } from "./relaunch";
import { enterAppShell, relaunched, splashRevealed } from "./splash";

/*
  The splash, the update prompt and the relaunch belong to the signed-in app, so
  AuthLayout calls this and guest pages (login, onboarding…) get none of them. An
  update that reaches a guest page from another tab is a plain reload (relaunch.ts).
*/
const UPDATE_TOAST = "update-available";
let announcedRelaunch = false;

export function useUpdatePrompt() {
  enterAppShell();
  const toast = useToast();
  const { needRefresh, updateServiceWorker } = usePwa();

  // Immediate: an update found on a guest page is offered once the user is in.
  watch(
    needRefresh,
    (value) => {
      if (!value || toast.toasts.value.some((t) => t.id === UPDATE_TOAST)) return;
      toast.add({
        id: UPDATE_TOAST,
        title: "New version available",
        description: "Takes a few seconds.",
        icon: AppIcons.download,
        close: false,
        progress: false,
        color: "primary",
        duration: Infinity,
        orientation: "horizontal",
        actions: [{ label: "Update", onClick: () => relaunch(() => updateServiceWorker()) }],
      });
    },
    { immediate: true },
  );

  // After an update relaunch, say so once.
  if (relaunched && !announcedRelaunch) {
    announcedRelaunch = true;
    void splashRevealed.then(() =>
      toast.add({
        title: "RideFolio updated",
        description: hasRestoredDraft() ? "Your draft is right where you left it." : "You're on the latest version.",
        icon: AppIcons.check,
        color: "success",
      }),
    );
  }
}
