// idx-internship/frontend/src/components/ErrorBoundary.test.js

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ErrorBoundary from "./ErrorBoundary";

function Boom() {
  throw new Error("deliberate render crash");
}

function Fine() {
  return <p>Everything is fine</p>;
}

let errorSpy;

beforeEach(() => {
  // React always logs a caught render error to console.error, and jsdom
  // prints the stack too. Silencing keeps the output readable - the
  // boundary's own logging is asserted explicitly below rather than hidden.
  errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  errorSpy.mockRestore();
});

describe("ErrorBoundary", () => {
  test("renders its children when nothing throws", () => {
    render(
      <ErrorBoundary>
        <Fine />
      </ErrorBoundary>,
    );

    expect(screen.getByText("Everything is fine")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("shows the fallback UI when a child throws during render", () => {
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );

    // the whole point: a crashing child leaves a useful page, not a blank one
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
  });

  test("offers recovery actions in the fallback", () => {
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );

    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back to listings" })).toBeInTheDocument();
  });

  test("logs the technical detail without putting it on screen", () => {
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );

    const loggedOurMessage = errorSpy.mock.calls.some(
      (call) => call[0] === "Uncaught render error:",
    );

    expect(loggedOurMessage).toBe(true);
    // the message and stack are for the developer console, not the user
    expect(screen.queryByText(/deliberate render crash/)).not.toBeInTheDocument();
  });

  test("'Try again' re-renders the subtree and recovers once the child stops throwing", async () => {
    const user = userEvent.setup();

    // The throwing is driven by a flag the test flips, not by anything
    // inside the component. A "crash only on my first render" component
    // cannot be used here: React re-renders a component that threw one extra
    // time in development to build a better stack trace, so it would repair
    // itself before the boundary ever caught anything.
    let shouldThrow = true;

    function MaybeBoom() {
      if (shouldThrow) {
        throw new Error("deliberate render crash");
      }
      return <p>Recovered content</p>;
    }

    render(
      <ErrorBoundary>
        <MaybeBoom />
      </ErrorBoundary>,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();

    // simulate the underlying problem going away before the user retries
    shouldThrow = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(screen.getByText("Recovered content")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("keeps showing the fallback if the child still throws after a retry", async () => {
    const user = userEvent.setup();

    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );

    await user.click(screen.getByRole("button", { name: "Try again" }));

    // retrying a permanently broken child must not blank the page
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});
