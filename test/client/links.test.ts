import { describe, expect, it } from "vitest";
import { donationLinks, streamLink } from "../../src/client/links";
import { DEER, ECPAY } from "./fixtures";

describe("links", () => {
  it("names the donation services only when there are two", () => {
    expect(donationLinks([ECPAY])).toEqual([{ label: "贊助主播", href: ECPAY.url, icon: "donate" }]);
    expect(donationLinks([ECPAY, DEER]).map((l) => l.note)).toEqual(["綠界", "DeerDonate"]);
  });

  it("words the stream key by whether it is live", () => {
    expect(streamLink("https://www.youtube.com/watch?v=now1", true)).toEqual({
      label: "前往直播",
      href: "https://www.youtube.com/watch?v=now1",
      icon: "play",
      accent: true,
    });
    expect(streamLink("https://www.youtube.com/watch?v=abc123", false)).toEqual({
      label: "上一場直播",
      href: "https://www.youtube.com/watch?v=abc123",
      icon: "stream",
    });
  });
});
