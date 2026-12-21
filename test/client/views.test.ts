import { flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LastLive, RecentLive } from "../../src/shared/api";
import { DEER, ECPAY, ended, live, NASA, recent, twitchOff, twitchOn } from "./fixtures";
import { jsonResponse, renderAt } from "./render";

const text = (wrapper: { text(): string }) => wrapper.text().replace(/\s+/g, " ");

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("home", () => {
  it("looks up a YouTube handle typed without its @", async () => {
    const { wrapper, router } = await renderAt("/", twitchOff);
    expect(wrapper.find("h1").text()).toBe("你推多久沒開台了？");

    await wrapper.find("input").setValue("NASA");
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(router.currentRoute.value.name).toBe("last");
    expect(router.currentRoute.value.params.account).toBe("@NASA");
  });

  it("sends /recent lookups to the recent page", async () => {
    const { wrapper, router } = await renderAt("/recent", twitchOff);
    expect(wrapper.find("h1").text()).toBe("你推最近開了多久？");

    await wrapper.find("input").setValue("@NASA");
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(router.currentRoute.value.name).toBe("recent");
    expect(router.currentRoute.value.params.account).toBe("@NASA");
  });

  it("warns about input that cannot be an account and stays put", async () => {
    const { wrapper, router } = await renderAt("/", twitchOff);

    await wrapper.find("input").setValue("has space");
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(wrapper.find('[role="alert"]').exists()).toBe(true);
    expect(router.currentRoute.value.path).toBe("/");
  });

  it("fills the input with the example", async () => {
    const { wrapper } = await renderAt("/", twitchOff);
    await wrapper.find("button.example").trigger("click");
    expect((wrapper.find("input").element as HTMLInputElement).value).toBe("@TED");
  });

  it("offers Twitch only when the site has it", async () => {
    const off = await renderAt("/", twitchOff);
    expect(off.wrapper.text()).not.toContain("Twitch");
    off.wrapper.unmount();

    const { wrapper, router } = await renderAt("/", twitchOn);
    const twitchTab = wrapper.findAll("button").find((b) => b.text() === "Twitch");
    await twitchTab!.trigger("click");
    await wrapper.find("input").setValue("Shroud");
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(router.currentRoute.value.params.account).toBe("shroud");
  });

  it("shows four idle tiles on the last-live home, hidden from screen readers", async () => {
    const { wrapper } = await renderAt("/", twitchOff);
    const tiles = wrapper.find('.counter[aria-hidden="true"]');
    expect(tiles.findAll(".tile")).toHaveLength(4);
    expect(text(tiles)).toBe("-- 天 -- 時 -- 分 -- 秒");
  });

  it("shows three idle tiles on the recent home", async () => {
    const { wrapper } = await renderAt("/recent", twitchOff);
    expect(wrapper.findAll('.counter[aria-hidden="true"] .tile')).toHaveLength(3);
  });

  it("leaves switching modes to the header", async () => {
    const { wrapper } = await renderAt("/", twitchOff);
    // Search from `main` itself. `wrapper.find('main a[href="/recent"]')` would pass whatever `main`
    // held: the wrapper runs it from each root element, and jsdom matches nothing for it from `main`.
    expect(wrapper.find("main").find('a[href="/recent"]').exists()).toBe(false);
  });
});

