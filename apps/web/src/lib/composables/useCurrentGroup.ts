import { computed } from "vue";
import { useGroupSummaries } from "@/lib/queries/groups/group-queries";
import { useRouteParam } from "@/lib/composables/useResponsiveFormNavigation.ts";

export function useCurrentGroup() {
  // Get active group ID from URL params, or from the page a form was opened over
  const currentGroupId = useRouteParam("groupId");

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
