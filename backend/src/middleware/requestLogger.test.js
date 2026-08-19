// idx-internship/backend/src/middleware/requestLogger.test.js

import { jest } from "@jest/globals";
import express from "express";
import request from "supertest";
import requestLogger from "./requestLogger.js";

// a throwaway app with routes for each status code we care about, so the
// logger is exercised the same way it is in production (real res "finish"
// events) rather than by calling it directly with fakes
function buildApp() {
  const app = express();
  app.use(requestLogger);

  app.get("/ok", (request_, response) => response.status(200).json({ ok: true }));
  app.get("/bad", (request_, response) =>
    response.status(400).json({ error: "bad request" }),
  );
  app.get("/boom", () => {
    throw new Error("kaboom");
  });

  return app;
}

let logSpy;

beforeEach(() => {
  logSpy = jest.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  logSpy.mockRestore();
});

// "GET /ok 200 1.2ms" -> { method, url, status, duration }
function parseLogLine(line) {
  const match = line.match(/^(\S+) (\S+) (\d{3}) ([\d.]+)ms$/);
  if (!match) return null;

  return {
    method: match[1],
    url: match[2],
    status: Number(match[3]),
    durationMs: Number(match[4]),
  };
}

describe("requestLogger", () => {
  test("logs method, url, status and duration for a successful request", async () => {
    await request(buildApp()).get("/ok");

    expect(logSpy).toHaveBeenCalledTimes(1);
    const logged = parseLogLine(logSpy.mock.calls[0][0]);

    expect(logged).not.toBeNull();
    expect(logged.method).toBe("GET");
    expect(logged.url).toBe("/ok");
    expect(logged.status).toBe(200);
    expect(Number.isFinite(logged.durationMs)).toBe(true);
    expect(logged.durationMs).toBeGreaterThanOrEqual(0);
  });

  test("includes the full url with its query string", async () => {
    await request(buildApp()).get("/ok?city=Portland&sortBy=price");

    const logged = parseLogLine(logSpy.mock.calls[0][0]);

    expect(logged.url).toBe("/ok?city=Portland&sortBy=price");
  });

  test("logs 400 responses with a duration", async () => {
    await request(buildApp()).get("/bad");

    const logged = parseLogLine(logSpy.mock.calls[0][0]);

    expect(logged.status).toBe(400);
    expect(Number.isFinite(logged.durationMs)).toBe(true);
  });

  test("logs 404 responses with a duration", async () => {
    // no route matches, so Express's default handler answers - the logger
    // must still fire because it listens on the response, not the route
    await request(buildApp()).get("/does-not-exist");

    const logged = parseLogLine(logSpy.mock.calls[0][0]);

    expect(logged.status).toBe(404);
    expect(Number.isFinite(logged.durationMs)).toBe(true);
  });

  test("logs 500 responses with a duration", async () => {
    // Express prints the stack trace of the thrown error; silence it so the
    // test output stays readable
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

    await request(buildApp()).get("/boom");

    const logged = parseLogLine(logSpy.mock.calls[0][0]);

    expect(logged.status).toBe(500);
    expect(Number.isFinite(logged.durationMs)).toBe(true);

    errorSpy.mockRestore();
  });

  test("measures elapsed time rather than reporting a constant", async () => {
    const app = express();
    app.use(requestLogger);
    app.get("/slow", async (request_, response) => {
      await new Promise((resolve) => setTimeout(resolve, 40));
      response.status(200).json({ ok: true });
    });

    await request(app).get("/slow");

    const logged = parseLogLine(logSpy.mock.calls[0][0]);

    // proves the timer is read on "finish" and not right after next(),
    // which would report ~0ms for an async handler
    expect(logged.durationMs).toBeGreaterThan(30);
  });
});
