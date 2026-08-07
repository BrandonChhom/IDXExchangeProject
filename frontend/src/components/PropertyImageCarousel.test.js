// idx-internship/frontend/src/components/PropertyImageCarousel.test.js

import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PropertyImageCarousel from "./PropertyImageCarousel";

describe("PropertyImageCarousel", () => {
  test("shows a placeholder and no arrows/counter with zero photos", () => {
    render(<PropertyImageCarousel photos={[]} alt="Test" />);

    expect(screen.getByText("No photo available")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Next photo" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Previous photo" })).not.toBeInTheDocument();
  });

  test("shows the image and a 1 / 1 counter but no arrows with a single photo", () => {
    render(
      <PropertyImageCarousel photos={["https://example.com/only.jpg"]} alt="Test" />,
    );

    expect(screen.getByRole("img")).toHaveAttribute("src", "https://example.com/only.jpg");
    expect(screen.getByText("1 / 1")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Next photo" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Previous photo" })).not.toBeInTheDocument();
  });

  test("Next/Previous cycle through multiple photos and update the counter", async () => {
    const user = userEvent.setup();
    const photos = [
      "https://example.com/a.jpg",
      "https://example.com/b.jpg",
      "https://example.com/c.jpg",
    ];
    render(<PropertyImageCarousel photos={photos} alt="Test" />);

    expect(screen.getByRole("img")).toHaveAttribute("src", photos[0]);
    expect(screen.getByText("1 / 3")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next photo" }));
    expect(screen.getByRole("img")).toHaveAttribute("src", photos[1]);
    expect(screen.getByText("2 / 3")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Previous photo" }));
    expect(screen.getByRole("img")).toHaveAttribute("src", photos[0]);
    expect(screen.getByText("1 / 3")).toBeInTheDocument();
  });

  test("wraps around at both ends instead of getting stuck", async () => {
    const user = userEvent.setup();
    const photos = ["https://example.com/a.jpg", "https://example.com/b.jpg"];
    render(<PropertyImageCarousel photos={photos} alt="Test" />);

    // Previous from the first photo should wrap to the last
    await user.click(screen.getByRole("button", { name: "Previous photo" }));
    expect(screen.getByRole("img")).toHaveAttribute("src", photos[1]);
    expect(screen.getByText("2 / 2")).toBeInTheDocument();

    // Next from the last photo should wrap back to the first
    await user.click(screen.getByRole("button", { name: "Next photo" }));
    expect(screen.getByRole("img")).toHaveAttribute("src", photos[0]);
    expect(screen.getByText("1 / 2")).toBeInTheDocument();
  });

  test("arrow clicks do not bubble up to a parent's click handler", async () => {
    const user = userEvent.setup();
    const handleParentClick = jest.fn();
    const photos = ["https://example.com/a.jpg", "https://example.com/b.jpg"];

    render(
      // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
      <div onClick={handleParentClick}>
        <PropertyImageCarousel photos={photos} alt="Test" />
      </div>,
    );

    await user.click(screen.getByRole("button", { name: "Next photo" }));
    expect(handleParentClick).not.toHaveBeenCalled();

    // clicking the photo itself (not an arrow) SHOULD still bubble up -
    // only the arrows are meant to swallow the click
    await user.click(screen.getByRole("img"));
    expect(handleParentClick).toHaveBeenCalledTimes(1);
  });

  test("falls back to the placeholder if the current photo fails to load", () => {
    render(<PropertyImageCarousel photos={["https://example.com/broken.jpg"]} alt="Test" />);

    fireEvent.error(screen.getByRole("img"));

    expect(screen.getByText("No photo available")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
