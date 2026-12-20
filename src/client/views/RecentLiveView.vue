<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { parseAccount } from "../../shared/accounts";
import type { RecentLive } from "../../shared/api";
import { type FailedLookup, fetchRecentLive } from "../api";
import AppIcon from "../components/AppIcon.vue";
import CounterDisplay from "../components/CounterDisplay.vue";
import FailureNotice from "../components/FailureNotice.vue";
import ResultPanel from "../components/ResultPanel.vue";
import { durationParts, idleParts } from "../counter";
import { durationPieces } from "../format";
import { donationLinks, followLink } from "../links";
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
const result = ref<RecentLive | null>(null);
const failure = ref<FailedLookup | null>(null);
const idleTiles = idleParts("recent");
// The answer can arrive after the visitor has moved on; it must not touch the page then.
let mounted = true;

onMounted(async () => {
  if (!typed) {
    failure.value = { error: "invalid_account" };
    showOnPage(path, { failed: true });
    return;
  }
  const res = await fetchRecentLive(account);
  if (!mounted) return;
  if (!res.ok) {
    failure.value = res;
    showOnPage(path, { failed: true });
    return;
  }
  result.value = res.data;
  document.title = `${res.data.channel.name}｜${MODES.recent.title}`;
});

onUnmounted(() => {
  mounted = false;
});

// The answer's platform, or the typed account's until there is one; none for a malformed account.
const platformLabel = computed(() => {
  const platform = result.value?.platform ?? typed?.platform;
  return platform && PLATFORMS[platform].label;
});
// Set when this is the last answer from before a YouTube cool-down.
const stale = computed(() => result.value?.coolingDownUntil ?? null);
const footnote = computed(() => (stale.value ? staleNote(stale.value) : null));

// The state label in the panel's strip; its dot shows until there is an answer.
const chip = computed(() => {
  if (failure.value) return "NO SIGNAL";
  return result.value ? `${result.value.days} DAYS` : "STANDBY";
});
const dot = computed(() => !result.value);

const links = computed<LinkItem[]>(() => {
  const r = result.value;
  return r ? [followLink(r.platform, account, r.channel), ...donationLinks(r.donations)] : [];
});
</script>

<!-- A readout's text is its label, a space and its value: "最長一場 5 時 2 分 11 秒". The spaces are
     interpolations because the template compiler drops whitespace that sits between two elements. -->
<template>
  <main class="page">
    <ResultPanel
      :chip="chip"
      :dot="dot"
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

      <template v-else-if="result.count > 0">
        <h1 class="lead">最近 {{ result.days }} 天內 <strong>{{ result.channel.name }}</strong> 在 {{ platformLabel }} 總共直播了<span
          v-if="stale"
          class="stale-mark"
        >*</span></h1>
        <CounterDisplay :parts="durationParts(result.totalSeconds)" />
        <div class="readouts">
          <div class="readout">
            <span
              class="readout__label"
              data-en="STREAMS"
            />{{ " " }}<span class="readout__value">共 <span class="readout__num">{{ result.count }}</span> 場</span>
          </div>
          <a
            v-if="result.longest"
            class="readout"
            :href="result.longest.url"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span
              class="readout__label"
              data-en="LONGEST"
            >最長一場<AppIcon
              name="external"
              :size="14"
            /></span>{{ " " }}<span class="readout__value"><template
              v-for="piece in durationPieces(result.longest.seconds)"
              :key="piece.unit"
            ><span class="readout__num">{{ piece.value }}</span>{{ " " + piece.unit + " " }}</template></span>
          </a>
        </div>
      </template>

      <template v-else>
        <h1 class="lead">最近 {{ result.days }} 天內 <strong>{{ result.channel.name }}</strong> 在 {{ platformLabel }} 沒有直播<span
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
      :to="MODES.recent.home"
    ><AppIcon
      name="back"
      :size="16"
    />查詢其他頻道</RouterLink>
  </main>
</template>
