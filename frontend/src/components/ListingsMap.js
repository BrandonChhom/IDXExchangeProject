// idx-internship/frontend/src/components/ListingsMap.js

import { useEffect, useRef, useState } from "react";
import { loadGoogleMapsScript } from "../utils/loadGoogleMapsScript";
import "./ListingsMap.css";

// this dataset is CA-only (confirmed in Week 8) - centering near LA is a
// reasonable default before any markers exist
const DEFAULT_CENTER = { lat: 34.05, lng: -118.24 };
const DEFAULT_ZOOM = 9;

function isValidCoordinate(value) {
  if (value === null || value === undefined || value === "") return false;
  return Number.isFinite(Number(value));
}

// same "Null Island" defensive check as PropertyMap.js on the detail page
function hasLocation(property) {
  const lat = property.LMD_MP_Latitude;
  const lng = property.LMD_MP_Longitude;
  return (
    isValidCoordinate(lat) &&
    isValidCoordinate(lng) &&
    !(Number(lat) === 0 && Number(lng) === 0)
  );
}

// a small colored circle rather than Google's default red pin, so the map
// matches the app's palette. Bigger and darker when this listing is the
// active one (hovered card or the most recently clicked pin).
function buildMarkerIcon(maps, isActive) {
  const size = isActive ? 22 : 14;
  const fill = isActive ? "#a9553b" : "#c46b4f";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="${fill}" stroke="#ffffff" stroke-width="3"/></svg>`;

  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: new maps.Size(size, size),
    anchor: new maps.Point(size / 2, size / 2),
  };
}

// one pin per listing on the current page. Controlled by `activeId` from the
// parent so the map and the card grid always agree on which listing is
// highlighted - hovering a card lights up its pin, and clicking a pin is
// reported back via onPinClick so the parent can scroll to and highlight the
// matching card.
function ListingsMap({ properties, activeId, onPinClick }) {
  const containerRef = useRef(null);
  const mapsRef = useRef(null); // the google.maps namespace, once loaded
  const mapRef = useRef(null);
  const markersRef = useRef({}); // listingId -> marker instance
  const onPinClickRef = useRef(onPinClick);
  onPinClickRef.current = onPinClick;

  const [status, setStatus] = useState("loading"); // "loading" | "ready" | "error"

  // create the map instance once
  useEffect(() => {
    let cancelled = false;

    loadGoogleMapsScript()
      .then((maps) => {
        if (cancelled || !containerRef.current) return;

        mapsRef.current = maps;
        mapRef.current = new maps.Map(containerRef.current, {
          center: DEFAULT_CENTER,
          zoom: DEFAULT_ZOOM,
          disableDefaultUI: true,
          zoomControl: true,
          clickableIcons: false,
        });
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // rebuild markers whenever the current page's results change. Deliberately
  // does NOT depend on activeId or onPinClick: activeId is handled by the
  // separate effect below (icon swaps only, no bounds refit), and
  // onPinClickRef.current is always read fresh inside the click listener, so
  // neither needs to trigger a full marker rebuild - which would otherwise
  // re-fit the map's zoom/bounds on every hover.
  useEffect(() => {
    if (status !== "ready") return;

    const maps = mapsRef.current;
    const map = mapRef.current;

    Object.values(markersRef.current).forEach((marker) => marker.setMap(null));
    markersRef.current = {};

    const locatable = properties.filter(hasLocation);

    if (locatable.length === 0) {
      map.setCenter(DEFAULT_CENTER);
      map.setZoom(DEFAULT_ZOOM);
      return;
    }

    const bounds = new maps.LatLngBounds();

    locatable.forEach((property) => {
      const id = property.L_ListingID;
      const position = {
        lat: Number(property.LMD_MP_Latitude),
        lng: Number(property.LMD_MP_Longitude),
      };

      const marker = new maps.Marker({
        map,
        position,
        icon: buildMarkerIcon(maps, String(id) === String(activeId)),
        title: property.L_Address || "Property",
      });

      marker.addListener("click", () => onPinClickRef.current(id));

      markersRef.current[id] = marker;
      bounds.extend(position);
    });

    if (locatable.length === 1) {
      map.setCenter(bounds.getCenter());
      map.setZoom(14);
    } else {
      map.fitBounds(bounds, 48);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, properties]);

  // keep marker icons in sync with the active listing without touching
  // bounds/zoom or recreating any marker
  useEffect(() => {
    if (status !== "ready") return;

    const maps = mapsRef.current;
    Object.entries(markersRef.current).forEach(([id, marker]) => {
      marker.setIcon(buildMarkerIcon(maps, id === String(activeId)));
    });
  }, [activeId, status]);

  return (
    <div className="listings-map">
      <div ref={containerRef} className="listings-map__canvas" />
      {status === "loading" && <div className="listings-map__overlay">Loading map…</div>}
      {status === "error" && <div className="listings-map__overlay">Map unavailable</div>}
    </div>
  );
}

export default ListingsMap;