describe("/last/:account", () => {
  it("counts up from the end of the last stream", async () => {
    vi.useFakeTimers({ now: Date.parse("2026-11-22T00:00:00Z"), toFake: ["Date", "setInterval", "clearInterval"] });
    const { wrapper } = await renderAt("/last/@NASA", { "/api/last/@NASA": { status: 200, body: ended } });

    expect(text(wrapper.find("h1"))).toBe("距離 NASA 上次在 YouTube 開台已經過了");
    expect(text(wrapper.find('[role="timer"]'))).toBe("3 天 04 時 12 分 09 秒");
    expect(wrapper.findAll(".counter__group").map(text)).toEqual(["3 天 04 時", "12 分 09 秒"]);
    expect(document.title).toBe("NASA｜你推多久沒開台了？");

    vi.advanceTimersByTime(1000);
    await flushPromises();
    expect(text(wrapper.find('[role="timer"]'))).toBe("3 天 04 時 12 分 10 秒");
  });

  it("sizes every tile for a four-digit day count", async () => {
    vi.useFakeTimers({ now: Date.parse("2026-11-22T00:00:00Z"), toFake: ["Date", "setInterval", "clearInterval"] });
    const old: LastLive = { ...ended, stream: { ...ended.stream, endedAt: "2022-11-22T00:00:00Z" } };
    const { wrapper } = await renderAt("/last/@NASA", { "/api/last/@NASA": { status: 200, body: old } });

    expect(text(wrapper.find('[role="timer"]'))).toBe("1461 天 00 時 00 分 00 秒");
    expect(wrapper.find(".counter").attributes("style")).toContain("--digits: 4");
  });

  it("lights the seconds ruler up to the current second", async () => {
    vi.useFakeTimers({ now: Date.parse("2026-11-22T00:00:00Z"), toFake: ["Date", "setInterval", "clearInterval"] });
    const { wrapper } = await renderAt("/last/@NASA", { "/api/last/@NASA": { status: 200, body: ended } });

    expect(wrapper.findAll('.ruler__tick[data-on="true"]')).toHaveLength(10);
    expect(wrapper.findAll('.ruler__tick[data-major="true"]')).toHaveLength(12);
    vi.advanceTimersByTime(1000);
    await flushPromises();
    expect(wrapper.findAll('.ruler__tick[data-on="true"]')).toHaveLength(11);
  });

  it("marks the last answer with a * while the site cools down", async () => {
    const stale: LastLive = { ...ended, coolingDownUntil: "2026-11-22T08:00:00.000Z" };
    const { wrapper } = await renderAt("/last/@NASA", { "/api/last/@NASA": { status: 200, body: stale } });

    expect(text(wrapper.find("h1"))).toBe("距離 NASA 上次在 YouTube 開台已經過了*");
    expect(text(wrapper.find(".footnote"))).toBe("* YouTube 查詢冷卻中，這是先前查到的結果，台灣時間 16:00 後更新");
  });

  it("adds no footnote to a fresh answer", async () => {
    const { wrapper } = await renderAt("/last/@NASA", { "/api/last/@NASA": { status: 200, body: ended } });
    expect(wrapper.find(".footnote").exists()).toBe(false);
  });

  it("links to the channel, the last stream and a donation page", async () => {
    const { wrapper } = await renderAt("/last/@NASA", { "/api/last/@NASA": { status: 200, body: ended } });
    const hrefs = wrapper.findAll("a").map((a) => a.attributes("href"));
    expect(hrefs).toContain("https://www.youtube.com/@NASA?sub_confirmation=1");
    expect(hrefs).toContain("https://www.youtube.com/watch?v=abc123");
    expect(hrefs).toContain("https://p.ecpay.com.tw/A1B2C3D");
    expect(hrefs).toContain("/recent/@NASA");
  });

  it("shows a live stream with its viewers", async () => {
    const { wrapper } = await renderAt("/last/@NASA", { "/api/last/@NASA": { status: 200, body: live } });

    expect(text(wrapper)).toContain("NASA 正在 YouTube 直播中");
    expect(text(wrapper)).toContain("1,234 人正在觀看");
    expect(wrapper.find("img").attributes("src")).toBe("https://i.ytimg.com/vi/now1/hqdefault_live.jpg");
    expect(wrapper.findAll("a").map((a) => a.attributes("href"))).toContain("https://www.youtube.com/watch?v=now1");
  });

  it("says when a channel has never streamed", async () => {
    const none: LastLive = { status: "none", platform: "youtube", channel: NASA, donations: [] };
    const { wrapper } = await renderAt("/last/@NASA", { "/api/last/@NASA": { status: 200, body: none } });
    expect(text(wrapper)).toContain("NASA 目前沒有直播紀錄");
  });

  it.each([
    [404, "not_found", "找不到這個頻道"],
    [429, "daily_limit", "今天的查詢次數已用完"],
    [503, "cooling_down", "冷卻中"],
    [503, "twitch_disabled", "沒有開放 Twitch 查詢"],
    [502, "upstream_error", "查詢失敗"],
  ])("explains a %i %s answer", async (status, error, message) => {
    const { wrapper } = await renderAt("/last/@NASA", { "/api/last/@NASA": { status, body: { error } } });
    expect(text(wrapper)).toContain(message);
  });

  it("says when lookups resume while the site cools down", async () => {
    const { wrapper } = await renderAt("/last/@NASA", {
      "/api/last/@NASA": { status: 503, body: { error: "cooling_down", resumesAt: "2026-11-22T08:00:00.000Z" } },
    });

    expect(text(wrapper.find("h1"))).toBe("冷卻中");
    expect(text(wrapper)).toContain("台灣時間 16:00 恢復");
  });

  it("explains a dropped connection", async () => {
    const { wrapper } = await renderAt("/last/@NASA");
    expect(text(wrapper)).toContain("連線失敗");
  });

  it("shows a live Twitch channel and links to follow it", async () => {
    const live: LastLive = {
      status: "live",
      platform: "twitch",
      channel: { name: "推しTW", url: "https://www.twitch.tv/oshi_tw" },
      stream: {
        id: "s1",
        url: "https://www.twitch.tv/oshi_tw",
        startedAt: "2026-11-21T20:00:00Z",
        viewers: 321,
        thumbnail: "https://static-cdn.jtvnw.net/previews-ttv/live_user_oshi_tw-640x360.jpg",
      },
      donations: [],
    };
    const { wrapper } = await renderAt("/last/Oshi_TW", { "/api/last/oshi_tw": { status: 200, body: live } });

    expect(text(wrapper.find("h1"))).toBe("推しTW 正在 Twitch 直播中");
    expect(wrapper.find("img").attributes("src")).toBe(live.stream.thumbnail);
    const follow = wrapper.findAll("li").find((li) => li.text().startsWith("追隨頻道"));
    expect(follow?.find("a").attributes("href")).toBe("https://www.twitch.tv/oshi_tw");
  });

  it("puts up the ON AIR sign instead of a status strip", async () => {
    const { wrapper } = await renderAt("/last/@NASA", { "/api/last/@NASA": { status: 200, body: live } });
    expect(text(wrapper.find(".on-air"))).toBe("ON AIR");
    expect(wrapper.find(".panel__strip").exists()).toBe(false);
  });

  it("shows a screen with a play button when there is no thumbnail", async () => {
    const noThumbnail: LastLive = { ...live, stream: { ...live.stream, thumbnail: null } };
    const { wrapper } = await renderAt("/last/@NASA", { "/api/last/@NASA": { status: 200, body: noThumbnail } });
    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.find("a.monitor").attributes("href")).toBe("https://www.youtube.com/watch?v=now1");
    expect(wrapper.find("a.monitor").attributes("aria-label")).toBe("前往直播");
  });

  it("leaves out the viewer count when it is unknown", async () => {
    const unknown: LastLive = { ...live, stream: { ...live.stream, viewers: null } };
    const { wrapper } = await renderAt("/last/@NASA", { "/api/last/@NASA": { status: 200, body: unknown } });
    expect(text(wrapper)).not.toContain("人正在觀看");
  });

  it("keeps the * and the footnote on a stale live answer", async () => {
    const stale: LastLive = { ...live, coolingDownUntil: "2026-11-22T08:00:00.000Z" };
    const { wrapper } = await renderAt("/last/@NASA", { "/api/last/@NASA": { status: 200, body: stale } });
    expect(text(wrapper.find("h1"))).toBe("NASA 正在 YouTube 直播中*");
    expect(wrapper.find(".panel .footnote").exists()).toBe(true);
  });

  it("drops an answer that arrives after the visitor has left the page", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    let answer!: (res: Response) => void;
    const { router } = await renderAt("/last/@SLOW", (path) =>
      path === "/api/last/@SLOW"
        ? new Promise<Response>((resolve) => (answer = resolve))
        : Promise.resolve(jsonResponse(200, { twitch: false })),
    );

    await router.push("/");
    await flushPromises();
    answer(jsonResponse(200, { ...ended, channel: { ...NASA, name: "SLOW" } }));
    await flushPromises();

    expect(document.title).toBe("你推多久沒開台了？");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("rejects a malformed account without asking the server", async () => {
    const { wrapper, requested } = await renderAt("/last/NASA!");
    expect(text(wrapper)).toContain("帳號格式不正確");
    expect(requested).toEqual([]);
  });

  it("labels the panel with the state and the account", async () => {
    const { wrapper } = await renderAt("/last/@NASA", { "/api/last/@NASA": { status: 200, body: ended } });
    const strip = text(wrapper.find(".panel__strip"));
    expect(strip).toContain("OFF AIR");
    expect(strip).toContain("@NASA · YouTube");
  });

  it("stands by while the answer is on its way", async () => {
    const { wrapper } = await renderAt("/last/@SLOW", () => new Promise<Response>(() => {}));
    expect(text(wrapper.find(".panel"))).toContain("STANDBY");
    expect(text(wrapper.find(".panel"))).toContain("查詢中…");
  });

  it("shows NO SIGNAL with the reason when a lookup fails", async () => {
    const { wrapper } = await renderAt("/last/@NASA", { "/api/last/@NASA": { status: 404, body: { error: "not_found" } } });
    expect(text(wrapper.find(".panel__strip"))).toContain("NO SIGNAL");
    expect(text(wrapper.find(".panel h1"))).toBe("找不到這個頻道");
  });

  it("shows idle tiles and keeps the * when a channel has never streamed", async () => {
    const none: LastLive = {
      status: "none",
      platform: "youtube",
      channel: NASA,
      donations: [],
      coolingDownUntil: "2026-11-22T08:00:00.000Z",
    };
    const { wrapper } = await renderAt("/last/@NASA", { "/api/last/@NASA": { status: 200, body: none } });
    expect(text(wrapper.find("h1"))).toBe("NASA 目前沒有直播紀錄*");
    expect(text(wrapper.find('.counter[aria-hidden="true"]'))).toBe("-- 天 -- 時 -- 分 -- 秒");
    expect(wrapper.find(".panel .footnote").exists()).toBe(true);
  });

  it("tells two donation keys apart", async () => {
    const two: LastLive = { ...ended, donations: [ECPAY, DEER] };
    const { wrapper } = await renderAt("/last/@NASA", { "/api/last/@NASA": { status: 200, body: two } });
    expect(wrapper.findAll(".keys li").map((li) => text(li))).toEqual([
      "訂閱頻道",
      "上一場直播",
      "贊助主播 綠界",
      "贊助主播 DeerDonate",
    ]);
    expect(wrapper.find(".keys").attributes("data-count")).toBe("4");
  });

  it("links back to the search", async () => {
    const { wrapper } = await renderAt("/last/@NASA", { "/api/last/@NASA": { status: 200, body: ended } });
    expect(wrapper.find(".back-link").attributes("href")).toBe("/");
  });
});

