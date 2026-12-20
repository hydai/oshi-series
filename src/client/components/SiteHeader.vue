<script setup lang="ts">
import { computed } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { parseAccount } from "../../shared/accounts";
import { type Mode, MODES } from "../modes";
import { pageState } from "../page-state";
import { chooseTheme, currentTheme, type Theme } from "../theme";

const route = useRoute();
const tabOrder: Mode[] = ["last", "recent"];
const themeChoices: { theme: Theme; label: string }[] = [
  { theme: "classic", label: "經典" },
  { theme: "light", label: "淺色" },
  { theme: "dark", label: "深色" },
];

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
    <div
      class="theme-picker"
      role="group"
      aria-label="主題"
    >
      <button
        v-for="choice in themeChoices"
        :key="choice.theme"
        type="button"
        :aria-pressed="currentTheme === choice.theme"
        @click="chooseTheme(choice.theme)"
      >{{ choice.label }}</button>
    </div>
  </header>
</template>
