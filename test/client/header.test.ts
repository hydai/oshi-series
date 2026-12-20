import { flushPromises } from "@vue/test-utils";
import { afterEach, expect, it, vi } from "vitest";
import { showOnPage } from "../../src/client/page-state";
import type { LastLive, RecentLive } from "../../src/shared/api";
import { ended, live, NASA, recent, twitchOff } from "./fixtures";
import { renderAt } from "./render";

const tabs = (wrapper: Awaited<ReturnType<typeof renderAt>>["wrapper"]) =>
  wrapper.findAll(".tabs a").map((a) => [a.text(), a.attributes("href"), a.attributes("aria-current") ?? null]);

type Wrapper = Awaited<ReturnType<typeof renderAt>>["wrapper"];
const themeButtons = (wrapper: Wrapper) => wrapper.findAll('[role="group"][aria-label="主題"] button');
const pressed = (wrapper: Wrapper) => themeButtons(wrapper).map((b) => [b.text(), b.attributes("aria-pressed")]);

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  document.body.innerHTML = "";
});

it("links the two home pages from home", async () => {
  const { wrapper } = await renderAt("/", twitchOff);
  expect(tabs(wrapper)).toEqual([["多久沒開台", "/", "page"], ["最近開了多久", "/recent", null]]);
});

it("keeps the account when switching modes on an answer", async () => {
  const { wrapper } = await renderAt("/last/@NASA", { "/api/last/@NASA": { status: 200, body: ended } });
  expect(tabs(wrapper)).toEqual([["多久沒開台", "/last/@NASA", "page"], ["最近開了多久", "/recent/@NASA", null]]);
});

it("keeps the account when switching modes on a live answer", async () => {
  const { wrapper } = await renderAt("/last/@NASA", { ...twitchOff, "/api/last/@NASA": { status: 200, body: live } });
  expect(tabs(wrapper)[1]).toEqual(["最近開了多久", "/recent/@NASA", null]);
});

it("keeps the account while the answer is on its way", async () => {
  const { wrapper } = await renderAt("/last/@SLOW", () => new Promise<Response>(() => {}));
  expect(tabs(wrapper)[1]).toEqual(["最近開了多久", "/recent/@SLOW", null]);
});

it("uses the lowercase Twitch login in the other tab", async () => {
  const twitch: RecentLive = { ...recent, platform: "twitch", channel: { name: "推しTW", url: "https://www.twitch.tv/oshi_tw" } };
  const { wrapper } = await renderAt("/recent/Oshi_TW", { "/api/recent/oshi_tw": { status: 200, body: twitch } });
  expect(tabs(wrapper)[0]).toEqual(["多久沒開台", "/last/oshi_tw", null]);
});

it("sends the other tab home after a failure, and back after a new answer", async () => {
  const { wrapper, router } = await renderAt("/last/@BAD", {
    "/api/last/@BAD": { status: 404, body: { error: "not_found" } },
    "/api/last/@NASA": { status: 200, body: ended },
  });
  expect(tabs(wrapper)[1]).toEqual(["最近開了多久", "/recent", null]);
  await router.push("/last/@NASA");
  await flushPromises();
  expect(tabs(wrapper)[1]).toEqual(["最近開了多久", "/recent/@NASA", null]);
});

it("lights the lamp only while a live stream is on the page", async () => {
  const { wrapper, router } = await renderAt("/last/@NASA", { ...twitchOff, "/api/last/@NASA": { status: 200, body: live } });
  expect(wrapper.find(".lamp").attributes("data-on")).toBe("true");
  await router.push("/");
  await flushPromises();
  expect(wrapper.find(".lamp").attributes("data-on")).toBe("false");
});

it("offers classic, light and dark, with the theme on screen pressed", async () => {
  const { wrapper } = await renderAt("/", twitchOff);
  expect(pressed(wrapper)).toEqual([["經典", "false"], ["淺色", "true"], ["深色", "false"]]);
  expect(wrapper.find('[role="switch"]').exists()).toBe(false);
});

