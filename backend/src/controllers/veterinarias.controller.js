
const pool = require("../db");

const obtenerVeterinarias = async (req, res) => {
  try {
    const { lat, lng, radio = "10", guardia } = req.query;

    const tieneLat = lat !== undefined;
    const tieneLng = lng !== undefined;

    if (tieneLat !== tieneLng) {
      return res.status(400).json({
        mensaje: "Debes proporcionar lat y lng juntos"
      });
    }

    const filtrarUbicacion = tieneLat && tieneLng;

    if (guardia !== undefined &&
        !["activa", "inactiva", "desconocida"].includes(guardia)) {
      return res.status(400).json({
        mensaje: "Estado de guardia no válido"
      });
    }

    let latitud, longitud, radioKm;

    if (filtrarUbicacion) {
      if (lat === "" || lng === "" || radio === "") {
        return res.status(400).json({
          mensaje: "Las coordenadas y el radio no pueden estar vacíos"
        });
      }

      latitud = Number(lat);
      longitud = Number(lng);
      radioKm = Number(radio);

      if (
        !Number.isFinite(latitud) ||
        !Number.isFinite(longitud) ||
        !Number.isFinite(radioKm) ||
        latitud < -90 || latitud > 90 ||
        longitud < -180 || longitud > 180 ||
        radioKm <= 0 || radioKm > 100
      ) {
        return res.status(400).json({
          mensaje: "Coordenadas o radio inválidos"
        });
      }
    }

    const valores = [];
    const condiciones = ["v.activa = TRUE"];

    let distanciaSelect = "NULL AS distancia_km";
    let orden = "v.nombre ASC";

    if (filtrarUbicacion) {
      valores.push(longitud, latitud, radioKm * 1000);

      const punto = `
        ST_SetSRID(
          ST_MakePoint($1, $2), 4326
        )::geography
      `;

      distanciaSelect = `
        ROUND(
          (ST_Distance(v.ubicacion, ${punto}) / 1000)::numeric,
          2
        ) AS distancia_km
      `;

      condiciones.push(`
        ST_DWithin(v.ubicacion, ${punto}, $3)
      `);

      orden = "distancia_km ASC";
    }

    if (guardia !== undefined) {
      valores.push(guardia);

      condiciones.push(`
        COALESCE(g.estado, 'desconocida')
        = $${valores.length}
      `);
    }

    const consulta = `
      SELECT
        v.id,
        v.nombre,
        v.slug,
        v.descripcion,
        v.telefono,
        v.direccion,
        v.localidad,
        v.provincia,
        ST_Y(v.ubicacion::geometry) AS latitud,
        ST_X(v.ubicacion::geometry) AS longitud,
        COALESCE(g.estado, 'desconocida') AS estado_guardia,
        ${distanciaSelect}
      FROM veterinarias v
      LEFT JOIN guardias g
        ON g.veterinaria_id = v.id
      WHERE ${condiciones.join(" AND ")}
      ORDER BY ${orden}
      LIMIT 100;
    `;

    const resultado = await pool.query(consulta, valores);

    res.status(200).json(resultado.rows);

  } catch (error) {
    console.error("Error al buscar veterinarias:", error);

    res.status(500).json({
      mensaje: "Error al consultar veterinarias"
    });
  }
};

module.exports = { obtenerVeterinarias };
