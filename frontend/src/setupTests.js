// idx-internship/frontend/src/setupTests.js

// adds jest-dom matchers like toBeInTheDocument() / toHaveValue() to Jest
import "@testing-library/jest-dom";

// jsdom doesn't implement matchMedia at all - useMediaQuery (and anything
// that renders it, like ListingsPage) would throw immediately without this.
// Defaults to "no match" so tests get the narrow-viewport behavior (map
// panel hidden) unless a test explicitly overrides it.
if (typeof window.matchMedia !== "function") {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  });
}
