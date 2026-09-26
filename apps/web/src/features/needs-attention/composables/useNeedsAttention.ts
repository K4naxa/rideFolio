import { computed, type MaybeRefOrGetter, toValue } from "vue";
import { useActiveTodos } from "@/features/todos/queries/todo-queries.ts";
import { useVehicleLookup } from "@/lib/composables/useVehicleDisplay.ts";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import {
  ATTENTION_WINDOW_DAYS,
  ATTENTION_WINDOW_DISTANCE,
  DISPLAY_LIMITS,
  type AttentionItem,
} from "../lib/attentionItem.ts";
import { rankAttentionItems, splitForDisplay, todoAttentionItem } from "../lib/attentionRules.ts";

/**
 * Derived entirely from the active-todos cache, so every todo mutation that already
 * refreshes that cache refreshes this card too — there is no separate key to invalidate.
 */
export function useNeedsAttention(options?: {
  windowDays?: MaybeRefOrGetter<number | undefined>;
  windowDistance?: MaybeRefOrGetter<number | undefined>;
}) {
  const { data: todos, isLoading, isError, isFetching, refetch } = useActiveTodos();
  const { getVehicleName, getVehicleOdometer } = useVehicleLookup();
  const isMobile = useIsMobile();

  const ranked = computed(() => {
    const windows = {
      days: toValue(options?.windowDays) ?? ATTENTION_WINDOW_DAYS,
      distance: toValue(options?.windowDistance) ?? ATTENTION_WINDOW_DISTANCE,
    };
    const now = Date.now();

    const items = (todos.value ?? []).flatMap((todo) => {
      const item = todoAttentionItem(
        todo,
        { name: getVehicleName(todo.vehicleId) ?? "", odometer: getVehicleOdometer(todo.vehicleId) ?? null },
        windows,
        now,
      );
      return item ? [item] : [];
    });
    return rankAttentionItems(items);
  });

  const display = computed(() =>
    splitForDisplay(ranked.value, isMobile.value ? DISPLAY_LIMITS.mobile : DISPLAY_LIMITS.desktop),
  );

  return {
    attention: computed<AttentionItem[]>(() => display.value.attention),
    comingUp: computed<AttentionItem[]>(() => display.value.comingUp),
    attentionTotal: computed(() => display.value.attentionTotal),
    hiddenCount: computed(() => display.value.hiddenCount),
    // Empty only when there is no open dated work at all — then it truly means "all handled".
    isEmpty: computed(() => ranked.value.length === 0),
    isLoading,
    isError,
    isFetching,
    refetch,
  };
}