describe("/recent/:account", () => {
  it("shows the 30-day total, the number of streams and the longest one", async () => {
    const { wrapper } = await renderAt("/recent/@NASA", { "/api/recent/@NASA": { status: 200, body: recent } });

    expect(text(wrapper.find("h1"))).toBe("最近 30 天內 NASA 在 YouTube 總共直播了");
    expect(text(wrapper.find(".counter"))).toBe("42 時 13 分 05 秒");
    expect(wrapper.findAll(".counter__group").map(text)).toEqual(["42 時", "13 分 05 秒"]);
    expect(wrapper.find('[role="timer"]').exists()).toBe(false);
    expect(text(wrapper)).toContain("共 12 場");
    expect(text(wrapper)).toContain("最長一場 5 時 2 分 11 秒");
    expect(wrapper.findAll("a").map((a) => a.attributes("href"))).toContain(
      "https://www.youtube.com/watch?v=long1",
    );
  });

  it("drops an answer that arrives after the visitor has left the page", async () => {
    let answer!: (res: Response) => void;
    const { router } = await renderAt("/recent/@SLOW", (path) =>
      path === "/api/recent/@SLOW"
        ? new Promise<Response>((resolve) => (answer = resolve))
        : Promise.resolve(jsonResponse(200, { twitch: false })),
    );

    await router.push("/recent");
    await flushPromises();
    answer(jsonResponse(200, { ...recent, channel: { ...NASA, name: "SLOW" } }));
    await flushPromises();

    expect(document.title).toBe("你推最近開了多久？");
  });

  it("marks the last 30-day total with a * while the site cools down", async () => {
    const stale: RecentLive = { ...recent, coolingDownUntil: "2026-11-22T08:00:00.000Z" };
    const { wrapper } = await renderAt("/recent/@NASA", { "/api/recent/@NASA": { status: 200, body: stale } });

    expect(text(wrapper.find("h1"))).toBe("最近 30 天內 NASA 在 YouTube 總共直播了*");
    expect(text(wrapper.find(".footnote"))).toContain("台灣時間 16:00 後更新");
  });

  it("points to the last-live page when nothing was streamed in the window", async () => {
    const empty: RecentLive = { ...recent, totalSeconds: 0, count: 0, longest: null };
    const { wrapper } = await renderAt("/recent/@NASA", { "/api/recent/@NASA": { status: 200, body: empty } });

    expect(text(wrapper)).toContain("最近 30 天內 NASA 在 YouTube 沒有直播");
    expect(wrapper.findAll("a").map((a) => a.attributes("href"))).toContain("/last/@NASA");
  });

  it("follows a Twitch channel instead of subscribing", async () => {
    const twitch: RecentLive = {
      ...recent,
      platform: "twitch",
      channel: { name: "推しTW", url: "https://www.twitch.tv/oshi_tw" },
      longest: { id: "9", url: "https://www.twitch.tv/videos/9", seconds: 60 },
    };
    const { wrapper } = await renderAt("/recent/oshi_tw", { "/api/recent/oshi_tw": { status: 200, body: twitch } });

    expect(text(wrapper.find("h1"))).toBe("最近 30 天內 推しTW 在 Twitch 總共直播了");
    expect(wrapper.findAll("a").map((a) => a.attributes("href"))).toContain("https://www.twitch.tv/oshi_tw");
  });

  it("labels the 30-day window", async () => {
    const { wrapper } = await renderAt("/recent/@NASA", { "/api/recent/@NASA": { status: 200, body: recent } });
    expect(text(wrapper.find(".panel__strip"))).toContain("30 DAYS");
    expect(wrapper.find(".back-link").attributes("href")).toBe("/recent");
  });

  it("shows idle tiles when nothing was streamed in the window", async () => {
    const empty: RecentLive = { ...recent, totalSeconds: 0, count: 0, longest: null };
    const { wrapper } = await renderAt("/recent/@NASA", { "/api/recent/@NASA": { status: 200, body: empty } });
    expect(wrapper.findAll('.counter[aria-hidden="true"] .tile')).toHaveLength(3);
  });
});

