<script setup lang="ts">
import { computed } from "vue";
import { normalizeBarChartRaceInput } from "/Users/eluwing/Desktop/react/mcp/prism-mcp/packages/graphic-core/src/index";
import BarChartRacePreview from "../../features/bar-chart-race/components/bar-chart-race-preview.vue";
import { barChartRaceSampleInput } from "../../features/bar-chart-race/sample";

const parsedInput = computed(() => normalizeBarChartRaceInput(barChartRaceSampleInput));
</script>

<template>
  <BarChartRacePreview :input="parsedInput" />
</template>
