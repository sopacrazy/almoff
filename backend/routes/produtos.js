// routes/produtos.js
const express = require("express");
const sql = require("mssql");
const router = express.Router();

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
    max: parseInt(process.env.MSSQL_POOL_MAX),
    min: parseInt(process.env.MSSQL_POOL_MIN),
    idleTimeoutMillis: parseInt(process.env.MSSQL_POOL_IDLE_TIMEOUT),
  },
  connectionTimeout: parseInt(process.env.MSSQL_CONNECTION_TIMEOUT),
  requestTimeout: parseInt(process.env.MSSQL_REQUEST_TIMEOUT),
};

router.get("/", async (req, res) => {
  const termo = req.query.termo || "";
  try {
    await sql.connect(dbConfig);
    const result = await sql.query`
SELECT TOP 10 B1_COD AS codigo, B1_DESC AS descricao
FROM SB1140
WHERE 
  D_E_L_E_T_ = '' 
  AND B1_COD LIKE 'MC%' 
  AND (
    B1_DESC LIKE ${"%" + termo + "%"} 
    OR B1_COD LIKE ${"%" + termo + "%"}
  )
ORDER BY B1_DESC

    `;
    res.json(result.recordset);
  } catch (err) {
    console.error("Erro ao buscar produtos:", err);
    res.status(500).send("Erro no servidor");
  }
});

module.exports = router;
