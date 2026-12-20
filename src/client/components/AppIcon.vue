<script setup lang="ts">
import type { IconName } from "../types";

// Every icon is drawn on a 24 x 24 grid and scaled to `size` px. The icons are lines in the
// colour of the text around them; only `play` is a solid shape. They are decoration: the words
// next to them say the same thing.
withDefaults(defineProps<{ name: IconName; size?: number }>(), { size: 20 });

const LINE = {
  fill: "none",
  stroke: "currentColor",
  "stroke-width": 2,
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
};
const SOLID = { fill: "currentColor" };
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    aria-hidden="true"
    v-bind="name === 'play' ? SOLID : LINE"
  >
    <template v-if="name === 'follow'">
      <path d="M15 19v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V19" />
      <circle
        cx="9"
        cy="7.5"
        r="3.5"
      />
      <path d="M19 8v6M16 11h6" />
    </template>
    <template v-else-if="name === 'stream'">
      <rect
        x="3"
        y="6"
        width="13"
        height="12"
        rx="2.5"
      />
      <path d="M16 10.5l5-3v9l-5-3" />
    </template>
    <path
      v-else-if="name === 'donate'"
      d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"
    />
    <path
      v-else-if="name === 'play'"
      d="M8 5.5v13l10.5-6.5z"
    />
    <path
      v-else-if="name === 'back'"
      d="M19 12H5M11 6l-6 6 6 6"
    />
    <path
      v-else-if="name === 'external'"
      d="M7 17L17 7M8.5 7H17v8.5"
    />
  </svg>
</template>
