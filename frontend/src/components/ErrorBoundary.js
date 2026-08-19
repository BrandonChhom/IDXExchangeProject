// idx-internship/frontend/src/components/ErrorBoundary.js

import { Component } from "react";
import "./ErrorBoundary.css";

// Has to be a class: getDerivedStateFromError/componentDidCatch have no hook
// equivalent, so this is the one place in the app that is not a function
// component.
//
// This catches errors thrown while *rendering* a child (a bad property
// shape, an undefined field being read, a crash inside a third-party
// component). It deliberately does NOT replace the API error handling in
// ListingsPage/PropertyDetailPage: React error boundaries never see errors
// from event handlers, timers, or rejected promises, which is where failed
// fetches surface. Those still need their own try/catch and error state.
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  // runs during the render phase - only allowed to compute new state, which
  // is why the logging lives in componentDidCatch instead
  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // the technical detail goes to the console (and would go to a real error
    // reporting service in production) rather than on screen: a stack trace
    // means nothing to a user and can leak internal structure
    console.error("Uncaught render error:", error, errorInfo?.componentStack);
  }

  // lets the user retry without a full page reload - remounting the subtree
  // is enough when the failure was caused by transient data
  handleRetry = () => {
    this.setState({ hasError: false });
  };

  handleReload = () => {
    window.location.assign("/");
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary" role="alert">
          <h1 className="error-boundary__title">Something went wrong</h1>
          <p className="error-boundary__message">
            This part of the page failed to load. Your saved properties are safe.
          </p>
          <div className="error-boundary__actions">
            <button
              type="button"
              className="error-boundary__button"
              onClick={this.handleRetry}
            >
              Try again
            </button>
            <button
              type="button"
              className="error-boundary__button error-boundary__button--secondary"
              onClick={this.handleReload}
            >
              Back to listings
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
