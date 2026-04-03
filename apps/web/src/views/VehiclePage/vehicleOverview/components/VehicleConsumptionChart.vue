<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";

import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import VChart from "vue-echarts";
import { graphic, use } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { LineChart } from "echarts/charts";
import { GridComponent, TooltipComponent } from "echarts/components";
import { type EChartsOption } from "echarts";
import { useThemeStore } from "@/stores/theme";
import Label from "@/components/ui/label/Label.vue";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import { useVehicleConsumptionChart } from "@/lib/queries/vehicles/vehicle-queries";
import Icon from "@/components/icons/Icon.vue";
import FetchError from "@/components/ui/FetchError.vue";
import { EllipsisVerticalIcon } from "@lucide/vue";
import Button from "@/components/ui/button/Button.vue";
import Badge from "@/components/ui/badge/Badge.vue";
import { onClickOutside } from "@vueuse/core";
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import { getConsumptionUnitNamekey } from "@repo/validation";
import { Card } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyTitle } from "@/components/ui/empty";

// Register ECharts components
use([CanvasRenderer, LineChart, TooltipComponent, GridComponent]);

const themeStore = useThemeStore();

/** Resolve a CSS color to rgba with the given alpha using a temporary canvas */
function withAlpha(color: string, alpha: number): string {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return color;
  ctx.fillStyle = color;
  // Canvas normalizes any CSS color to #rrggbb or rgba
  const hex = ctx.fillStyle;
  // hex is "#rrggbb" format
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
const { currentVehicleId } = useCurrentVehicle();
const user = useCurrentUser();
const timeRange = ref(90); // days

const {
  data: chartData,
  isLoading,
  isPlaceholderData,
  isError,
  isFetching,
  refetch,
} = useVehicleConsumptionChart(currentVehicleId, timeRange);

// Chart options
const chartOptions = computed((): EChartsOption => {
  if (!chartData.value || chartData.value.length === 0) {
    return {};
  }

  const xAxisData = chartData.value
    .filter((item) => typeof item.consumption?.value === "number")
    .map((item) => {
      const date = new Date(item.date);
      return date.toLocaleDateString(undefined, {
        month: "numeric",
        day: "numeric",
      });
    });

  const yAxisData = chartData.value
    .filter((item) => typeof item.consumption?.value === "number")
    .map((item) => ({
      value: item.consumption?.value,
      itemData: item,
    }));

  return {
    tooltip: {
      trigger: "axis",
      backgroundColor: "transparent",
      borderWidth: 0,
      padding: 0,
      extraCssText: "box-shadow: none; z-index: 0; ",
      z: 0,
    },

    xAxis: {
      type: "category",
      boundaryGap: false,
      data: xAxisData,
      axisLabel: {
        color: themeStore.colors.mutedForeground,
        fontSize: 10,
        margin: 16,
        opacity: 0.8,
        overflow: "truncate",
        formatter: (value: string) =>
          new Date(value).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
          }),
      },
      axisTick: {
        show: false,
      },
      axisLine: {
        show: false,
      },
      axisPointer: {
        show: true,
      },
    },

    yAxis: [
      {
        type: "value",
        scale: true,
        axisLine: {
          show: false,
        },
        splitNumber: 4,
        minInterval: 1,
        axisLabel: {
          color: themeStore.colors.mutedForeground,
          fontSize: 12,
          opacity: 0.8,
          margin: 20,
          align: "center",
        },
        splitLine: {
          lineStyle: {
            color: themeStore.colors.muted,
            opacity: 0.5,
          },
        },
      },
    ],

    grid: {
      left: "0",
      right: "0",
      bottom: "0",
      top: "0",
      containLabel: true,
    },

    series: {
      type: "line",
      smooth: true,
      connectNulls: true,

      showSymbol: false,
      symbol: "circle",
      symbolSize: 6,
      lineStyle: {
        width: 2,
        color: themeStore.colors.primary,
      },
      areaStyle: {
        color: new graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: withAlpha(themeStore.colors.primary, 0.7) },
          { offset: 0.5, color: withAlpha(themeStore.colors.primary, 0.4) },
          { offset: 1, color: withAlpha(themeStore.colors.primary, 0) },
        ]),
        origin: "start",
      },
      data: yAxisData,
    },
  };
});

