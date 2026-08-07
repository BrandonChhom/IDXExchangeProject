// idx-internship/frontend/src/components/Lightbox.js

import { useEffect, useRef } from "react";
import "./Lightbox.css";

// controlled by its parent (PropertyImageGallery): currentIndex/onNavigate
// live outside this component so the gallery's active thumbnail stays in
// sync with whatever photo the lightbox is showing. Assumes photos.length
// > 0 - the gallery never opens the lightbox when there are no photos.
function Lightbox({ photos, currentIndex, onNavigate, onClose }) {
  const contentRef = useRef(null);

  function goToPrev() {
    onNavigate((currentIndex - 1 + photos.length) % photos.length);
  }

  function goToNext() {
    onNavigate((currentIndex + 1) % photos.length);
  }

  // Escape (and arrow-key) support has to be a `document` listener, not a
  // React onKeyDown prop on the modal itself. onKeyDown only fires when the
  // key event happens on (or bubbles up through) that specific element -
  // but opening this modal via a click never moves keyboard focus into it,
  // so focus is still wherever it was before (often <body>), and a keydown
  // handler placed on the modal would simply never see the Escape press.
  // Listening on `document` catches the key regardless of what currently
  // has focus.
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
      } else if (event.key === "ArrowLeft") {
        goToPrev();
      } else if (event.key === "ArrowRight") {
        goToNext();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    // without this cleanup, closing the lightbox would leave the listener
    // attached to `document` forever - it would keep responding to Escape/
    // arrow keys even with nothing on screen, and reopening the lightbox
    // would stack a second listener on top of the first
    return () => document.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, photos.length]);

  // move keyboard focus into the modal when it opens (so Tab doesn't keep
  // cycling through the page underneath it), and restore focus to whatever
  // was focused before on close (the gallery's main-image button)
  useEffect(() => {
    const previouslyFocused = document.activeElement;
    contentRef.current?.focus();
    return () => previouslyFocused?.focus?.();
  }, []);

  return (
    // clicking the backdrop closes the lightbox - this is the "click
    // outside" requirement
    <div className="lightbox" onClick={onClose} role="presentation">
      <div
        className="lightbox__content"
        // stopPropagation here is the same bubbling concept as the carousel
        // arrows: without it, a click anywhere inside the content area
        // (the image, the arrows, the close button) would bubble up to the
        // backdrop's onClick above and close the lightbox on every click,
        // not just clicks genuinely outside the image
        onClick={(event) => event.stopPropagation()}
        ref={contentRef}
        tabIndex={-1}
      >
        <button
          type="button"
          className="lightbox__close"
          onClick={onClose}
          aria-label="Close"
        >
          ×
        </button>

        {photos.length > 1 && (
          <button
            type="button"
            className="lightbox__arrow lightbox__arrow--prev"
            onClick={goToPrev}
            aria-label="Previous photo"
          >
            ‹
          </button>
        )}

        <img
          src={photos[currentIndex]}
          alt={`${currentIndex + 1} of ${photos.length}`}
          className="lightbox__image"
        />

        {photos.length > 1 && (
          <button
            type="button"
            className="lightbox__arrow lightbox__arrow--next"
            onClick={goToNext}
            aria-label="Next photo"
          >
            ›
          </button>
        )}

        <span className="lightbox__counter">
          {currentIndex + 1} / {photos.length}
        </span>
      </div>
    </div>
  );
}

export default Lightbox;
