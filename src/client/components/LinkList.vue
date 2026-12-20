<script setup lang="ts">
import type { LinkItem } from "../types";
import AppIcon from "./AppIcon.vue";

defineProps<{ items: LinkItem[] }>();
</script>

<!-- A key reads as its label, a space and its note: "贊助主播 綠界". The space is an interpolation
     because the template compiler drops whitespace that sits between two elements. -->
<template>
  <ul
    class="keys"
    :data-count="items.length"
  >
    <li
      v-for="item in items"
      :key="`${item.label}:${item.href}`"
    >
      <a
        :href="item.href"
        target="_blank"
        rel="noopener noreferrer"
        :data-accent="item.accent ? '' : undefined"
      >
        <AppIcon :name="item.icon" />
        <span class="keys__label">{{ item.label }}</span>
        <template v-if="item.note">{{ " " }}<span class="keys__note">{{ item.note }}</span></template>
      </a>
    </li>
  </ul>
</template>
