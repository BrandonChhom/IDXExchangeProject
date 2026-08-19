// idx-internship/frontend/src/components/SiteHeader.js

import { NavLink } from "react-router-dom";
import { useFavorites } from "../hooks/useFavorites";
import "./SiteHeader.css";

function SiteHeader() {
  const { favoriteCount } = useFavorites();

  return (
    <header className="site-header">
      <nav className="site-header__nav" aria-label="Main">
        {/* NavLink rather than Link so the current section can be styled;
            `end` stops "/" from matching every nested route */}
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            isActive ? "site-header__link site-header__link--active" : "site-header__link"
          }
        >
          Listings
        </NavLink>

        <NavLink
          to="/favorites"
          className={({ isActive }) =>
            isActive ? "site-header__link site-header__link--active" : "site-header__link"
          }
        >
          Favorites{" "}
          {/* the count lives in the accessible name too, so it is announced
              rather than being purely visual */}
          <span className="site-header__badge" aria-hidden="true">
            {favoriteCount}
          </span>
          <span className="site-header__visually-hidden">
            ({favoriteCount} saved)
          </span>
        </NavLink>
      </nav>
    </header>
  );
}

export default SiteHeader;
