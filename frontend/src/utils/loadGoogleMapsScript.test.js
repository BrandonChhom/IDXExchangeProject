// idx-internship/frontend/src/utils/loadGoogleMapsScript.test.js

import { loadGoogleMapsScript, __resetGoogleMapsScriptForTests } from "./loadGoogleMapsScript";

const ORIGINAL_ENV = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;

function clearInjectedScripts() {
  document
    .querySelectorAll('script[src*="maps.googleapis.com"]')
    .forEach((script) => script.remove());
}

beforeEach(() => {
  __resetGoogleMapsScriptForTests();
  clearInjectedScripts();
  delete window.google;
});

afterEach(() => {
  process.env.REACT_APP_GOOGLE_MAPS_API_KEY = ORIGINAL_ENV;
  clearInjectedScripts();
  delete window.google;
});

describe("loadGoogleMapsScript", () => {
  test("resolves immediately if window.google.maps already exists", async () => {
    const existingMaps = { Map: class {} };
    window.google = { maps: existingMaps };

    const result = await loadGoogleMapsScript();

    expect(result).toBe(existingMaps);
    // no script should have been injected - it was already loaded
    expect(document.querySelector('script[src*="maps.googleapis.com"]')).toBeNull();
  });

  test("rejects when no API key is configured", async () => {
    delete process.env.REACT_APP_GOOGLE_MAPS_API_KEY;

    await expect(loadGoogleMapsScript()).rejects.toThrow(
      "Google Maps API key is not configured",
    );
  });

  test("injects a script tag containing the configured key", async () => {
    process.env.REACT_APP_GOOGLE_MAPS_API_KEY = "test-key-123";

    const promise = loadGoogleMapsScript();
    const script = document.querySelector('script[src*="maps.googleapis.com"]');

    expect(script).not.toBeNull();
    expect(script.src).toContain("key=test-key-123");

    // simulate the script finishing its load
    window.google = { maps: { Map: class {} } };
    script.onload();

    await expect(promise).resolves.toBe(window.google.maps);
  });

  test("memoizes - a second call does not inject a second script", async () => {
    process.env.REACT_APP_GOOGLE_MAPS_API_KEY = "test-key-123";

    const firstPromise = loadGoogleMapsScript();
    const secondPromise = loadGoogleMapsScript();

    expect(document.querySelectorAll('script[src*="maps.googleapis.com"]')).toHaveLength(1);

    window.google = { maps: { Map: class {} } };
    document.querySelector('script[src*="maps.googleapis.com"]').onload();

    const [first, second] = await Promise.all([firstPromise, secondPromise]);
    expect(first).toBe(second);
  });

  test("rejects on script error and allows a later retry", async () => {
    process.env.REACT_APP_GOOGLE_MAPS_API_KEY = "test-key-123";

    const firstPromise = loadGoogleMapsScript();
    document.querySelector('script[src*="maps.googleapis.com"]').onerror();

    await expect(firstPromise).rejects.toThrow("Failed to load the Google Maps script.");

    // the memo was cleared on failure, so a retry injects a fresh script
    // rather than returning the same rejected promise forever
    const retryPromise = loadGoogleMapsScript();
    const retryScript = document.querySelectorAll('script[src*="maps.googleapis.com"]')[1];
    expect(retryScript).toBeDefined();

    window.google = { maps: { Map: class {} } };
    retryScript.onload();
    await expect(retryPromise).resolves.toBe(window.google.maps);
  });
});
