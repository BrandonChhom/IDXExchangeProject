// idx-internship/backend/src/server.js

// this file basically turns backend on
// aka starts backend


// imports
import app from "./app.js";
import config from "./config.js";

// Begins accepting requests loaded and validated in config.js
app.listen(config.port, () => {
  console.log(`server is running on http://localhost:${config.port}`);
});
