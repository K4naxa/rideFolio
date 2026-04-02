<script setup lang="ts">
import { watch } from "vue";
import { toast } from "vue-sonner";
import { usePwa } from "@/lib/composables/usePwa.ts";

const { needRefresh, updateServiceWorker } = usePwa();

watch(needRefresh, (value) => {
  if (value) {
    toast.info("New version available!", {
      description: "Please refresh the page to update.",
      duration: Infinity,
      action: {
        label: "Refresh",
        onClick: () => updateServiceWorker(),
      },
    });
  }
});
</script>
