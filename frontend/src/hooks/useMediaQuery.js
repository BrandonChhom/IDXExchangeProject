// idx-internship/frontend/src/hooks/useMediaQuery.js

import { useState, useEffect } from "react";

// tracks whether a media query currently matches, updating live as the
// viewport is resized. Used to gate the listings map to wide viewports only:
// the map loads a real Google Maps script and issues a billed API request,
// so it should never mount on a screen too narrow to show it usefully.
export function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);

  useEffect(() => {
    const mediaQueryList = window.matchMedia(query);

    function handleChange(event) {
      setMatches(event.matches);
    }

    // re-check immediately in case `query` itself changed between renders
    setMatches(mediaQueryList.matches);

    mediaQueryList.addEventListener("change", handleChange);
    return () => mediaQueryList.removeEventListener("change", handleChange);
  }, [query]);

  return matches;
}
