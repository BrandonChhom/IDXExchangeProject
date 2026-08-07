// idx-internship/frontend/src/components/PropertyImageGallery.js

import { useState } from "react";
import Lightbox from "./Lightbox";
import "./PropertyImageGallery.css";

// photos: array of already-parsed photo URLs (see utils/parsePhotos)
function PropertyImageGallery({ photos, alt }) {
  // activeIndex is owned here (not inside Lightbox) so the thumbnail strip
  // and the lightbox always agree on which photo is "current" - browsing
  // forward inside the lightbox and then closing it leaves the same photo
  // highlighted in the thumbnail strip
  const [activeIndex, setActiveIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  if (photos.length === 0) {
    return (
      <div className="property-image-gallery">
        <div className="property-image-gallery__placeholder">No photos available</div>
      </div>
    );
  }

  return (
    <div className="property-image-gallery">
      <button
        type="button"
        className="property-image-gallery__main-button"
        onClick={() => setIsLightboxOpen(true)}
        aria-label="Open photo in fullscreen"
      >
        <img
          src={photos[activeIndex]}
          alt={alt || "Property"}
          className="property-image-gallery__main-image"
        />
      </button>

      {photos.length > 1 && (
        <div className="property-image-gallery__thumbnails">
          {photos.map((photo, index) => (
            <button
              key={photo}
              type="button"
              className={
                index === activeIndex
                  ? "property-image-gallery__thumbnail property-image-gallery__thumbnail--active"
                  : "property-image-gallery__thumbnail"
              }
              onClick={() => setActiveIndex(index)}
              aria-label={`View photo ${index + 1} of ${photos.length}`}
              aria-current={index === activeIndex ? "true" : undefined}
            >
              <img src={photo} alt="" className="property-image-gallery__thumbnail-image" />
            </button>
          ))}
        </div>
      )}

      {isLightboxOpen && (
        <Lightbox
          photos={photos}
          currentIndex={activeIndex}
          onNavigate={setActiveIndex}
          onClose={() => setIsLightboxOpen(false)}
        />
      )}
    </div>
  );
}

export default PropertyImageGallery;
