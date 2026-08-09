<script setup lang="ts">
import { bridgeState } from "./bridge";
</script>

<template>
  <details v-if="bridgeState.debugMode" class="debug-panel">
    <summary>Developer diagnostics</summary>

    <div class="debug-summary">
      <span>Phase</span>
      <strong>{{ bridgeState.phase }}</strong>
      <span>Events</span>
      <strong>{{ bridgeState.diagnostics.length }}</strong>
    </div>

    <ol v-if="bridgeState.diagnostics.length" class="debug-events">
      <li v-for="entry in bridgeState.diagnostics" :key="entry.id">
        <div>
          <strong>{{ entry.event }}</strong>
          <span :class="`debug-status debug-status-${entry.status}`">{{ entry.status }}</span>
        </div>
        <p>{{ entry.detail }}</p>
        <time>{{ entry.timestamp }}</time>
      </li>
    </ol>

    <p v-else class="debug-empty">No diagnostic events recorded.</p>
  </details>
</template>
