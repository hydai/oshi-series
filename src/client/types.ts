/** One "label → link" row, the way oshi.tw lists its links. */
export interface LinkItem {
  label: string;
  text: string;
  /** A page elsewhere, opened in a new tab. */
  href?: string;
  /** A page on this site. */
  to?: string;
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
