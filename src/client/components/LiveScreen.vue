<script setup lang="ts">
import type { LiveStream } from "../../shared/api";
import AppIcon from "./AppIcon.vue";

// The readout of a live stream, in two zones: the ON AIR sign with the sentence under it, then the
// stream's screen with the viewer count. The screen links to the stream whether or not there is a
// thumbnail. `platform` is the platform's label; `stale` adds the * of an answer from before a cool-down.
defineProps<{ name: string; platform: string; stream: LiveStream; stale: boolean }>();
</script>

<template>
  <div class="live-head">
    <div
      class="on-air"
      aria-hidden="true"
    ><span class="on-air__dot" />ON AIR</div>
    <h1 class="lead"><strong>{{ name }}</strong> 正在 {{ platform }} 直播中<span
      v-if="stale"
      class="stale-mark"
    >*</span></h1>
  </div>
  <div class="live-body">
    <a
      class="monitor"
      :href="stream.url"
      target="_blank"
      rel="noopener noreferrer"
      :aria-label="stream.thumbnail ? undefined : '前往直播'"
    >
      <img
        v-if="stream.thumbnail"
        :src="stream.thumbnail"
        alt="直播畫面"
        width="640"
        height="360"
      >
      <span
        v-else
        class="monitor__screen"
      ><span class="monitor__play"><AppIcon
        name="play"
        :size="22"
      /></span></span>
      <span class="monitor__live">LIVE</span>
    </a>
    <p
      v-if="stream.viewers !== null"
      class="viewers"
    ><span class="viewers__count">{{ stream.viewers.toLocaleString("en-US") }}</span> 人正在觀看</p>
  </div>
</template>
