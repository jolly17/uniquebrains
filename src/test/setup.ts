import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// storage always reads back empty
const storage = {
  getItem: vi.fn(() => null),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
  length: 0,
  key: vi.fn(() => null),
};
Object.defineProperty(window, "localStorage", { value: storage, writable: true });
Object.defineProperty(window, "sessionStorage", { value: storage, writable: true });

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});

globalThis.IntersectionObserver = class {
  root = null;
  rootMargin = "";
  thresholds = [];
  disconnect() {}
  observe() {}
  takeRecords() {
    return [];
  }
  unobserve() {}
} as unknown as typeof IntersectionObserver;

// everyone is in the middle of the US
Object.defineProperty(navigator, "geolocation", {
  value: {
    getCurrentPosition: (success: PositionCallback) =>
      success({
        coords: { latitude: 39.8283, longitude: -98.5795, accuracy: 100 },
      } as GeolocationPosition),
    watchPosition: () => {},
    clearWatch: () => {},
  },
});
