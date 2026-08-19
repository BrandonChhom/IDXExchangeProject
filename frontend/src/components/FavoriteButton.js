// idx-internship/frontend/src/components/FavoriteButton.js

import { useFavorites } from "../hooks/useFavorites";
import "./FavoriteButton.css";

// inline SVG rather than an icon dependency: the only difference between the
// two states is fill vs stroke, so one path covers both
function HeartIcon({ filled }) {
  return (
    <svg
      className="favorite-button__icon"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      // decorative: the button already carries an accessible name, so the
      // icon must not be announced separately
      aria-hidden="true"
      focusable="false"
    >
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1L12 21l7.7-7.7 1.1-1a5.5 5.5 0 0 0 0-7.8z" />
    </svg>
  );
}

function FavoriteButton({ property }) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const favorited = isFavorite(property.L_ListingID);

  function handleClick(event) {
    // PropertyCard's wrapper has its own onClick that navigates to the detail
    // page. A click here would bubble straight up into it, so the user would
    // be thrown onto another page every time they favorited something. Same
    // reasoning as the carousel arrows.
    event.stopPropagation();
    toggleFavorite(property);
  }

  function handleKeyDown(event) {
    // the card also handles Enter/Space (it is a role="link" div), so those
    // keys have to be stopped here too or favoriting via the keyboard would
    // navigate as well
    if (event.key === "Enter" || event.key === " ") {
      event.stopPropagation();
    }
  }

  const label = favorited
    ? `Remove ${property.L_Address || "this property"} from favorites`
    : `Add ${property.L_Address || "this property"} to favorites`;

  return (
    <button
      type="button"
      className={
        favorited ? "favorite-button favorite-button--active" : "favorite-button"
      }
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      aria-label={label}
      // communicates the toggle state to screen readers, which a purely
      // visual filled/empty heart does not
      aria-pressed={favorited}
      title={favorited ? "Remove from favorites" : "Add to favorites"}
    >
      <HeartIcon filled={favorited} />
    </button>
  );
}

export default FavoriteButton;
