const pool = require("../db");

// GET /api/v1/comercios
const obtenerComercios = async (req, res) => {
  try {
    const { categoria } = req.query;
    const valores = [];
    const condiciones = ["c.activo = TRUE"];

    if (categoria && ["comida", "medicamentos"].includes(String(categoria))) {
      valores.push(String(categoria));
      condiciones.push(`c.categoria = $${valores.length}`);
    }

    const consulta = `
      SELECT
        c.id,
        c.nombre,
        c.categoria,
        c.direccion,
        c.localidad,
        c.horario,
        c.telefono,
        COALESCE(c.descripcion, '') AS descripcion,
        ST_Y(c.ubicacion::geometry) AS latitud,
        ST_X(c.ubicacion::geometry) AS longitud
      FROM comercios c
      WHERE ${condiciones.join(" AND ")}
      ORDER BY c.id DESC;
    `;

    const resultado = await pool.query(consulta, valores);
    return res.status(200).json(resultado.rows);
  } catch (error) {
    console.error("Error al obtener comercios:", error);
    return res.status(500).json({
      mensaje: "Error al consultar los comercios (Pet Shops y Farmacias)",
      detalle: error.message,
    });
  }
};

// POST /api/v1/comercios (Solo Admin)
const crearComercio = async (req, res) => {
  try {
    const {
      nombre,
      categoria,
      direccion,
      localidad = "Formosa",
      horario = "Lun a Sáb de 8:00 a 20:00 h",
      telefono,
      descripcion,
      latitud,
      longitud,
    } = req.body;

    if (
      !nombre ||
      !categoria ||
      !direccion ||
      !telefono ||
      latitud === undefined ||
      longitud === undefined
    ) {
      return res.status(400).json({
        mensaje:
          "Los campos nombre, categoría, dirección, teléfono, latitud y longitud son obligatorios.",
      });
    }

    const cleanNombre = String(nombre).trim();
    const cleanCategoria = String(categoria).trim().toLowerCase();
    const cleanDireccion = String(direccion).trim();
    const cleanLocalidad = String(localidad || "Formosa").trim();
    const cleanHorario = String(horario || "Lun a Sáb de 8:00 a 20:00 h").trim();
    const cleanTelefono = String(telefono).trim();
    const cleanDescripcion = descripcion ? String(descripcion).trim() : "";

    if (!["comida", "medicamentos"].includes(cleanCategoria)) {
      return res.status(400).json({
        mensaje: "Categoría inválida. Debe ser 'comida' (Pet Shop) o 'medicamentos' (Farmacia).",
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
        mensaje: "Las coordenadas (latitud y longitud) no son válidas.",
      });
    }

    const resultado = await pool.query(
      `INSERT INTO comercios (
        nombre,
        categoria,
        direccion,
        localidad,
        horario,
        telefono,
        descripcion,
        ubicacion,
        activo
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        ST_SetSRID(ST_MakePoint($8, $9), 4326)::geography,
        TRUE
      )
      RETURNING
        id,
        nombre,
        categoria,
        direccion,
        localidad,
        horario,
        telefono,
        COALESCE(descripcion, '') AS descripcion,
        ST_Y(ubicacion::geometry) AS latitud,
        ST_X(ubicacion::geometry) AS longitud`,
      [
        cleanNombre,
        cleanCategoria,
        cleanDireccion,
        cleanLocalidad,
        cleanHorario,
        cleanTelefono,
        cleanDescripcion,
        lngNum,
        latNum,
      ]
    );

    return res.status(201).json(resultado.rows[0]);
  } catch (error) {
    console.error("Error al crear comercio:", error);
    return res.status(500).json({
      mensaje: "Error interno al registrar el comercio",
      detalle: error.message,
    });
  }
};

// DELETE /api/v1/comercios/:id (Solo Admin - Baja lógica)
const eliminarComercio = async (req, res) => {
  try {
    const { id } = req.params;
    const comercioId = Number(id);

    if (!Number.isInteger(comercioId) || comercioId <= 0) {
      return res.status(400).json({ mensaje: "ID de comercio inválido" });
    }

    const resultado = await pool.query(
      `UPDATE comercios
       SET activo = FALSE, actualizado_en = NOW()
       WHERE id = $1 AND activo = TRUE
       RETURNING id, nombre`,
      [comercioId]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({ mensaje: "Comercio no encontrado o ya eliminado" });
    }

    return res.status(200).json({
      mensaje: `El comercio "${resultado.rows[0].nombre}" fue eliminado correctamente.`,
      id: comercioId,
    });
  } catch (error) {
    console.error("Error al eliminar comercio:", error);
    return res.status(500).json({
      mensaje: "Error interno al eliminar el comercio",
      detalle: error.message,
    });
  }
};

module.exports = {
  obtenerComercios,
  crearComercio,
  eliminarComercio,
};
