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
        v.precio_consulta,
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
        v.precio_consulta,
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

const generarSlugBase = (texto) => {
  return String(texto)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

// POST /api/v1/veterinarias (Solo Admin)
const crearVeterinaria = async (req, res) => {
  const {
    nombre,
    descripcion,
    telefono,
    email_contacto,
    sitio_web,
    direccion,
    localidad = "Formosa",
    provincia = "Formosa",
    precio_consulta,
    latitud,
    longitud,
    estado_guardia = "activa",
    notas_guardia,
    especialidades_ids = [],
    servicios_ids = [],
  } = req.body;

  if (!nombre || !telefono || !direccion || latitud === undefined || longitud === undefined) {
    return res.status(400).json({
      mensaje:
        "Los campos nombre, teléfono, dirección, latitud y longitud son obligatorios.",
    });
  }

  const cleanNombre = String(nombre).trim();
  const cleanTelefono = String(telefono).trim();
  const cleanDireccion = String(direccion).trim();
  const cleanLocalidad = String(localidad || "Formosa").trim();
  const cleanProvincia = String(provincia || "Formosa").trim();
  const cleanDescripcion = descripcion ? String(descripcion).trim() : null;
  const cleanEmail = email_contacto ? String(email_contacto).trim() : null;
  const cleanWeb = sitio_web ? String(sitio_web).trim() : null;
  const cleanNotasGuardia = notas_guardia ? String(notas_guardia).trim() : null;
  const precioNum =
    precio_consulta !== undefined && precio_consulta !== null && String(precio_consulta).trim() !== ""
      ? Number(precio_consulta)
      : 15000;

  if (!Number.isFinite(precioNum) || precioNum < 0) {
    return res.status(400).json({
      mensaje: "El precio de consulta debe ser un número válido mayor o igual a 0.",
    });
  }

  if (cleanNombre.length < 3) {
    return res.status(400).json({
      mensaje: "El nombre de la veterinaria debe tener al menos 3 caracteres.",
    });
  }

  const latNum = Number(latitud);
  const lngNum = Number(longitud);

  if (
    !Number.isFinite(latNum) ||
    !Number.isFinite(lngNum) ||
    latNum < -90 ||
    latNum > 90 ||
    lngNum < -180 ||
    lngNum > 180
  ) {
    return res.status(400).json({
      mensaje: "Las coordenadas ingresadas (latitud y longitud) no son válidas.",
    });
  }

  if (!["activa", "inactiva", "desconocida"].includes(estado_guardia)) {
    return res.status(400).json({
      mensaje: "Estado de guardia inválido (debe ser activa, inactiva o desconocida).",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Generar un slug único
    let baseSlug = generarSlugBase(cleanNombre);
    if (!baseSlug) {
      baseSlug = `veterinaria-${Date.now()}`;
    }

    let slugFinal = baseSlug;
    const slugExistente = await client.query(
      "SELECT id FROM veterinarias WHERE slug = $1",
      [slugFinal]
    );
    if (slugExistente.rows.length > 0) {
      slugFinal = `${baseSlug}-${Date.now().toString().slice(-4)}`;
    }

    // 1. Insertar en tabla veterinarias (PostGIS: ST_MakePoint recibe longitud, latitud)
    const insertVetResult = await client.query(
      `INSERT INTO veterinarias (
        nombre,
        slug,
        descripcion,
        telefono,
        email_contacto,
        sitio_web,
        direccion,
        localidad,
        provincia,
        precio_consulta,
        ubicacion,
        activa,
        verificada
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
        ST_SetSRID(ST_MakePoint($11, $12), 4326)::geography,
        TRUE,
        TRUE
      )
      RETURNING id`,
      [
        cleanNombre,
        slugFinal,
        cleanDescripcion,
        cleanTelefono,
        cleanEmail,
        cleanWeb,
        cleanDireccion,
        cleanLocalidad,
        cleanProvincia,
        precioNum,
        lngNum,
        latNum,
      ]
    );

    const nuevaVetId = insertVetResult.rows[0].id;
    const adminId = req.user ? req.user.id : null;

    // 2. Insertar estado vigente de guardia y su registro en historial_guardias
    await client.query(
      `INSERT INTO guardias (veterinaria_id, estado, notas, actualizado_en, actualizado_por)
       VALUES ($1, $2, $3, NOW(), $4)
       ON CONFLICT (veterinaria_id) DO UPDATE
       SET estado = EXCLUDED.estado,
           notas = EXCLUDED.notas,
           actualizado_en = NOW(),
           actualizado_por = EXCLUDED.actualizado_por`,
      [nuevaVetId, estado_guardia, cleanNotasGuardia, adminId]
    );

    await client.query(
      `INSERT INTO historial_guardias (veterinaria_id, estado, notas, cambiado_en, cambiado_por)
       VALUES ($1, $2, $3, NOW(), $4)`,
      [nuevaVetId, estado_guardia, cleanNotasGuardia, adminId]
    );

    // 3. Vincular al usuario administrador en usuario_veterinaria
    if (adminId) {
      await client.query(
        `INSERT INTO usuario_veterinaria (usuario_id, veterinaria_id, rol)
         VALUES ($1, $2, 'admin')
         ON CONFLICT (usuario_id, veterinaria_id) DO NOTHING`,
        [adminId, nuevaVetId]
      );
    }

    // 4. Asociar especialidades seleccionadas
    if (Array.isArray(especialidades_ids) && especialidades_ids.length > 0) {
      for (const espId of especialidades_ids) {
        const parsedEspId = Number(espId);
        if (Number.isInteger(parsedEspId) && parsedEspId > 0) {
          await client.query(
            `INSERT INTO veterinaria_especialidades (veterinaria_id, especialidad_id)
             VALUES ($1, $2)
             ON CONFLICT DO NOTHING`,
            [nuevaVetId, parsedEspId]
          );
        }
      }
    }

    // 5. Asociar servicios seleccionados
    if (Array.isArray(servicios_ids) && servicios_ids.length > 0) {
      for (const srvId of servicios_ids) {
        const parsedSrvId = Number(srvId);
        if (Number.isInteger(parsedSrvId) && parsedSrvId > 0) {
          await client.query(
            `INSERT INTO veterinaria_servicios (veterinaria_id, servicio_id, disponible)
             VALUES ($1, $2, TRUE)
             ON CONFLICT (veterinaria_id, servicio_id) DO UPDATE SET disponible = TRUE`,
            [nuevaVetId, parsedSrvId]
          );
        }
      }
    }

    await client.query("COMMIT");

    // Obtener la ficha completa recién creada para devolverla al frontend
    const detalleResult = await pool.query(
      `SELECT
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
        v.precio_consulta,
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
        ) AS servicios
      FROM veterinarias v
      LEFT JOIN guardias g ON g.veterinaria_id = v.id
      WHERE v.id = $1`,
      [nuevaVetId]
    );

    return res.status(201).json(detalleResult.rows[0]);
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Error al crear veterinaria:", error);
    return res.status(500).json({
      mensaje: "Error interno al registrar la veterinaria",
      detalle: error.message,
    });
  } finally {
    client.release();
  }
};

// PATCH /api/v1/veterinarias/:id/guardia (Solo Admin)
const actualizarGuardiaVeterinaria = async (req, res) => {
  const { id } = req.params;
  const vetId = Number(id);

  if (!Number.isInteger(vetId) || vetId <= 0) {
    return res.status(400).json({ mensaje: "ID de veterinaria inválido" });
  }

  const { estado_guardia, notas_guardia } = req.body;

  if (!estado_guardia || !["activa", "inactiva", "desconocida"].includes(estado_guardia)) {
    return res.status(400).json({
      mensaje: "Debes proporcionar un estado_guardia válido (activa, inactiva o desconocida).",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existe = await client.query(
      "SELECT id, nombre FROM veterinarias WHERE id = $1 AND activa = TRUE",
      [vetId]
    );

    if (existe.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ mensaje: "Veterinaria no encontrada" });
    }

    const adminId = req.user ? req.user.id : null;
    const cleanNotas =
      notas_guardia !== undefined
        ? notas_guardia
          ? String(notas_guardia).trim()
          : null
        : undefined;

    if (cleanNotas !== undefined) {
      await client.query(
        `INSERT INTO guardias (veterinaria_id, estado, notas, actualizado_en, actualizado_por)
         VALUES ($1, $2, $3, NOW(), $4)
         ON CONFLICT (veterinaria_id) DO UPDATE
         SET estado = EXCLUDED.estado,
             notas = EXCLUDED.notas,
             actualizado_en = NOW(),
             actualizado_por = EXCLUDED.actualizado_por`,
        [vetId, estado_guardia, cleanNotas, adminId]
      );
    } else {
      await client.query(
        `INSERT INTO guardias (veterinaria_id, estado, actualizado_en, actualizado_por)
         VALUES ($1, $2, NOW(), $3)
         ON CONFLICT (veterinaria_id) DO UPDATE
         SET estado = EXCLUDED.estado,
             actualizado_en = NOW(),
             actualizado_por = EXCLUDED.actualizado_por`,
        [vetId, estado_guardia, adminId]
      );
    }

    await client.query(
      `INSERT INTO historial_guardias (veterinaria_id, estado, notas, cambiado_en, cambiado_por)
       VALUES ($1, $2, $3, NOW(), $4)`,
      [vetId, estado_guardia, cleanNotas ?? null, adminId]
    );

    await client.query("COMMIT");

    return res.status(200).json({
      mensaje: "Estado de guardia actualizado correctamente",
      id: vetId,
      estado_guardia,
      notas_guardia: cleanNotas,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Error al actualizar guardia:", error);
    return res.status(500).json({
      mensaje: "Error interno al actualizar el estado de guardia",
      detalle: error.message,
    });
  } finally {
    client.release();
  }
};

// DELETE /api/v1/veterinarias/:id (Solo Admin - Baja lógica)
const eliminarVeterinaria = async (req, res) => {
  try {
    const { id } = req.params;
    const vetId = Number(id);

    if (!Number.isInteger(vetId) || vetId <= 0) {
      return res.status(400).json({ mensaje: "ID de veterinaria inválido" });
    }

    const resultado = await pool.query(
      `UPDATE veterinarias
       SET activa = FALSE, actualizado_en = NOW()
       WHERE id = $1 AND activa = TRUE
       RETURNING id, nombre`,
      [vetId]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({ mensaje: "Veterinaria no encontrada o ya eliminada" });
    }

    return res.status(200).json({
      mensaje: `La veterinaria "${resultado.rows[0].nombre}" fue dada de baja correctamente.`,
      id: vetId,
    });
  } catch (error) {
    console.error("Error al eliminar veterinaria:", error);
    return res.status(500).json({
      mensaje: "Error interno al eliminar la veterinaria",
      detalle: error.message,
    });
  }
};

module.exports = {
  obtenerVeterinarias,
  obtenerVeterinariaPorId,
  obtenerEspecialidades,
  obtenerServicios,
  crearVeterinaria,
  actualizarGuardiaVeterinaria,
  eliminarVeterinaria,
};
