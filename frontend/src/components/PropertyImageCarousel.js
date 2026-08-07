// idx-internship/frontend/src/components/PropertyImageCarousel.js

import { useEffect, useState } from "react";
import "./PropertyImageCarousel.css";

// photos: array of already-parsed photo URLs (see utils/parsePhotos) - this
// component doesn't know or care about the raw L_Photos shape
function PropertyImageCarousel({ photos, alt }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);

  // a newly-shown photo hasn't failed yet - don't carry a previous photo's
  // broken-image state into one that might load fine
  useEffect(() => {
    setImageFailed(false);
  }, [currentIndex]);

  if (photos.length === 0) {
    return (
      <div className="property-image-carousel">
        <div className="property-image-carousel__placeholder">No photo available</div>
      </div>
    );
  }

  const currentPhoto = photos[currentIndex];
  const hasMultiplePhotos = photos.length > 1;

  // stopPropagation is required here: PropertyCard puts its own "navigate to
  // the detail page" onClick on a parent element that this carousel renders
  // inside. A click always bubbles up from the element it started on to
  // every ancestor's onClick in turn - without stopping it here, clicking
  // Next would run this handler AND then keep bubbling into the card's
  // handler, navigating away the instant someone tries to page through photos
  function handlePrev(event) {
    event.stopPropagation();
    setCurrentIndex((index) => (index - 1 + photos.length) % photos.length);
  }

  function handleNext(event) {
    event.stopPropagation();
    setCurrentIndex((index) => (index + 1) % photos.length);
  }

  return (
    <div className="property-image-carousel">
      {imageFailed ? (
        <div className="property-image-carousel__placeholder">No photo available</div>
      ) : (
        <img
          key={currentPhoto}
          src={currentPhoto}
          alt={alt || "Property"}
          className="property-image-carousel__image"
          onError={() => setImageFailed(true)}
        />
      )}

      {hasMultiplePhotos && (
        <>
          <button
            type="button"
            className="property-image-carousel__arrow property-image-carousel__arrow--prev"
            onClick={handlePrev}
            aria-label="Previous photo"
          >
            ‹
          </button>
          <button
            type="button"
            className="property-image-carousel__arrow property-image-carousel__arrow--next"
            onClick={handleNext}
            aria-label="Next photo"
          >
            ›
          </button>
        </>
      )}

      <span className="property-image-carousel__counter">
        {currentIndex + 1} / {photos.length}
      </span>
    </div>
  );
}

export default PropertyImageCarousel;
