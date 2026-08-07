// idx-internship/frontend/src/components/Pagination.js

import "./Pagination.css";

const ELLIPSIS = "ellipsis";

// how many page numbers to show on each side of the current page
const SIBLING_COUNT = 1;

function range(start, end) {
  const length = end - start + 1;
  return Array.from({ length }, (_, index) => start + index);
}

// builds the sequence of page numbers/ellipses to render, e.g.
// [1, "ellipsis", 4, 5, 6, "ellipsis", 24]. Page 1 and the final page are
// always kept, and the final page can never collapse into page 1.
function buildPageItems(currentPage, totalPages) {
  // first, last, current, one sibling on each side, and room for both
  // ellipses before we bother collapsing anything
  const totalNumbersShown = SIBLING_COUNT * 2 + 5;

  if (totalPages <= totalNumbersShown) {
    return range(1, totalPages);
  }

  const leftSibling = Math.max(currentPage - SIBLING_COUNT, 1);
  const rightSibling = Math.min(currentPage + SIBLING_COUNT, totalPages);

  const showLeftEllipsis = leftSibling > 2;
  const showRightEllipsis = rightSibling < totalPages - 1;

  if (!showLeftEllipsis && showRightEllipsis) {
    const leftItemCount = 3 + SIBLING_COUNT * 2;
    return [...range(1, leftItemCount), ELLIPSIS, totalPages];
  }

  if (showLeftEllipsis && !showRightEllipsis) {
    const rightItemCount = 3 + SIBLING_COUNT * 2;
    return [1, ELLIPSIS, ...range(totalPages - rightItemCount + 1, totalPages)];
  }

  return [1, ELLIPSIS, ...range(leftSibling, rightSibling), ELLIPSIS, totalPages];
}

function Pagination({ currentPage, totalPages, onPageChange }) {
  if (totalPages <= 1) {
    return null;
  }

  const pageItems = buildPageItems(currentPage, totalPages);

  return (
    <nav className="pagination" aria-label="Pagination">
      <button
        type="button"
        className="pagination__nav"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        aria-label="Previous page"
      >
        Previous
      </button>

      <ul className="pagination__pages">
        {pageItems.map((item, index) =>
          item === ELLIPSIS ? (
            <li
              key={`ellipsis-${index}`}
              className="pagination__ellipsis"
              aria-hidden="true"
            >
              …
            </li>
          ) : (
            <li key={item}>
              <button
                type="button"
                className={
                  item === currentPage
                    ? "pagination__page pagination__page--active"
                    : "pagination__page"
                }
                onClick={() => onPageChange(item)}
                aria-label={`Page ${item}`}
                aria-current={item === currentPage ? "page" : undefined}
              >
                {item}
              </button>
            </li>
          ),
        )}
      </ul>

      <button
        type="button"
        className="pagination__nav"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        aria-label="Next page"
      >
        Next
      </button>
    </nav>
  );
}

export default Pagination;