it("switches to the theme clicked and remembers it", async () => {
  const { wrapper } = await renderAt("/", twitchOff);
  await themeButtons(wrapper)[0]?.trigger("click");
  expect(pressed(wrapper)).toEqual([["經典", "true"], ["淺色", "false"], ["深色", "false"]]);
  expect(document.documentElement.dataset.theme).toBe("classic");
  expect(localStorage.getItem("theme")).toBe("classic");
  await themeButtons(wrapper)[2]?.trigger("click");
  expect(document.documentElement.dataset.theme).toBe("dark");
  expect(localStorage.getItem("theme")).toBe("dark");
});

it("keeps the lamp, the tab and the title when the visitor clicks the tab they are already on", async () => {
  const { wrapper } = await renderAt("/last/@NASA", { ...twitchOff, "/api/last/@NASA": { status: 200, body: live } });
  await wrapper.find('.tabs a[aria-current="page"]').trigger("click");
  await flushPromises();
  expect(wrapper.find(".lamp").attributes("data-on")).toBe("true");
  expect(document.title).toBe("NASA｜你推多久沒開台了？");
});

it("keeps the other tab at home when the visitor clicks the tab they are already on after a failure", async () => {
  const { wrapper } = await renderAt("/last/@BAD", { "/api/last/@BAD": { status: 404, body: { error: "not_found" } } });
  await wrapper.find('.tabs a[aria-current="page"]').trigger("click");
  await flushPromises();
  expect(tabs(wrapper)[1]).toEqual(["最近開了多久", "/recent", null]);
});

it("sends the other tab home when a recent lookup fails", async () => {
  const { wrapper } = await renderAt("/recent/@BAD", { "/api/recent/@BAD": { status: 404, body: { error: "not_found" } } });
  expect(tabs(wrapper)[0]).toEqual(["多久沒開台", "/", null]);
});

it("sends the other tab home when the account on /last is malformed", async () => {
  const { wrapper } = await renderAt("/last/NASA!");
  expect(tabs(wrapper)[1]).toEqual(["最近開了多久", "/recent", null]);
});

it("sends the other tab home when the account on /recent is malformed", async () => {
  const { wrapper } = await renderAt("/recent/NASA!");
  expect(tabs(wrapper)[0]).toEqual(["多久沒開台", "/", null]);
});

const none: LastLive = { status: "none", platform: "youtube", channel: NASA, donations: [] };

it.each([
  ["a stream that has ended", ended],
  ["a channel that has never streamed", none],
])("leaves the lamp dark for %s", async (_answer, body) => {
  const { wrapper } = await renderAt("/last/@NASA", { "/api/last/@NASA": { status: 200, body } });
  expect(wrapper.find(".lamp").attributes("data-on")).toBe("false");
});

it("leaves the lamp dark on a failure page", async () => {
  const { wrapper } = await renderAt("/last/@NASA", { "/api/last/@NASA": { status: 404, body: { error: "not_found" } } });
  expect(wrapper.find(".lamp").attributes("data-on")).toBe("false");
});

it("ignores what any page but the one on show reports", async () => {
  const { wrapper } = await renderAt("/last/@NASA", { "/api/last/@NASA": { status: 200, body: ended } });
  showOnPage("/last/@OLD", { live: true, failed: true });
  await flushPromises();
  expect(wrapper.find(".lamp").attributes("data-on")).toBe("false");
  expect(tabs(wrapper)[1]).toEqual(["最近開了多久", "/recent/@NASA", null]);
});

it("follows the system's theme while the app is mounted, and stops once it is unmounted", async () => {
  const listeners = new Set<() => void>();
  const query = {
    matches: false,
    addEventListener: (_type: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_type: string, fn: () => void) => listeners.delete(fn),
  };
  vi.stubGlobal("matchMedia", () => query);
  const { wrapper } = await renderAt("/", twitchOff);
  const systemIsDark = (dark: boolean) => {
    query.matches = dark;
    listeners.forEach((fn) => fn());
  };

  systemIsDark(true);
  expect(document.documentElement.dataset.theme).toBe("dark");
  wrapper.unmount();
  systemIsDark(false);
  expect(document.documentElement.dataset.theme).toBe("dark");
});
