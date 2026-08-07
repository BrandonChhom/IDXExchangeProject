// idx-internship/frontend/src/components/PropertyMap.test.js

import { render, screen } from "@testing-library/react";
import PropertyMap from "./PropertyMap";

describe("PropertyMap", () => {
  test("renders nothing when coordinates are missing", () => {
    const { container } = render(
      <PropertyMap latitude={undefined} longitude={undefined} address="123 Main St" />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  test("renders nothing when only one coordinate is present", () => {
    const { container } = render(
      <PropertyMap latitude={34.05} longitude={null} address="123 Main St" />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  test("renders nothing for the (0, 0) placeholder pair", () => {
    const { container } = render(
      <PropertyMap latitude={0} longitude={0} address="123 Main St" />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  test("renders nothing for non-numeric coordinate strings", () => {
    const { container } = render(
      <PropertyMap latitude="abc" longitude="-117.9" address="123 Main St" />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  test("renders the map iframe and a Get Directions link for valid coordinates", () => {
    render(
      <PropertyMap latitude={33.998682} longitude={-117.969599} address="2003 Lynbrook Ave" />,
    );

    const iframe = screen.getByTitle("Map showing 2003 Lynbrook Ave");
    expect(iframe).toHaveAttribute(
      "src",
      expect.stringContaining("q=33.998682,-117.969599"),
    );

    const directionsLink = screen.getByRole("link", { name: "Get Directions" });
    expect(directionsLink).toHaveAttribute(
      "href",
      "https://www.google.com/maps/dir/?api=1&destination=33.998682,-117.969599",
    );
    expect(directionsLink).toHaveAttribute("target", "_blank");
    expect(directionsLink).toHaveAttribute("rel", "noopener noreferrer");
  });
});
