import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import indexHtml from "../../index.html?raw";
import { applyTheme, chooseTheme, currentTheme, savedTheme, startTheme, systemTheme } from "../../src/client/theme";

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
  it("reads only a saved classic, light or dark", () => {
    expect(savedTheme()).toBeNull();
    localStorage.setItem("theme", "dark");
    expect(savedTheme()).toBe("dark");
    localStorage.setItem("theme", "classic");
    expect(savedTheme()).toBe("classic");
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
    applyTheme("classic");
    expect(html.dataset.theme).toBe("classic");
    expect(themeColor()).toBe("#ffffff");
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
    chooseTheme("light");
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
    chooseTheme("classic");
    expect(html.dataset.theme).toBe("classic");
    system.set(false);
    system.set(true);
    expect(html.dataset.theme).toBe("classic");
  });

  it("still switches when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    stop = startTheme();
    chooseTheme("dark");
    expect(currentTheme.value).toBe("dark");
    expect(html.dataset.theme).toBe("dark");
  });

  it("shows and remembers the theme the visitor chooses", () => {
    stop = startTheme();
    chooseTheme("classic");
    expect(currentTheme.value).toBe("classic");
    expect(html.dataset.theme).toBe("classic");
    expect(themeColor()).toBe("#ffffff");
    expect(localStorage.getItem("theme")).toBe("classic");
  });

  it("remembers the theme already on screen when the visitor chooses it", () => {
    const system = fakeSystem(true);
    stop = startTheme();
    chooseTheme("dark");
    expect(localStorage.getItem("theme")).toBe("dark");
    system.set(false);
    expect(html.dataset.theme).toBe("dark");
  });

  it("keeps a saved classic theme when the system changes", () => {
    const system = fakeSystem(true);
    localStorage.setItem("theme", "classic");
    stop = startTheme();
    expect(html.dataset.theme).toBe("classic");
    system.set(false);
    expect(html.dataset.theme).toBe("classic");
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

  it("paints a saved classic theme although the system is dark", () => {
    fakeSystem(true);
    localStorage.setItem("theme", "classic");
    run();
    expect(html.dataset.theme).toBe("classic");
    expect(themeColor()).toBe("#ffffff");
  });

  it("ignores a saved value that is not a theme", () => {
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
