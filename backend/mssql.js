// mssql.js
const sql = require("mssql");
require("dotenv").config();

const dbConfig = {
  user: process.env.MSSQL_USER,
  password: process.env.MSSQL_PASSWORD,
  server: process.env.MSSQL_SERVER,
  database: process.env.MSSQL_DATABASE,
  options: {
    encrypt: process.env.MSSQL_ENCRYPT === "true",
    trustServerCertificate: process.env.MSSQL_TRUST_SERVER_CERT === "true",
  },
  pool: {
    max: parseInt(process.env.MSSQL_POOL_MAX) || 10,
    min: parseInt(process.env.MSSQL_POOL_MIN) || 0,
    idleTimeoutMillis: parseInt(process.env.MSSQL_POOL_IDLE_TIMEOUT) || 60000,
  },
  connectionTimeout: parseInt(process.env.MSSQL_CONNECTION_TIMEOUT) || 30000,
  requestTimeout: parseInt(process.env.MSSQL_REQUEST_TIMEOUT) || 60000,
};

let pool;

async function getPool() {
  if (pool && pool.connected) return pool;

  try {
    pool = await sql.connect(dbConfig);
    console.log("✅ Conectado ao SQL Server via getPool()");
    return pool;
  } catch (err) {
    console.error("❌ Erro ao conectar no SQL Server via getPool():", err);
    throw err;
  }
}

module.exports = { sql, getPool };
