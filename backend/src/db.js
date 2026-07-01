// idx-internship/backend/src/db.js

import mysql from "mysql2/promise";
import config from "./config.js";

const pool = mysql.createPool({
  host: config.database.host,
  port: config.database.port,
  user: config.database.user,
  password: config.database.password,
  database: config.database.name,
  waitForConnections: true,
  connectionLimit: config.database.connectionLimit,
  queueLimit: 0,
  connectTimeout: 5000,
});

export default pool;