describe("footer", () => {
  it("credits the original oshi-series project", async () => {
    const { wrapper } = await renderAt("/", twitchOff);
    const footer = wrapper.find("footer");

    expect(text(footer)).toContain("改寫自 starknows/oshi-series");
    expect(footer.find('a[href="https://github.com/starknows/oshi-series"]').exists()).toBe(true);
  });

  // The YouTube API terms require both links.
  it.each([
    ["YouTube 服務條款", "https://www.youtube.com/t/terms"],
    ["Google 隱私權政策", "https://policies.google.com/privacy"],
  ])("keeps the %s link, opening in a new tab", async (label, href) => {
    const { wrapper } = await renderAt("/", twitchOff);
    const link = wrapper.find("footer").find(`a[href="${href}"]`);

    expect(link.exists()).toBe(true);
    expect(link.text()).toBe(label);
    expect(link.attributes("target")).toBe("_blank");
    expect(link.attributes("rel")).toBe("noopener noreferrer");
  });
});

describe("routing", () => {
  it.each([["/last"], ["/last/"], ["/nowhere"]])("sends %s back home", async (path) => {
    const { router } = await renderAt(path, twitchOff);
    expect(router.currentRoute.value.path).toBe("/");
  });

  it("accepts /recent/ with a trailing slash as the recent home", async () => {
    const { wrapper } = await renderAt("/recent/", twitchOff);
    expect(wrapper.find("h1").text()).toBe("你推最近開了多久？");
  });
});
