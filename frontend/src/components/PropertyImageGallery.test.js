// idx-internship/frontend/src/components/PropertyImageGallery.test.js

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PropertyImageGallery from "./PropertyImageGallery";

const photos = [
  "https://example.com/a.jpg",
  "https://example.com/b.jpg",
  "https://example.com/c.jpg",
];

function getMainImage() {
  return screen.getByRole("button", { name: "Open photo in fullscreen" }).querySelector("img");
}

describe("PropertyImageGallery", () => {
  test("shows a placeholder and no button with zero photos", () => {
    render(<PropertyImageGallery photos={[]} alt="Test" />);

    expect(screen.getByText("No photos available")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Open photo in fullscreen" }),
    ).not.toBeInTheDocument();
  });

  test("shows the first photo as the main image and hides thumbnails for a single photo", () => {
    render(<PropertyImageGallery photos={[photos[0]]} alt="Test" />);

    expect(getMainImage()).toHaveAttribute("src", photos[0]);
    expect(screen.queryByRole("button", { name: /View photo/ })).not.toBeInTheDocument();
  });

  test("renders a thumbnail per photo, and clicking one changes the main image", async () => {
    const user = userEvent.setup();
    render(<PropertyImageGallery photos={photos} alt="Test" />);

    expect(getMainImage()).toHaveAttribute("src", photos[0]);
    expect(screen.getAllByRole("button", { name: /View photo/ })).toHaveLength(3);

    await user.click(screen.getByRole("button", { name: "View photo 3 of 3" }));

    expect(getMainImage()).toHaveAttribute("src", photos[2]);
    expect(screen.getByRole("button", { name: "View photo 3 of 3" })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  test("clicking the main image opens the lightbox on the active photo", async () => {
    const user = userEvent.setup();
    render(<PropertyImageGallery photos={photos} alt="Test" />);

    await user.click(screen.getByRole("button", { name: "View photo 2 of 3" }));
    await user.click(screen.getByRole("button", { name: "Open photo in fullscreen" }));

    expect(screen.getByText("2 / 3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });

  test("closing the lightbox after navigating inside it leaves the gallery on the same photo", async () => {
    const user = userEvent.setup();
    render(<PropertyImageGallery photos={photos} alt="Test" />);

    await user.click(screen.getByRole("button", { name: "Open photo in fullscreen" }));
    await user.click(screen.getByRole("button", { name: "Next photo" }));
    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
    expect(getMainImage()).toHaveAttribute("src", photos[1]);
    expect(screen.getByRole("button", { name: "View photo 2 of 3" })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });
});
