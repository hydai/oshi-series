<script setup lang="ts">
defineProps<{ second: number }>();

// One tick for each second of a minute. The ones up to the current second are lit, and every
// fifth one is taller.
const ticks = Array.from({ length: 60 }, (_, i) => i);
</script>

<template>
  <div
    class="ruler"
    aria-hidden="true"
  >
    <span
      v-for="i in ticks"
      :key="i"
      class="ruler__tick"
      :data-on="i <= second"
      :data-major="i % 5 === 0"
    />
  </div>
</template>
