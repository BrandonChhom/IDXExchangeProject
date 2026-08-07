// idx-internship/frontend/src/components/Lightbox.test.js

import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Lightbox from "./Lightbox";

const photos = [
  "https://example.com/a.jpg",
  "https://example.com/b.jpg",
  "https://example.com/c.jpg",
];

describe("Lightbox", () => {
  test("displays the photo at currentIndex", () => {
    render(
      <Lightbox photos={photos} currentIndex={1} onNavigate={jest.fn()} onClose={jest.fn()} />,
    );

    expect(screen.getByRole("img")).toHaveAttribute("src", photos[1]);
    expect(screen.getByText("2 / 3")).toBeInTheDocument();
  });

  test("hides prev/next arrows when there is only one photo", () => {
    render(
      <Lightbox
        photos={[photos[0]]}
        currentIndex={0}
        onNavigate={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(screen.queryByRole("button", { name: "Previous photo" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Next photo" })).not.toBeInTheDocument();
  });

  test("Previous/Next call onNavigate with the correct wrapped index", async () => {
    const user = userEvent.setup();
    const onNavigate = jest.fn();
    render(
      <Lightbox
        photos={photos}
        currentIndex={0}
        onNavigate={onNavigate}
        onClose={jest.fn()}
      />,
    );

    // Previous from index 0 should wrap to the last photo
    await user.click(screen.getByRole("button", { name: "Previous photo" }));
    expect(onNavigate).toHaveBeenLastCalledWith(2);

    await user.click(screen.getByRole("button", { name: "Next photo" }));
    expect(onNavigate).toHaveBeenLastCalledWith(1);
  });

  test("closes when clicking the backdrop, but not when clicking the image", async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    render(
      <Lightbox photos={photos} currentIndex={0} onNavigate={jest.fn()} onClose={onClose} />,
    );

    await user.click(screen.getByRole("img"));
    expect(onClose).not.toHaveBeenCalled();

    // click the backdrop itself - role="presentation" is the outermost div
    await user.click(screen.getByRole("presentation"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test("the close button calls onClose", async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    render(
      <Lightbox photos={photos} currentIndex={0} onNavigate={jest.fn()} onClose={onClose} />,
    );

    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test("Escape closes the lightbox even though focus never moved to a button", () => {
    const onClose = jest.fn();
    render(
      <Lightbox photos={photos} currentIndex={0} onNavigate={jest.fn()} onClose={onClose} />,
    );

    // deliberately do NOT click/focus anything first - this is exactly the
    // real-world case (lightbox opened via a click, focus is elsewhere)
    fireEvent.keyDown(document, { key: "Escape" });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test("ArrowLeft/ArrowRight navigate via document-level keydown", () => {
    const onNavigate = jest.fn();
    render(
      <Lightbox photos={photos} currentIndex={1} onNavigate={onNavigate} onClose={jest.fn()} />,
    );

    fireEvent.keyDown(document, { key: "ArrowRight" });
    expect(onNavigate).toHaveBeenLastCalledWith(2);

    fireEvent.keyDown(document, { key: "ArrowLeft" });
    expect(onNavigate).toHaveBeenLastCalledWith(0);
  });

  test("removes its keydown listener on unmount (no stale-listener leak)", () => {
    const onClose = jest.fn();
    const { unmount } = render(
      <Lightbox photos={photos} currentIndex={0} onNavigate={jest.fn()} onClose={onClose} />,
    );

    unmount();
    fireEvent.keyDown(document, { key: "Escape" });

    expect(onClose).not.toHaveBeenCalled();
  });
});
