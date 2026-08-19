// idx-internship/frontend/src/pages/FavoritesPage.js

import { Link } from "react-router-dom";
import PropertyCard from "../components/PropertyCard";
import { useFavorites } from "../hooks/useFavorites";
import { formatNumber } from "../utils/formatters";
import "./FavoritesPage.css";

function FavoritesPage() {
  // reads the same provider the cards write to, so unfavoriting a card here
  // removes it from this list on the same render - there is no second copy
  // of the state to keep in sync and nothing to re-fetch
  const { favorites, favoriteCount } = useFavorites();

  return (
    <main className="favorites-page">
      <h1 className="favorites-page__title">Saved Properties</h1>

      {favoriteCount === 0 ? (
        <div className="favorites-page__empty">
          <p className="favorites-page__empty-title">You have not saved any properties yet.</p>
          <p className="favorites-page__empty-hint">
            Tap the heart on any listing to save it here.
          </p>
          <Link to="/" className="favorites-page__empty-link">
            Browse listings
          </Link>
        </div>
      ) : (
        <>
          <p className="favorites-page__count">
            {formatNumber(favoriteCount)}{" "}
            {favoriteCount === 1 ? "saved property" : "saved properties"}
          </p>

          {/* the same PropertyCard the listings grid uses - favorited cards
              render from the stored snapshot, so the heart, navigation and
              carousel all behave identically here */}
          <div className="favorites-page__grid">
            {favorites.map((property) => (
              <PropertyCard key={property.L_ListingID} property={property} />
            ))}
          </div>
        </>
      )}
    </main>
  );
}

export default FavoritesPage;
