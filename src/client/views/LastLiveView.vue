<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { parseAccount } from "../../shared/accounts";
import type { LastLive } from "../../shared/api";
import { type FailedLookup, fetchLastLive } from "../api";
import AppIcon from "../components/AppIcon.vue";
import CounterDisplay from "../components/CounterDisplay.vue";
import FailureNotice from "../components/FailureNotice.vue";
import ResultPanel from "../components/ResultPanel.vue";
import SecondsRuler from "../components/SecondsRuler.vue";
import { elapsedParts, idleParts } from "../counter";
import { elapsedSince } from "../format";
import { donationLinks, followLink, streamLink } from "../links";
import { staleNote } from "../messages";
import { MODES } from "../modes";
import { showOnPage } from "../page-state";
import { PLATFORMS } from "../platforms";
import type { LinkItem } from "../types";

const props = defineProps<{ account: string }>();

// Twitch logins are case-insensitive; links and lookups use the lowercase form.
const typed = parseAccount(props.account);
const account = typed?.id ?? props.account;
// The header tells this page from the next by its path (see page-state.ts).
const path = useRoute().path;
const result = ref<LastLive | null>(null);
const failure = ref<FailedLookup | null>(null);
const now = ref(Date.now());
const idleTiles = idleParts("last");
let ticker: ReturnType<typeof setInterval> | undefined;
// The answer can arrive after the visitor has moved on; it must not touch the page then.
let mounted = true;

onMounted(async () => {
  if (!typed) {
    failure.value = { error: "invalid_account" };
    showOnPage(path, { failed: true });
    return;
  }
  const res = await fetchLastLive(account);
  if (!mounted) return;
  if (!res.ok) {
    failure.value = res;
    showOnPage(path, { failed: true });
    return;
  }
  result.value = res.data;
  if (res.data.status === "live") showOnPage(path, { live: true });
  document.title = `${res.data.channel.name}｜${MODES.last.title}`;
  if (res.data.status === "ended") {
    now.value = Date.now();
    ticker = setInterval(() => (now.value = Date.now()), 1000);
  }
});

onUnmounted(() => {
  mounted = false;
  clearInterval(ticker);
});

// The answer's platform, or the typed account's until there is one; none for a malformed account.
const platformLabel = computed(() => {
  const platform = result.value?.platform ?? typed?.platform;
  return platform && PLATFORMS[platform].label;
});
// Set when this is the last answer from before a YouTube cool-down.
const stale = computed(() => result.value?.coolingDownUntil ?? null);
const footnote = computed(() => (stale.value ? staleNote(stale.value) : null));

// The state label in the panel's strip. A live answer has none, so its panel has no strip.
const chip = computed(() => {
  if (failure.value) return "NO SIGNAL";
  if (!result.value) return "STANDBY";
  return result.value.status === "live" ? undefined : "OFF AIR";
});

// Time since the last stream ended; null unless the answer is an ended stream.
const elapsed = computed(() =>
  result.value?.status === "ended" ? elapsedSince(result.value.stream.endedAt, now.value) : null,
);

const links = computed<LinkItem[]>(() => {
  const r = result.value;
  if (!r) return [];
  const follow = followLink(r.platform, account, r.channel);
  const donations = donationLinks(r.donations);
  if (r.status === "live") return [streamLink(r.stream.url, true), follow, ...donations];
  if (r.status === "ended") return [follow, streamLink(r.stream.url, false), ...donations];
  return [follow, ...donations];
});
</script>

<template>
  <main class="page">
    <ResultPanel
      :chip="chip"
      dot
      :handle="typed?.id"
      :platform="platformLabel"
      :links="links"
      :footnote="footnote"
    >
      <FailureNotice
        v-if="failure"
        :failure="failure"
      />
      <template v-else-if="!result">
        <p class="status">查詢中…</p>
        <CounterDisplay
          :parts="idleTiles"
          idle
        />
      </template>

      <template v-else-if="result.status === 'ended' && elapsed">
        <h1 class="lead">距離 <strong>{{ result.channel.name }}</strong> 上次在 {{ platformLabel }} 開台已經過了<span
          v-if="stale"
          class="stale-mark"
        >*</span></h1>
        <CounterDisplay
          :parts="elapsedParts(elapsed)"
          ticking
        />
        <SecondsRuler :second="elapsed.seconds" />
      </template>

      <template v-else-if="result.status === 'live'">
        <h1 class="lead"><strong>{{ result.channel.name }}</strong> 正在 {{ platformLabel }} 直播中<span
          v-if="stale"
          class="stale-mark"
        >*</span></h1>
        <a
          v-if="result.stream.thumbnail"
          class="thumbnail"
          :href="result.stream.url"
          target="_blank"
          rel="noopener noreferrer"
        ><img
          :src="result.stream.thumbnail"
          alt="直播畫面"
          width="640"
          height="360"
        ></a>
        <p
          v-if="result.stream.viewers !== null"
          class="note"
        >{{ result.stream.viewers.toLocaleString("en-US") }} 人正在觀看</p>
      </template>

      <template v-else>
        <h1 class="lead"><strong>{{ result.channel.name }}</strong> 目前沒有直播紀錄<span
          v-if="stale"
          class="stale-mark"
        >*</span></h1>
        <CounterDisplay
          :parts="idleTiles"
          idle
        />
      </template>
    </ResultPanel>

    <RouterLink
      v-if="result || failure"
      class="back-link"
      :to="MODES.last.home"
    ><AppIcon
      name="back"
      :size="16"
    />查詢其他頻道</RouterLink>
  </main>
</template>
