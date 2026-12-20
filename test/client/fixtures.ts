import type { Channel, Donation, LastLive, RecentLive } from "../../src/shared/api";
import type { FakeApi } from "./render";

export const NASA: Channel = { name: "NASA", url: "https://www.youtube.com/channel/UCLA_DiR1FfKNvjuUpBHmylQ" };

export const ECPAY: Donation = { provider: "ecpay", url: "https://p.ecpay.com.tw/A1B2C3D" };
export const DEER: Donation = { provider: "deer", url: "https://deerdonate.herokuapp.com/donation/B2" };

export const twitchOff: FakeApi = { "/api/config": { status: 200, body: { twitch: false } } };
export const twitchOn: FakeApi = { "/api/config": { status: 200, body: { twitch: true } } };

// `satisfies` rather than a type annotation: it keeps each answer's own shape, so a test
// that imports one can read fields only that state has, such as `ended.stream`.
export const ended = {
  status: "ended",
  platform: "youtube",
  channel: NASA,
  stream: { id: "abc123", url: "https://www.youtube.com/watch?v=abc123", endedAt: "2026-11-18T19:47:51Z" },
  donations: [{ provider: "ecpay", url: "https://p.ecpay.com.tw/A1B2C3D" }],
} satisfies LastLive;

export const live = {
  status: "live",
  platform: "youtube",
  channel: NASA,
  stream: {
    id: "now1",
    url: "https://www.youtube.com/watch?v=now1",
    startedAt: "2026-11-21T22:00:00Z",
    viewers: 1234,
    thumbnail: "https://i.ytimg.com/vi/now1/hqdefault_live.jpg",
  },
  donations: [],
} satisfies LastLive;

export const recent = {
  platform: "youtube",
  channel: NASA,
  days: 30,
  totalSeconds: 42 * 3600 + 13 * 60 + 5,
  count: 12,
  longest: { id: "long1", url: "https://www.youtube.com/watch?v=long1", seconds: 5 * 3600 + 2 * 60 + 11 },
  donations: [],
} satisfies RecentLive;
