<script setup lang="ts">
import { onMounted, onUnmounted } from "vue";
import { RouterView, useRoute } from "vue-router";
import SiteHeader from "./components/SiteHeader.vue";
import { startTheme } from "./theme";

const route = useRoute();

let stopTheme: (() => void) | undefined;
onMounted(() => {
  stopTheme = startTheme();
});
onUnmounted(() => stopTheme?.());
</script>

<template>
  <SiteHeader />
  <RouterView :key="route.fullPath" />
  <footer class="site-footer">
    <p class="credit">
      改寫自 <a
        href="https://github.com/starknows/oshi-series"
        target="_blank"
        rel="noopener noreferrer"
      >starknows/oshi-series</a>
    </p>
    <p>
      <a href="https://oshi.tw">oshi.tw</a>
      <span
        class="dot"
        aria-hidden="true"
      >·</span>
      <a
        href="https://www.youtube.com/t/terms"
        target="_blank"
        rel="noopener noreferrer"
      >YouTube 服務條款</a>
      <span
        class="dot"
        aria-hidden="true"
      >·</span>
      <a
        href="https://policies.google.com/privacy"
        target="_blank"
        rel="noopener noreferrer"
      >Google 隱私權政策</a>
    </p>
  </footer>
</template>
