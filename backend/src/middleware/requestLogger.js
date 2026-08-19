// idx-internship/backend/src/middleware/requestLogger.js

// logs one line per request: method, url, response status and how long the
// request took, e.g.
//   GET /api/properties?city=Portland 200 14ms
//
// the timer is read on the response's "finish" event rather than after
// next(), because route handlers are async - next() returns long before the
// response is actually sent, so timing it there would report ~0ms. "finish"
// fires once the last byte of the response is handed to the OS, so the
// duration covers validation, the database round trip and serialization for
// every status code (200, 400, 404 and 500 alike).
const requestLogger = (request, response, next) => {
  // monotonic clock: unlike Date.now() this can't jump backwards if the
  // system clock is adjusted mid-request, which would otherwise produce
  // negative durations
  const startTime = process.hrtime.bigint();

  response.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - startTime) / 1e6;
    console.log(
      `${request.method} ${request.originalUrl} ${response.statusCode} ${durationMs.toFixed(1)}ms`,
    );
  });

  next();
};

export default requestLogger;
