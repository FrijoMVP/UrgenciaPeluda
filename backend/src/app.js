const express = require("express");
const cors = require("cors");
const pool = require("./db");
require("dotenv").config();

const app = express();
const veterinariasRoutes = require("./routes/veterinarias.routes");
const authRoutes = require("./routes/auth.routes");
const {
  obtenerEspecialidades,
  obtenerServicios,
} = require("./controllers/veterinarias.controller");

app.use(cors());
app.use(express.json());

// Endpoints principales
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/veterinarias", veterinariasRoutes);
app.get("/api/v1/especialidades", obtenerEspecialidades);
app.get("/api/v1/servicios", obtenerServicios);

app.get("/", (req, res) => {
  res.json({
    mensaje: "API de Veterinaria Vergara / UrgenciasPeludas funcionando",
    version: "1.0.0",
  });
});

app.get("/api/v1/salud", async (req, res) => {
  try {
    const resultado = await pool.query(`
      SELECT
        current_database() AS base_datos,
        PostGIS_Full_Version() AS postgis
    `);

    res.json({
      estado: "Conectado",
      baseDatos: resultado.rows[0].base_datos,
      postgis: resultado.rows[0].postgis,
    });
  } catch (error) {
    console.error("Error al consultar la base de datos:", error.message);

    res.status(500).json({
      estado: "Error",
      mensaje: "No se pudo conectar con la base de datos",
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});
