// idx-internship/frontend/src/utils/loadGoogleMapsScript.js

// The listings map needs a pin per property, which the Google Maps *Embed*
// API (an iframe, one marker only) can't do - PropertyMap.js uses that for
// the single-property detail page, but a multi-pin map needs the actual
// Maps JavaScript API. That API isn't published as an ES module, so there's
// no "import" for it - it's loaded the same way plain HTML pages always
// have, via a <script> tag that attaches `window.google.maps` once it runs.
// This is still not an npm package; it's just how Google ships this API.

let scriptPromise = null;

// memoized so multiple components (or a remount, e.g. React StrictMode's
// double-invoke in development) share one script tag and one load instead
// of injecting it again each time
export function loadGoogleMapsScript() {
  if (scriptPromise) {
    return scriptPromise;
  }

  if (window.google?.maps) {
    scriptPromise = Promise.resolve(window.google.maps);
    return scriptPromise;
  }

  const apiKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return Promise.reject(
      new Error("Google Maps API key is not configured (REACT_APP_GOOGLE_MAPS_API_KEY)."),
    );
  }

  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&loading=async`;
    script.async = true;

    script.onload = () => {
      if (window.google?.maps) {
        resolve(window.google.maps);
      } else {
        reject(new Error("Google Maps script loaded but window.google.maps is missing."));
      }
    };

    // a failed load must not permanently poison future attempts (e.g. a
    // transient network blip) - clear the memo so the next call retries
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Failed to load the Google Maps script."));
    };

    document.head.appendChild(script);
  });

  return scriptPromise;
}

// test-only: lets tests reset the module-level memo between cases
export function __resetGoogleMapsScriptForTests() {
  scriptPromise = null;
}
