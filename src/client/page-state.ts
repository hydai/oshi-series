import { reactive, readonly } from "vue";

// What the result page on show tells the header. It carries the page's own path, and the
// header believes the rest only while that is the current route's path: a page the visitor
// is leaving can then never light the lamp or send the other tab away for the next one.
const state = reactive({ path: "", live: false, failed: false });

export const pageState = readonly(state);

/** A result page reports what it shows; a field left out counts as false. */
export function showOnPage(path: string, shown: { live?: boolean; failed?: boolean }): void {
  state.path = path;
  state.live = shown.live ?? false;
  state.failed = shown.failed ?? false;
}

/** Every new page shows neither a live stream nor a failure until it says so. */
export function resetPageState(): void {
  showOnPage("", {});
}
