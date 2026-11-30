const express = require("express");
const cors = require("cors");
const pool = require("./db");
require("dotenv").config();

const app = express();
const veterinariasRoutes = require("./routes/veterinarias.routes");
const comerciosRoutes = require("./routes/comercios.routes");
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
app.use("/api/v1/comercios", comerciosRoutes);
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

const asegurarAdminPorDefecto = async () => {
  try {
    await pool.query(`
      INSERT INTO usuarios (nombre, email, password_hash, rol, telefono, activo)
      VALUES (
        'Administrador General',
        'admin@urgenciaspeludas.com',
        '$2b$10$OM6EgNd/EWDIH2WeqJrTfOlWKnDuTsAvNOu9OuMTJ8ExmitBG7NJ6',
        'admin',
        '+543704999999',
        TRUE
      )
      ON CONFLICT (email) DO UPDATE
      SET rol = 'admin',
          activo = TRUE;
    `);

    await pool.query(`
      ALTER TABLE veterinarias
      ADD COLUMN IF NOT EXISTS precio_consulta NUMERIC(10, 2) DEFAULT 15000;
    `);

    await pool.query(`
      UPDATE veterinarias SET precio_consulta = 18000 WHERE slug = 'hospital-veterinario-central' AND (precio_consulta IS NULL OR precio_consulta = 15000);
      UPDATE veterinarias SET precio_consulta = 16500 WHERE slug = 'clinica-veterinaria-san-martin' AND (precio_consulta IS NULL OR precio_consulta = 15000);
      UPDATE veterinarias SET precio_consulta = 12500 WHERE slug = 'centro-veterinario-del-norte' AND (precio_consulta IS NULL OR precio_consulta = 15000);
      UPDATE veterinarias SET precio_consulta = 15000 WHERE precio_consulta IS NULL;
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS comercios (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        nombre VARCHAR(160) NOT NULL,
        categoria VARCHAR(30) NOT NULL CHECK (categoria IN ('comida', 'medicamentos')),
        direccion VARCHAR(220) NOT NULL,
        localidad VARCHAR(120) NOT NULL DEFAULT 'Formosa',
        horario VARCHAR(160) NOT NULL DEFAULT 'Lun a Sáb de 8:00 a 20:00 h',
        telefono VARCHAR(40) NOT NULL,
        descripcion TEXT,
        ubicacion GEOGRAPHY(POINT, 4326) NOT NULL,
        activo BOOLEAN NOT NULL DEFAULT TRUE,
        creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_comercios_ubicacion ON comercios USING GIST (ubicacion);
    `);

    const countComercios = await pool.query("SELECT COUNT(*) AS total FROM comercios");
    if (Number(countComercios.rows[0].total) === 0) {
      await pool.query(`
        INSERT INTO comercios (nombre, categoria, direccion, localidad, horario, telefono, descripcion, ubicacion, activo)
        VALUES
        (
          'Pet Shop y Forrajería El Peludo',
          'comida',
          'Av. 9 de Julio 620',
          'Formosa',
          'Lun a Sáb de 8:00 a 21:00 h',
          '+543704411001',
          'Venta de alimentos balanceados, dietas medicadas (renal, urinaria, gastrointestinal) y suplementos nutricionales.',
          ST_SetSRID(ST_MakePoint(-58.1715, -26.1812), 4326)::geography,
          TRUE
        ),
        (
          'Farmacia Veterinaria Formosa',
          'medicamentos',
          'España 480',
          'Formosa',
          'Todos los días de 8:00 a 22:00 h',
          '+543704411002',
          'Venta de medicamentos veterinarios, antibióticos, analgésicos, descartables e insumos para urgencias.',
          ST_SetSRID(ST_MakePoint(-58.1742, -26.1868), 4326)::geography,
          TRUE
        );
      `);
    }
  } catch (err) {
    console.warn("Aviso al verificar datos iniciales:", err.message);
  }
};

app.listen(PORT, () => {
  console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
  asegurarAdminPorDefecto();
});
