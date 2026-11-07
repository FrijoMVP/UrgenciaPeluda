const pool = require("../db");

// GET /api/v1/veterinarias
const obtenerVeterinarias = async (req, res) => {
  try {
    const {
      lat,
      lng,
      radio = "15",
      guardia,
      guardia24,
      especialidad_id,
      servicio_id,
      q,
    } = req.query;

    const tieneLat = lat !== undefined && lat !== "";
    const tieneLng = lng !== undefined && lng !== "";

    if (tieneLat !== tieneLng) {
      return res.status(400).json({
        mensaje: "Debes proporcionar lat y lng juntos",
      });
    }

    const filtrarUbicacion = tieneLat && tieneLng;

    // Normalizar filtro de guardia: puede venir como ?guardia=activa o ?guardia24=true
    let estadoGuardiaFiltro = guardia;
    if (guardia24 === "true" || guardia24 === "1") {
      estadoGuardiaFiltro = "activa";
    }

    if (
      estadoGuardiaFiltro !== undefined &&
      !["activa", "inactiva", "desconocida"].includes(estadoGuardiaFiltro)
    ) {
      return res.status(400).json({
        mensaje: "Estado de guardia no válido (valores permitidos: activa, inactiva, desconocida)",
      });
    }

    let latitud, longitud, radioKm;

    if (filtrarUbicacion) {
      latitud = Number(lat);
      longitud = Number(lng);
      radioKm = Number(radio);

      if (
        !Number.isFinite(latitud) ||
        !Number.isFinite(longitud) ||
        !Number.isFinite(radioKm) ||
        latitud < -90 ||
        latitud > 90 ||
        longitud < -180 ||
        longitud > 180 ||
        radioKm <= 0 ||
        radioKm > 100
      ) {
        return res.status(400).json({
          mensaje: "Coordenadas o radio inválidos (radio entre 1 y 100 km)",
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

      orden = "distancia_km ASC, v.nombre ASC";
    }

    if (estadoGuardiaFiltro !== undefined) {
      valores.push(estadoGuardiaFiltro);
      condiciones.push(`
        COALESCE(g.estado, 'desconocida') = $${valores.length}
      `);
    }

    if (especialidad_id) {
      valores.push(Number(especialidad_id));
      condiciones.push(`
        v.id IN (
          SELECT veterinaria_id FROM veterinaria_especialidades
          WHERE especialidad_id = $${valores.length}
        )
      `);
    }

    if (servicio_id) {
      valores.push(Number(servicio_id));
      condiciones.push(`
        v.id IN (
          SELECT veterinaria_id FROM veterinaria_servicios
          WHERE servicio_id = $${valores.length} AND disponible = TRUE
        )
      `);
    }

    if (q && q.trim() !== "") {
      valores.push(`%${q.trim()}%`);
      const paramIdx = `$${valores.length}`;
      condiciones.push(`
        (
          v.nombre ILIKE ${paramIdx}
          OR v.direccion ILIKE ${paramIdx}
          OR v.descripcion ILIKE ${paramIdx}
          OR EXISTS (
            SELECT 1 FROM veterinaria_especialidades ve
            JOIN especialidades e ON e.id = ve.especialidad_id
            WHERE ve.veterinaria_id = v.id AND e.nombre ILIKE ${paramIdx}
          )
          OR EXISTS (
            SELECT 1 FROM veterinaria_servicios vs
            JOIN servicios s ON s.id = vs.servicio_id
            WHERE vs.veterinaria_id = v.id AND vs.disponible = TRUE AND s.nombre ILIKE ${paramIdx}
          )
        )
      `);
    }

    const consulta = `
      SELECT
        v.id,
        v.nombre,
        v.slug,
        v.descripcion,
        v.telefono,
        v.email_contacto,
        v.direccion,
        v.localidad,
        v.provincia,
        ST_Y(v.ubicacion::geometry) AS latitud,
        ST_X(v.ubicacion::geometry) AS longitud,
        COALESCE(g.estado, 'desconocida') AS estado_guardia,
        g.notas AS notas_guardia,
        COALESCE(
          (SELECT json_agg(json_build_object('id', e.id, 'nombre', e.nombre))
           FROM veterinaria_especialidades ve
           JOIN especialidades e ON e.id = ve.especialidad_id
           WHERE ve.veterinaria_id = v.id),
          '[]'::json
        ) AS especialidades,
        COALESCE(
          (SELECT json_agg(json_build_object('id', s.id, 'nombre', s.nombre))
           FROM veterinaria_servicios vs
           JOIN servicios s ON s.id = vs.servicio_id
           WHERE vs.veterinaria_id = v.id AND vs.disponible = TRUE),
          '[]'::json
        ) AS servicios,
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
      mensaje: "Error al consultar veterinarias",
      detalle: error.message,
    });
  }
};

// GET /api/v1/veterinarias/:id
const obtenerVeterinariaPorId = async (req, res) => {
  try {
    const { id } = req.params;
    const vetId = Number(id);

    if (!Number.isInteger(vetId) || vetId <= 0) {
      return res.status(400).json({ mensaje: "ID de veterinaria inválido" });
    }

    const consulta = `
      SELECT
        v.id,
        v.nombre,
        v.slug,
        v.descripcion,
        v.telefono,
        v.email_contacto,
        v.sitio_web,
        v.direccion,
        v.localidad,
        v.provincia,
        ST_Y(v.ubicacion::geometry) AS latitud,
        ST_X(v.ubicacion::geometry) AS longitud,
        COALESCE(g.estado, 'desconocida') AS estado_guardia,
        g.notas AS notas_guardia,
        g.actualizado_en AS guardia_actualizada_en,
        COALESCE(
          (SELECT json_agg(json_build_object('id', e.id, 'nombre', e.nombre, 'descripcion', e.descripcion))
           FROM veterinaria_especialidades ve
           JOIN especialidades e ON e.id = ve.especialidad_id
           WHERE ve.veterinaria_id = v.id),
          '[]'::json
        ) AS especialidades,
        COALESCE(
          (SELECT json_agg(json_build_object('id', s.id, 'nombre', s.nombre, 'descripcion', s.descripcion, 'disponible', vs.disponible, 'notas', vs.notas))
           FROM veterinaria_servicios vs
           JOIN servicios s ON s.id = vs.servicio_id
           WHERE vs.veterinaria_id = v.id),
          '[]'::json
        ) AS servicios
      FROM veterinarias v
      LEFT JOIN guardias g ON g.veterinaria_id = v.id
      WHERE v.id = $1 AND v.activa = TRUE;
    `;

    const resultado = await pool.query(consulta, [vetId]);

    if (resultado.rows.length === 0) {
      return res.status(404).json({ mensaje: "Veterinaria no encontrada" });
    }

    res.status(200).json(resultado.rows[0]);
  } catch (error) {
    console.error("Error al obtener detalle de veterinaria:", error);
    res.status(500).json({
      mensaje: "Error interno al consultar la veterinaria",
      detalle: error.message,
    });
  }
};

// GET /api/v1/especialidades
const obtenerEspecialidades = async (req, res) => {
  try {
    const consulta = `
      SELECT id, nombre, descripcion
      FROM especialidades
      WHERE activa = TRUE
      ORDER BY nombre ASC;
    `;
    const resultado = await pool.query(consulta);
    res.status(200).json(resultado.rows);
  } catch (error) {
    console.error("Error al obtener especialidades:", error);
    res.status(500).json({ mensaje: "Error al obtener catálogo de especialidades" });
  }
};

// GET /api/v1/servicios
const obtenerServicios = async (req, res) => {
  try {
    const consulta = `
      SELECT id, nombre, descripcion
      FROM servicios
      WHERE activo = TRUE
      ORDER BY nombre ASC;
    `;
    const resultado = await pool.query(consulta);
    res.status(200).json(resultado.rows);
  } catch (error) {
    console.error("Error al obtener servicios:", error);
    res.status(500).json({ mensaje: "Error al obtener catálogo de servicios" });
  }
};

module.exports = {
  obtenerVeterinarias,
  obtenerVeterinariaPorId,
  obtenerEspecialidades,
  obtenerServicios,
};
