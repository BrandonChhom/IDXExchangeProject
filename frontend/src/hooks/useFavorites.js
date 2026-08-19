// idx-internship/frontend/src/hooks/useFavorites.js

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  readFavorites,
  writeFavorites,
  toFavoriteSnapshot,
} from "../utils/favoritesStorage";

// A context rather than a plain hook, because the favorite state has to be
// shared, not merely reusable. The components that read it are siblings
// scattered across the tree - every PropertyCard in the listings grid, every
// card on the favorites page, and the count in the site header. If each
// called a useState-based hook independently they would each own a separate
// copy, so favoriting a card would not update the header count or the same
// listing rendered elsewhere. One provider keeps a single source of truth.
const FavoritesContext = createContext(null);

export function FavoritesProvider({ children }) {
  // read synchronously on the first render so the correct hearts are painted
  // immediately - loading in an effect would flash every card as unfavorited
  const [favorites, setFavorites] = useState(readFavorites);

  // persist on change rather than inside each handler, so every mutation path
  // is saved by construction and no handler can forget to write
  useEffect(() => {
    writeFavorites(favorites);
  }, [favorites]);

  // a Set of ids keeps isFavorite O(1) for the whole grid instead of scanning
  // the array once per card
  const favoriteIds = useMemo(
    () => new Set(favorites.map((favorite) => String(favorite.L_ListingID))),
    [favorites],
  );

  const isFavorite = useCallback(
    (listingId) => favoriteIds.has(String(listingId)),
    [favoriteIds],
  );

  const addFavorite = useCallback((property) => {
    const snapshot = toFavoriteSnapshot(property);

    if (snapshot.L_ListingID === null || String(snapshot.L_ListingID).trim() === "") {
      return;
    }

    setFavorites((previous) => {
      // adding twice must not duplicate - two cards for the same listing can
      // exist on screen at once
      if (previous.some((f) => String(f.L_ListingID) === String(snapshot.L_ListingID))) {
        return previous;
      }
      return [...previous, snapshot];
    });
  }, []);

  const removeFavorite = useCallback((listingId) => {
    setFavorites((previous) =>
      previous.filter((f) => String(f.L_ListingID) !== String(listingId)),
    );
  }, []);

  const toggleFavorite = useCallback((property) => {
    const listingId = property?.L_ListingID;

    if (listingId === null || listingId === undefined || String(listingId).trim() === "") {
      return;
    }

    // derived from the previous state instead of the isFavorite closure, so
    // rapid double clicks can't both read the same stale value
    setFavorites((previous) => {
      const exists = previous.some((f) => String(f.L_ListingID) === String(listingId));

      if (exists) {
        return previous.filter((f) => String(f.L_ListingID) !== String(listingId));
      }

      return [...previous, toFavoriteSnapshot(property)];
    });
  }, []);

  const value = useMemo(
    () => ({
      favorites,
      favoriteCount: favorites.length,
      isFavorite,
      addFavorite,
      removeFavorite,
      toggleFavorite,
    }),
    [favorites, isFavorite, addFavorite, removeFavorite, toggleFavorite],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const context = useContext(FavoritesContext);

  // failing loudly beats silently rendering every heart as empty because a
  // provider was forgotten somewhere in the tree
  if (context === null) {
    throw new Error("useFavorites must be used within a FavoritesProvider");
  }

  return context;
}
