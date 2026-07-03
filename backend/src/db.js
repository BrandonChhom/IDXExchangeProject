// idx-internship/backend/src/db.js

// import promise based mysql client so that we can use async/await
// instead of callbacks
import mysql from "mysql2/promise";
import config from "./config.js"; // use the database settings already validated by this file

// create reusable pool of database connections for API requests
const pool = mysql.createPool({
  host: config.database.host,
  port: config.database.port,
  user: config.database.user,
  password: config.database.password,
  database: config.database.name,
  waitForConnections: true, // wait for a database connection to be free instead of throwing error
  connectionLimit: config.database.connectionLimit, // limits how many database connections the app can use at once
  queueLimit: 0, // extra request can wait in line
  connectTimeout: 5000, // 5 seconds to connect to the database before throwin error
});

export default pool;
