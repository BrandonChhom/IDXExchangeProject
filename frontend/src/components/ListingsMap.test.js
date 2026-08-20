// idx-internship/frontend/src/components/ListingsMap.test.js

import { render, screen, waitFor } from "@testing-library/react";
import ListingsMap from "./ListingsMap";
import { loadGoogleMapsScript } from "../utils/loadGoogleMapsScript";

// the real Google Maps script can't run in jsdom, so the loader is mocked
// with a fake `maps` namespace that records everything it's asked to do -
// this lets the tests assert on marker creation/removal/icons/clicks
// without ever touching a real map or making a network request
jest.mock("../utils/loadGoogleMapsScript");

let createdMarkers;

class FakeMarker {
  constructor(options) {
    this.options = options;
    this.setMap = jest.fn();
    this.setIcon = jest.fn((icon) => {
      this.options.icon = icon;
    });
    this._listeners = {};
    this.addListener = jest.fn((event, handler) => {
      this._listeners[event] = handler;
    });
    createdMarkers.push(this);
  }

  trigger(event) {
    this._listeners[event]?.();
  }
}

function createFakeMaps() {
  return {
    Map: class {
      constructor(container, options) {
        this.container = container;
        this.options = options;
        this.setCenter = jest.fn();
        this.setZoom = jest.fn();
        this.fitBounds = jest.fn();
      }
    },
    Marker: FakeMarker,
    LatLngBounds: class {
      constructor() {
        this.points = [];
      }
      extend(point) {
        this.points.push(point);
      }
      getCenter() {
        return this.points[0];
      }
    },
    Size: class {
      constructor(width, height) {
        this.width = width;
        this.height = height;
      }
    },
    Point: class {
      constructor(x, y) {
        this.x = x;
        this.y = y;
      }
    },
  };
}

const propertyA = {
  L_ListingID: "1",
  L_Address: "1 A St",
  LMD_MP_Latitude: 34.05,
  LMD_MP_Longitude: -118.25,
};

const propertyB = {
  L_ListingID: "2",
  L_Address: "2 B St",
  LMD_MP_Latitude: 34.1,
  LMD_MP_Longitude: -118.3,
};

// missing, and the (0,0) "Null Island" sentinel - same defensive cases as
// PropertyMap.js on the detail page
const propertyNoCoords = {
  L_ListingID: "3",
  L_Address: "3 C St",
  LMD_MP_Latitude: null,
  LMD_MP_Longitude: null,
};

const propertyZeroZero = {
  L_ListingID: "4",
  L_Address: "4 D St",
  LMD_MP_Latitude: 0,
  LMD_MP_Longitude: 0,
};

beforeEach(() => {
  createdMarkers = [];
  jest.clearAllMocks();
});

describe("ListingsMap", () => {
  test("shows a loading state before the script resolves", () => {
    loadGoogleMapsScript.mockReturnValue(new Promise(() => {})); // never resolves

    render(<ListingsMap properties={[]} activeId={null} onPinClick={jest.fn()} />);

    expect(screen.getByText("Loading map…")).toBeInTheDocument();
  });

  test("shows an unavailable message if the script fails to load", async () => {
    loadGoogleMapsScript.mockRejectedValue(new Error("no key configured"));

    render(<ListingsMap properties={[]} activeId={null} onPinClick={jest.fn()} />);

    expect(await screen.findByText("Map unavailable")).toBeInTheDocument();
  });

  test("creates one marker per property with valid coordinates, skipping the rest", async () => {
    loadGoogleMapsScript.mockResolvedValue(createFakeMaps());

    render(
      <ListingsMap
        properties={[propertyA, propertyB, propertyNoCoords, propertyZeroZero]}
        activeId={null}
        onPinClick={jest.fn()}
      />,
    );

    await waitFor(() => expect(createdMarkers).toHaveLength(2));
    expect(createdMarkers.map((marker) => marker.options.title)).toEqual([
      "1 A St",
      "2 B St",
    ]);
  });

  test("clicking a marker calls onPinClick with that listing's id", async () => {
    loadGoogleMapsScript.mockResolvedValue(createFakeMaps());
    const onPinClick = jest.fn();

    render(<ListingsMap properties={[propertyA]} activeId={null} onPinClick={onPinClick} />);

    await waitFor(() => expect(createdMarkers).toHaveLength(1));
    createdMarkers[0].trigger("click");

    expect(onPinClick).toHaveBeenCalledWith("1");
  });

  test("gives only the active listing's marker the larger, darker icon", async () => {
    loadGoogleMapsScript.mockResolvedValue(createFakeMaps());
    // held stable across the rerender on purpose - this is how ListingsPage
    // actually uses it (properties only change on a new fetch, never just
    // because the user hovered a card), and it's what proves the icon-sync
    // effect swaps icons in place instead of rebuilding every marker
    const properties = [propertyA, propertyB];

    const { rerender } = render(
      <ListingsMap properties={properties} activeId={null} onPinClick={jest.fn()} />,
    );

    await waitFor(() => expect(createdMarkers).toHaveLength(2));
    const [markerA, markerB] = createdMarkers;

    // neither is active yet - both get the default (small, lighter) icon
    expect(markerA.options.icon.url).toContain("c46b4f");
    expect(markerB.options.icon.url).toContain("c46b4f");

    rerender(<ListingsMap properties={properties} activeId="1" onPinClick={jest.fn()} />);

    await waitFor(() => expect(markerA.setIcon).toHaveBeenCalled());
    // same two marker instances the whole time - no rebuild happened
    expect(createdMarkers).toHaveLength(2);
    expect(markerA.setMap).not.toHaveBeenCalled();
    expect(markerA.options.icon.url).toContain("a9553b"); // active
    expect(markerB.options.icon.url).toContain("c46b4f"); // unchanged
  });

  test("removes old markers when the properties list changes", async () => {
    loadGoogleMapsScript.mockResolvedValue(createFakeMaps());

    const { rerender } = render(
      <ListingsMap properties={[propertyA]} activeId={null} onPinClick={jest.fn()} />,
    );

    await waitFor(() => expect(createdMarkers).toHaveLength(1));
    const oldMarker = createdMarkers[0];

    rerender(<ListingsMap properties={[propertyB]} activeId={null} onPinClick={jest.fn()} />);

    await waitFor(() => expect(createdMarkers).toHaveLength(2));
    expect(oldMarker.setMap).toHaveBeenCalledWith(null);
  });

  test("does not crash when no property in the list has usable coordinates", async () => {
    loadGoogleMapsScript.mockResolvedValue(createFakeMaps());

    render(
      <ListingsMap
        properties={[propertyNoCoords, propertyZeroZero]}
        activeId={null}
        onPinClick={jest.fn()}
      />,
    );

    await waitFor(() => expect(screen.queryByText("Loading map…")).not.toBeInTheDocument());
    expect(createdMarkers).toHaveLength(0);
    expect(screen.queryByText("Map unavailable")).not.toBeInTheDocument();
  });
});
