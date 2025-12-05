const mysql = require("mysql2/promise");
require("dotenv").config();

const dbOcorrencias = mysql.createPool({
  host: process.env.OCORR_HOST,
  user: process.env.OCORR_USER,
  password: process.env.OCORR_PASSWORD,
  database: process.env.OCORR_DATABASE,
});

module.exports = dbOcorrencias;
