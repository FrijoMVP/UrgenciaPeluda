const jwt = require("jsonwebtoken");
const pool = require("../db");

const JWT_SECRET = process.env.JWT_SECRET || "urgencias_peludas_secret_key_2026";

/**
 * Verifica que la petición incluya un token JWT válido
 * y adjunta el usuario actualizado desde la base de datos en `req.user`.
 */
const verificarToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        mensaje: "No autorizado. Token de sesión no proporcionado.",
      });
    }

    const token = authHeader.split(" ")[1];
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch {
      return res.status(401).json({
        mensaje: "Sesión inválida o expirada. Iniciá sesión nuevamente.",
      });
    }

    const resultado = await pool.query(
      `SELECT id, nombre, email, COALESCE(rol, 'usuario') AS rol, activo
       FROM usuarios
       WHERE id = $1`,
      [decoded.id]
    );

    if (resultado.rows.length === 0 || !resultado.rows[0].activo) {
      return res.status(401).json({
        mensaje: "El usuario asociado a la sesión no existe o está inactivo.",
      });
    }

    req.user = resultado.rows[0];
    next();
  } catch (error) {
    console.error("Error en middleware verificarToken:", error);
    return res.status(500).json({
      mensaje: "Error interno al verificar la autenticación.",
    });
  }
};

/**
 * Verifica que el usuario autenticado posea el rol 'admin'.
 * Debe utilizarse después de `verificarToken`.
 */
const verificarAdmin = (req, res, next) => {
  if (!req.user || req.user.rol !== "admin") {
    return res.status(403).json({
      mensaje: "Acceso denegado. Se requieren permisos de administrador.",
    });
  }
  next();
};

module.exports = {
  verificarToken,
  verificarAdmin,
};
