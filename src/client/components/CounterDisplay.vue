<script setup lang="ts">
import { computed } from "vue";
import type { CounterPart } from "../types";

// `ticking` makes the counter a timer for screen readers; `idle` is for placeholder tiles, which
// they skip.
const props = defineProps<{ parts: CounterPart[]; ticking?: boolean; idle?: boolean }>();

// All tiles share one digit size, which the longest value decides (see --digits in style.css).
const digits = computed(() => Math.max(2, ...props.parts.map((part) => part.value.length)));
</script>

<!-- A unit's text is " 天 ", spaces included. They make the counter read "3 天 04 時 12 分 09 秒", and
     the template compiler would drop them if they sat between elements. -->
<template>
  <div
    class="counter"
    :role="ticking ? 'timer' : undefined"
    :aria-hidden="idle ? 'true' : undefined"
    :data-idle="idle ? '' : undefined"
    :data-tiles="parts.length"
    :style="{ '--digits': digits }"
  >
    <div
      v-for="part in parts"
      :key="part.unit"
      class="tile"
    ><span class="tile__value">{{ part.value }}</span><span
      class="tile__unit"
      :data-en="part.caption"
    >{{ " " + part.unit + " " }}</span></div>
  </div>
</template>