const avgConsumptionValue = computed(() => {
  if (!chartData.value) return null;

  const validConsumptions = chartData.value
    .filter((item) => typeof item.consumption?.value === "number")
    .map((item) => item.consumption!.value);

  if (validConsumptions.length === 0) return null;

  const sum = validConsumptions.reduce((acc, val) => acc + val, 0);
  return (sum / validConsumptions.length).toFixed(1);
});

const chart = useTemplateRef("chart");
const chartContainer = useTemplateRef("chartContainer");

// Handle click outside to dismiss tooltip on mobile
onClickOutside(chartContainer, () => {
  if (chart.value) {
    const chartInstance = chart.value;
    // Hide tooltip
    chartInstance.dispatchAction({
      type: "hideTip",
    });
    // Hide axis pointer and symbol by dispatching a showTip with an invalid index
    chartInstance.dispatchAction({
      type: "downplay",
      seriesIndex: 0,
    });
    // Additional dispatch to clear axis pointer
    chartInstance.dispatchAction({
      type: "updateAxisPointer",
      currTrigger: "leave",
    });
  }
});
</script>

<template>
  <div class="flex h-full w-full flex-col">
    <header class="mb-2 flex items-center justify-between gap-4">
      <h2 class="flex items-center gap-2 font-medium"><Icon name="refill" class="size-5" /> Fuel consumption</h2>
      <div v-if="chartData?.length" class="flex items-center gap-2">
        <span class="text-muted-foreground text-sm">Avg.</span>

        <Badge variant="secondary" class="bg-muted items-center gap-1 text-sm">
          <span class="text-foreground font-medium">{{ avgConsumptionValue ?? "N/A" }}</span>
          <span class="text-muted-foreground text-xs">
            {{ chartData[0].consumption?.unit ?? "L" }}
          </span>
        </Badge>
      </div>
    </header>

    <!-- Chart -->
    <div class="relative flex h-full w-full flex-1" ref="chartContainer">
      <FetchError
        v-if="isError"
        title="Failed to load consumption data"
        :refetch
        :isFetching
        class="bg-background/80 absolute inset-0 z-10"
      />
      <div
        v-if="isLoading || isPlaceholderData"
        class="bg-card/30 absolute bottom-0 left-0 z-10 grid h-full w-full place-items-center"
      >
        <span class="text-muted-foreground animate-pulse"> <Spinner class="size-12" /> </span>
      </div>
      <VChart :option="chartOptions" v-if="chartData" autoresize ref="chart" :update-options="{ notMerge: true }">
        <template #tooltip="params: any">
          <div class="bg-background/90 text-foreground rounded p-2 text-sm shadow-lg">
            <div v-for="({ data }, i) in params" :key="i" class="flex flex-col gap-2">
              <Label class="text-muted-foreground">
                {{
                  new Date(data.itemData?.date).toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })
                }}
              </Label>
              <p>
                <span class="text-base font-semibold">{{ data.itemData?.consumption?.value }} </span>
                <span class="text-md text-muted-foreground ml-1">{{ data.itemData?.consumption?.unit }}</span>
              </p>
            </div>
          </div>
        </template>
      </VChart>
      <Empty v-if="chartData && chartData.length < 1" class="card absolute inset-0 grid place-items-center">
        <EmptyContent>
          <EmptyTitle>Not enough data</EmptyTitle>

          <p class="text-muted-foreground m-auto text-center">Not enough data to display consumption chart.</p>
        </EmptyContent>
      </Empty>
    </div>
  </div>
</template>
