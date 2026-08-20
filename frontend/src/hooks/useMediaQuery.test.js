// idx-internship/frontend/src/hooks/useMediaQuery.test.js

import { render, screen, act } from "@testing-library/react";
import { useMediaQuery } from "./useMediaQuery";

// a tiny fake matchMedia whose "matches" and change-listener firing are
// entirely controlled by the test, so behavior can be driven deterministically
function installFakeMatchMedia(initialMatches) {
  const listeners = new Set();
  let matches = initialMatches;

  window.matchMedia = jest.fn((query) => ({
    get matches() {
      return matches;
    },
    media: query,
    addEventListener: (event, handler) => {
      if (event === "change") listeners.add(handler);
    },
    removeEventListener: (event, handler) => {
      if (event === "change") listeners.delete(handler);
    },
  }));

  return {
    setMatches(next) {
      matches = next;
      listeners.forEach((handler) => handler({ matches: next }));
    },
    listenerCount: () => listeners.size,
  };
}

function Probe({ query }) {
  const matches = useMediaQuery(query);
  return <span data-testid="matches">{String(matches)}</span>;
}

const originalMatchMedia = window.matchMedia;

afterEach(() => {
  window.matchMedia = originalMatchMedia;
});

describe("useMediaQuery", () => {
  test("returns the initial match state", () => {
    installFakeMatchMedia(true);

    render(<Probe query="(min-width: 1440px)" />);

    expect(screen.getByTestId("matches")).toHaveTextContent("true");
  });

  test("returns false when the query does not initially match", () => {
    installFakeMatchMedia(false);

    render(<Probe query="(min-width: 1440px)" />);

    expect(screen.getByTestId("matches")).toHaveTextContent("false");
  });

  test("updates live when the viewport crosses the breakpoint", () => {
    const fakeMedia = installFakeMatchMedia(false);

    render(<Probe query="(min-width: 1440px)" />);
    expect(screen.getByTestId("matches")).toHaveTextContent("false");

    act(() => {
      fakeMedia.setMatches(true);
    });

    expect(screen.getByTestId("matches")).toHaveTextContent("true");
  });

  test("removes its change listener on unmount", () => {
    const fakeMedia = installFakeMatchMedia(false);

    const { unmount } = render(<Probe query="(min-width: 1440px)" />);
    expect(fakeMedia.listenerCount()).toBe(1);

    unmount();

    expect(fakeMedia.listenerCount()).toBe(0);
  });
});
