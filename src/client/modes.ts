export type Mode = "last" | "recent";

export const MODES: Record<Mode, { title: string; home: string; tab: string }> = {
  last: { title: "你推多久沒開台了？", home: "/", tab: "多久沒開台" },
  recent: { title: "你推最近開了多久？", home: "/recent", tab: "最近開了多久" },
};
