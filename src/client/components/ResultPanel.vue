<script setup lang="ts">
import type { LinkItem } from "../types";
import LinkList from "./LinkList.vue";

// The strip along the top appears only with a `chip`, the state label (STANDBY, OFF AIR...); `dot`
// puts a lamp in it. `handle` and `platform` name the channel's account. The slot is the readout,
// and the footnote closes it. The links are the keys along the bottom.
withDefaults(
  defineProps<{
    chip?: string;
    dot?: boolean;
    handle?: string;
    platform?: string;
    links?: LinkItem[];
    footnote?: string | null;
  }>(),
  { chip: undefined, handle: undefined, platform: undefined, links: () => [], footnote: null },
);
</script>

<template>
  <section class="panel">
    <div
      v-if="chip"
      class="panel__strip"
    >
      <span class="chip"><span
        v-if="dot"
        class="chip__dot"
        aria-hidden="true"
      />{{ chip }}</span>
      <span
        v-if="handle"
        class="panel__handle"
      >{{ handle }}<template v-if="platform"> · <span class="panel__platform">{{ platform }}</span></template></span>
    </div>
    <div class="panel__body">
      <slot />
      <p
        v-if="footnote"
        class="footnote"
      >{{ footnote }}</p>
    </div>
    <LinkList
      v-if="links.length > 0"
      :items="links"
    />
  </section>
</template>
