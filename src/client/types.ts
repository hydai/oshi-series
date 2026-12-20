/** One key of a panel's key strip: a page elsewhere, opened in a new tab. */
export interface LinkItem {
  label: string;
  href: string;
  icon: IconName;
  /** A small line under the label, to tell apart keys that share it. */
  note?: string;
  /** The red key: the way to a live stream. */
  accent?: boolean;
}

/** The pictures AppIcon can draw. */
export type IconName = "follow" | "stream" | "play" | "donate" | "back" | "external";

/** One tile of the big counter, e.g. "04" "時" "HRS". */
export interface CounterPart {
  value: string;
  unit: string;
  /** The English label under the unit. CSS draws it; it is not part of the page text. */
  caption: string;
}
