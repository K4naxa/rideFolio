<script setup lang="ts">
import VChart from "vue-echarts";
import Label from "../../../../components/ui/label/Label.vue";
import { onClickOutside } from "@vueuse/core";
import { computed, type TemplateRef, useTemplateRef } from "vue";
import { graphic, use } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { LineChart } from "echarts/charts";
import { GridComponent, TooltipComponent } from "echarts/components";
import { UniversalTransition } from "echarts/features";
import type { ConsumptionChartValue } from "@repo/validation";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { useThemeStore } from "@/stores/theme.ts";
import { type EChartsOption } from "echarts";

use([CanvasRenderer, LineChart, TooltipComponent, GridComponent, UniversalTransition]);

const props = defineProps<{
  chartData: ConsumptionChartValue[] | undefined;
}>();

const themeStore = useThemeStore();
const isMobile = useIsMobile();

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

// Chart options
const chartOptions = computed((): EChartsOption => {
  if (!props.chartData || props.chartData.length === 0) {
    return {};
  }

  const xAxisData = props.chartData
    .filter((item) => typeof item.consumption?.value === "number")
    .map((item) => {
      const date = new Date(item.date);
      return date.toLocaleDateString(undefined, {
        month: "numeric",
        day: "numeric",
      });
    });

  const yAxisData = props.chartData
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

      axisPointer: {
        type: "line",
        animation: true,
        animationDurationUpdate: 200,
        animationEasingUpdate: "cubicOut",
        lineStyle: {
          color: themeStore.colors.mutedForeground,
          width: 1,
          type: "dashed",
          opacity: 0.3,
        },
      },
    },

    xAxis: {
      type: "category",
      boundaryGap: false,
      data: xAxisData,
      axisLabel: {
        show: false,
        color: themeStore.colors.mutedForeground,
        fontSize: 10,
        margin: 12,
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
    },

    yAxis: [
      {
        type: "value",
        scale: true,

        splitNumber: 4,
        minInterval: 1,
        axisLabel: {
          show: !isMobile.value,
          inside: true,
          color: themeStore.colors.mutedForeground,
          opacity: 0.7,
          fontSize: 12,
          verticalAlign: "bottom",
        },
        splitLine: {
          lineStyle: {
            color: themeStore.colors.mutedForeground,
            opacity: 0.1,
          },
        },
      },
    ],

    grid: {
      left: "0",
      right: "0",
      bottom: "0",
      top: "",
      containLabel: false,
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
          { offset: 1, color: withAlpha(themeStore.colors.primary, 0.1) },
        ]),
        origin: "start",
      },
      data: yAxisData,
    },
  };
});

const chartRef = useTemplateRef<InstanceType<typeof VChart>>("chart");
const chartEl = computed<HTMLElement | null>(() => chartRef.value?.getDom() ?? null);

// Handle click outside to dismiss tooltip on mobile
onClickOutside(chartEl, () => {
  if (chartRef.value) {
    const chartInstance = chartRef.value;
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
  <div class="h-full w-full">
    <VChart :option="chartOptions" autoresize ref="chart">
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
              <span class="text-base font-medium">{{ data.itemData?.consumption?.value }} </span>
              <span class="text-muted-foreground ml-1 text-sm">{{ data.itemData?.consumption?.unit }}</span>
            </p>
          </div>
        </div>
      </template>
    </VChart>
  </div>
</template>

<style scoped></style>
