// idx-internship/frontend/src/App.js

import { BrowserRouter, Routes, Route } from "react-router-dom";
import ListingsPage from "./pages/ListingsPage";
import PropertyDetailPage from "./pages/PropertyDetailPage";
import FavoritesPage from "./pages/FavoritesPage";
import SiteHeader from "./components/SiteHeader";
import ErrorBoundary from "./components/ErrorBoundary";
import { FavoritesProvider } from "./hooks/useFavorites";

function App() {
  return (
    // Provider outside the Router so favorites survive navigation between
    // routes without being remounted and re-read from storage each time.
    <FavoritesProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <SiteHeader />

        {/* The boundary wraps the routed pages but not the header, so a crash
            inside a page still leaves the user with working navigation to get
            out of it. Placing it inside the Router also means "Try again"
            re-renders the current route rather than the whole app. */}
        <ErrorBoundary>
          <Routes>
            <Route path="/" element={<ListingsPage />} />
            <Route path="/property/:id" element={<PropertyDetailPage />} />
            <Route path="/favorites" element={<FavoritesPage />} />
          </Routes>
        </ErrorBoundary>
      </BrowserRouter>
    </FavoritesProvider>
  );
}

export default App;
