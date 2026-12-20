import type { Platform } from "../shared/accounts";
import type { Channel, Donation } from "../shared/api";
import { PLATFORMS } from "./platforms";
import type { LinkItem } from "./types";

export function followLink(platform: Platform, account: string, channel: Channel): LinkItem {
  const ui = PLATFORMS[platform];
  return { label: ui.follow, href: ui.followUrl(account, channel.url), icon: "follow" };
}

export function streamLink(url: string, live: boolean): LinkItem {
  return live
    ? { label: "前往直播", href: url, icon: "play", accent: true }
    : { label: "上一場直播", href: url, icon: "stream" };
}

export const DONATION_NAMES: Record<Donation["provider"], string> = { ecpay: "綠界", deer: "DeerDonate" };

/** Every donation key is "贊助主播"; with two of them, a note under it names the service. */
export function donationLinks(donations: Donation[]): LinkItem[] {
  const named = donations.length > 1;
  return donations.map((d) => ({
    label: "贊助主播",
    href: d.url,
    icon: "donate",
    ...(named && { note: DONATION_NAMES[d.provider] }),
  }));
}
