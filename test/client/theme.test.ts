import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import indexHtml from "../../index.html?raw";
import { applyTheme, currentTheme, savedTheme, startTheme, systemTheme, toggleTheme } from "../../src/client/theme";

/** A matchMedia stand-in whose dark preference the test can flip. */
function fakeSystem(dark: boolean) {
  const listeners = new Set<() => void>();
  const query = {
    matches: dark,
    addEventListener: (_type: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_type: string, fn: () => void) => listeners.delete(fn),
  };
  vi.stubGlobal("matchMedia", () => query);
  return {
    set(next: boolean) {
      query.matches = next;
      listeners.forEach((fn) => fn());
    },
  };
}

const html = document.documentElement;
const themeColor = () => document.querySelector('meta[name="theme-color"]')?.getAttribute("content");
let stop: (() => void) | undefined;

beforeEach(() => {
  document.head.innerHTML = '<meta name="theme-color" content="#F8F9FA">';
  delete html.dataset.theme;
  localStorage.clear();
});

afterEach(() => {
  stop?.();
  stop = undefined;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("theme", () => {
  it("reads only a saved light or dark", () => {
    expect(savedTheme()).toBeNull();
    localStorage.setItem("theme", "dark");
    expect(savedTheme()).toBe("dark");
    localStorage.setItem("theme", "blue");
    expect(savedTheme()).toBeNull();
  });

  it("treats blocked storage as no choice", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(savedTheme()).toBeNull();
  });

  it("uses the system's preference, or light without matchMedia", () => {
    expect(systemTheme()).toBe("light");
    fakeSystem(true);
    expect(systemTheme()).toBe("dark");
  });

  it("puts the theme on <html> and in theme-color", () => {
    applyTheme("dark");
    expect(currentTheme.value).toBe("dark");
    expect(html.dataset.theme).toBe("dark");
    expect(themeColor()).toBe("#121418");
    applyTheme("light");
    expect(themeColor()).toBe("#F8F9FA");
  });

  it("starts from the saved theme rather than the system's", () => {
    fakeSystem(false);
    localStorage.setItem("theme", "dark");
    stop = startTheme();
    expect(currentTheme.value).toBe("dark");
    expect(html.dataset.theme).toBe("dark");
  });

  it("follows the system while nothing is saved, until stopped", () => {
    const system = fakeSystem(false);
    stop = startTheme();
    system.set(true);
    expect(currentTheme.value).toBe("dark");
    expect(html.dataset.theme).toBe("dark");
    stop();
    system.set(false);
    expect(html.dataset.theme).toBe("dark");
  });

  it("keeps the visitor's pick when the system changes", () => {
    const system = fakeSystem(true);
    stop = startTheme();
    toggleTheme();
    expect(localStorage.getItem("theme")).toBe("light");
    system.set(false);
    system.set(true);
    expect(html.dataset.theme).toBe("light");
  });

  it("keeps the visitor's pick when the system changes, even with storage blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const system = fakeSystem(true);
    stop = startTheme();
    toggleTheme();
    expect(html.dataset.theme).toBe("light");
    system.set(false);
    system.set(true);
    expect(html.dataset.theme).toBe("light");
  });

  it("still switches when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    stop = startTheme();
    toggleTheme();
    expect(currentTheme.value).toBe("dark");
    expect(html.dataset.theme).toBe("dark");
  });
});

describe("index.html", () => {
  const inline = /<script>([\s\S]*?)<\/script>/.exec(indexHtml)?.[1] ?? "";
  const run = () => new Function(inline)();

  it("paints the saved theme before the app loads", () => {
    localStorage.setItem("theme", "dark");
    run();
    expect(html.dataset.theme).toBe("dark");
    expect(themeColor()).toBe("#121418");
  });

  it("falls back to the system's theme", () => {
    run();
    expect(html.dataset.theme).toBe("light");
    fakeSystem(true);
    run();
    expect(html.dataset.theme).toBe("dark");
  });

  it("paints a saved light theme although the system is dark", () => {
    fakeSystem(true);
    localStorage.setItem("theme", "light");
    run();
    expect(html.dataset.theme).toBe("light");
    expect(themeColor()).toBe("#F8F9FA");
  });

  it("ignores a saved value that is neither light nor dark", () => {
    fakeSystem(true);
    localStorage.setItem("theme", "blue");
    run();
    expect(html.dataset.theme).toBe("dark");
  });

  it("falls back to the system's theme without throwing when storage cannot be read", () => {
    fakeSystem(true);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(run).not.toThrow();
    expect(html.dataset.theme).toBe("dark");
    expect(themeColor()).toBe("#121418");
  });
});
