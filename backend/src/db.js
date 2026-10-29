const path = require("path");
const fs = require("fs");
const dotenv = require("dotenv");
const { Pool } = require("pg");

const envPath = path.resolve(__dirname, "../.env");

console.log("Ruta buscada:", envPath);
console.log("¿Existe .env?:", fs.existsSync(envPath));

const resultado = dotenv.config({ path: envPath });

console.log("Error dotenv:", resultado.error?.message || "Ninguno");
console.log("Variables cargadas:", Object.keys(resultado.parsed || {}));
console.log("DB_HOST:", process.env.DB_HOST);

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

module.exports = pool;

