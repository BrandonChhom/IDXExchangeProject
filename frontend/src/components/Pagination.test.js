// idx-internship/frontend/src/components/Pagination.test.js

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Pagination from "./Pagination";

// pulls out just the numbered page buttons (not Previous/Next) as an array
// of numbers, in the order they appear on screen
function getPageNumbers() {
  return screen
    .getAllByRole("button")
    .map((button) => button.getAttribute("aria-label"))
    .filter((label) => label && label.startsWith("Page "))
    .map((label) => Number(label.replace("Page ", "")));
}

describe("Pagination", () => {
  test("renders nothing when there are 0 or 1 pages", () => {
    const { container: zeroPages } = render(
      <Pagination currentPage={1} totalPages={0} onPageChange={jest.fn()} />,
    );
    expect(zeroPages).toBeEmptyDOMElement();

    const { container: onePage } = render(
      <Pagination currentPage={1} totalPages={1} onPageChange={jest.fn()} />,
    );
    expect(onePage).toBeEmptyDOMElement();
  });

  test("Previous is disabled on the first page", () => {
    render(<Pagination currentPage={1} totalPages={5} onPageChange={jest.fn()} />);
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next page" })).not.toBeDisabled();
  });

  test("Next is disabled on the final page", () => {
    render(<Pagination currentPage={5} totalPages={5} onPageChange={jest.fn()} />);
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Previous page" })).not.toBeDisabled();
  });

  test("Previous calls onPageChange with currentPage - 1", async () => {
    const user = userEvent.setup();
    const onPageChange = jest.fn();
    render(<Pagination currentPage={3} totalPages={5} onPageChange={onPageChange} />);

    await user.click(screen.getByRole("button", { name: "Previous page" }));

    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  test("Next calls onPageChange with currentPage + 1", async () => {
    const user = userEvent.setup();
    const onPageChange = jest.fn();
    render(<Pagination currentPage={3} totalPages={5} onPageChange={onPageChange} />);

    await user.click(screen.getByRole("button", { name: "Next page" }));

    expect(onPageChange).toHaveBeenCalledWith(4);
  });

  test("clicking a page number calls onPageChange with that page", async () => {
    const user = userEvent.setup();
    const onPageChange = jest.fn();
    render(<Pagination currentPage={1} totalPages={5} onPageChange={onPageChange} />);

    await user.click(screen.getByRole("button", { name: "Page 4" }));

    expect(onPageChange).toHaveBeenCalledWith(4);
  });

  test("indicates the current page with aria-current", () => {
    render(<Pagination currentPage={3} totalPages={5} onPageChange={jest.fn()} />);

    expect(screen.getByRole("button", { name: "Page 3" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("button", { name: "Page 2" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  test("renders every page with no ellipsis when the page count is small", () => {
    render(<Pagination currentPage={1} totalPages={5} onPageChange={jest.fn()} />);

    expect(getPageNumbers()).toEqual([1, 2, 3, 4, 5]);
    expect(screen.queryByText("…")).not.toBeInTheDocument();
  });

  test("a page near the beginning shows only the ending ellipsis", () => {
    render(<Pagination currentPage={2} totalPages={24} onPageChange={jest.fn()} />);

    expect(getPageNumbers()).toEqual([1, 2, 3, 4, 5, 24]);
    expect(screen.getAllByText("…")).toHaveLength(1);
  });

  test("a middle page shows both ellipses", () => {
    render(<Pagination currentPage={5} totalPages={24} onPageChange={jest.fn()} />);

    expect(getPageNumbers()).toEqual([1, 4, 5, 6, 24]);
    expect(screen.getAllByText("…")).toHaveLength(2);
  });

  test("a page near the end shows only the beginning ellipsis", () => {
    render(<Pagination currentPage={22} totalPages={24} onPageChange={jest.fn()} />);

    expect(getPageNumbers()).toEqual([1, 20, 21, 22, 23, 24]);
    expect(screen.getAllByText("…")).toHaveLength(1);
  });

  test("no page number is ever duplicated, across a range of positions", () => {
    const totalPages = 24;

    for (let currentPage = 1; currentPage <= totalPages; currentPage += 1) {
      const { unmount } = render(
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={jest.fn()}
        />,
      );

      const pageNumbers = getPageNumbers();
      expect(new Set(pageNumbers).size).toBe(pageNumbers.length);

      unmount();
    }
  });

  test("the debug-challenge regression: the last page is never duplicated or replaced by page 1", () => {
    // this is the exact shape of the reported bug: near the beginning of a
    // long list, the final page number rendered as "1" again instead of the
    // real last page (e.g. "1 ... 2 3 4 ... 1" instead of "1 2 3 4 5 ... 24")
    render(<Pagination currentPage={3} totalPages={24} onPageChange={jest.fn()} />);

    const pageNumbers = getPageNumbers();

    expect(pageNumbers[pageNumbers.length - 1]).toBe(24);
    expect(pageNumbers.filter((page) => page === 1)).toHaveLength(1);
    expect(new Set(pageNumbers).size).toBe(pageNumbers.length);
  });
});
