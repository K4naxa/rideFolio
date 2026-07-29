import { useRoute } from "vue-router";
import { computed } from "vue";
import { useGroupSummaries } from "@/lib/queries/groups/group-queries";

export function useCurrentGroup() {
  const route = useRoute();

  // Get active vehicle ID from URL params
  const currentGroupId = computed(() => {
    return route.params.groupId as string | undefined;
  });

  // Check if there's an active vehicle
  const hasCurrentGroup = computed(() => !!currentGroupId.value);

  // Resolve the group from the summaries list the shell already has cached
  const { data: groups } = useGroupSummaries();

  const currentGroup = computed(() => {
    if (!currentGroupId.value || !groups.value) return null;
    return groups.value.find((group) => group.id === currentGroupId.value);
  });

  const currentGroupName = computed(() => currentGroup.value?.name);

  return {
    currentGroupId,
    hasCurrentGroup,

    currentGroup,
    currentGroupName,
  };
}
