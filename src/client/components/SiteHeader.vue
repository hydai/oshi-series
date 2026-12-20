<script setup lang="ts">
import { computed } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { parseAccount } from "../../shared/accounts";
import { type Mode, MODES } from "../modes";
import { pageState } from "../page-state";
import { currentTheme, toggleTheme } from "../theme";

const route = useRoute();
const tabOrder: Mode[] = ["last", "recent"];

const mode = computed<Mode>(() => (route.name === "home-recent" || route.name === "recent" ? "recent" : "last"));
const otherMode = computed<Mode>(() => (mode.value === "last" ? "recent" : "last"));
const onResultPage = computed(() => route.name === "last" || route.name === "recent");

// What a result page reports counts only while it is the page on show.
const reported = computed(() => pageState.path === route.path);
const live = computed(() => reported.value && pageState.live);
const failed = computed(() => reported.value && pageState.failed);

// On an answer, or while one is on its way, the other tab asks the same account in the
// other mode. A failed account would likely fail again and cost another lookup, so from a
// failure the other tab goes to its home page instead.
const otherTo = computed(() => {
  if (!onResultPage.value || failed.value) return MODES[otherMode.value].home;
  const account = String(route.params.account);
  return `/${otherMode.value}/${parseAccount(account)?.id ?? account}`;
});

const tabTo = (m: Mode) => (m === mode.value ? route.path : otherTo.value);
</script>

<template>
  <header class="site-header">
    <RouterLink
      to="/"
      class="brand"
    >
      <span
        class="lamp"
        :data-on="live"
        aria-hidden="true"
      />
      <span>LIVEINFO<span class="brand__host">.oshi.tw</span></span>
    </RouterLink>
    <nav
      class="tabs"
      aria-label="查詢項目"
    >
      <RouterLink
        v-for="m in tabOrder"
        :key="m"
        :to="tabTo(m)"
      >{{ MODES[m].tab }}</RouterLink>
    </nav>
    <button
      type="button"
      class="theme-switch"
      role="switch"
      :aria-checked="currentTheme === 'dark'"
      aria-label="深色模式"
      @click="toggleTheme"
    >
      <span class="theme-switch__word">LIGHT</span>
      <span class="theme-switch__track"><span class="theme-switch__knob" /></span>
      <span class="theme-switch__word">DARK</span>
    </button>
  </header>
</template>
