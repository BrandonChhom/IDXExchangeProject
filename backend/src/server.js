// idx-internship/backend/src/server.js

import app from "./app.js";
import config from "./config.js";

app.listen(config.port, () => {
  console.log(`server is running on http://localhost:${config.port}`);
});
