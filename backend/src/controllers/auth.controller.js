const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../db");

const JWT_SECRET = process.env.JWT_SECRET || "urgencias_peludas_secret_key_2026";
const JWT_EXPIRES_IN = "7d";

// POST /api/v1/auth/register
const registrarUsuario = async (req, res) => {
  try {
    const { nombre, email, password, telefono } = req.body;

    if (!nombre || !email || !password) {
      return res.status(400).json({
        mensaje: "Todos los campos obligatorios (nombre, email y contraseña) son requeridos.",
      });
    }

    const cleanNombre = String(nombre).trim();
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanTelefono = telefono ? String(telefono).trim() : null;

    if (cleanNombre.length < 2) {
      return res.status(400).json({
        mensaje: "El nombre debe tener al menos 2 caracteres.",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({
        mensaje: "Ingresa un correo electrónico válido.",
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        mensaje: "La contraseña debe tener al menos 6 caracteres.",
      });
    }

    // Verificar si el email ya existe
    const existe = await pool.query(
      "SELECT id FROM usuarios WHERE LOWER(email) = $1",
      [cleanEmail]
    );

    if (existe.rows.length > 0) {
      return res.status(409).json({
        mensaje: "Este correo electrónico ya se encuentra registrado.",
      });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);

    const resultado = await pool.query(
      `INSERT INTO usuarios (nombre, email, password_hash, rol, telefono, activo)
       VALUES ($1, $2, $3, 'usuario', $4, TRUE)
       RETURNING id, nombre, email, rol, telefono, creado_en`,
      [cleanNombre, cleanEmail, passwordHash, cleanTelefono]
    );

    const nuevoUsuario = resultado.rows[0];

    const token = jwt.sign(
      {
        id: nuevoUsuario.id,
        email: nuevoUsuario.email,
        rol: nuevoUsuario.rol,
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return res.status(201).json({
      mensaje: "Usuario registrado exitosamente",
      token,
      user: {
        id: nuevoUsuario.id,
        nombre: nuevoUsuario.nombre,
        email: nuevoUsuario.email,
        rol: nuevoUsuario.rol || "usuario",
        telefono: nuevoUsuario.telefono,
      },
    });
  } catch (error) {
    console.error("Error en registrarUsuario:", error);
    return res.status(500).json({
      mensaje: "Error interno al registrar el usuario",
      detalle: error.message,
    });
  }
};

// POST /api/v1/auth/login
const loginUsuario = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        mensaje: "Debes ingresar tu email y contraseña.",
      });
    }

    const cleanEmail = String(email).trim().toLowerCase();

    const resultado = await pool.query(
      `SELECT id, nombre, email, password_hash, COALESCE(rol, 'usuario') AS rol, telefono, activo
       FROM usuarios
       WHERE LOWER(email) = $1`,
      [cleanEmail]
    );

    if (resultado.rows.length === 0) {
      return res.status(401).json({
        mensaje: "Credenciales inválidas. Verifica tu correo y contraseña.",
      });
    }

    const usuario = resultado.rows[0];

    if (!usuario.activo) {
      return res.status(403).json({
        mensaje: "Esta cuenta se encuentra desactivada.",
      });
    }

    const passwordValida = await bcrypt.compare(String(password), usuario.password_hash);
    if (!passwordValida) {
      return res.status(401).json({
        mensaje: "Credenciales inválidas. Verifica tu correo y contraseña.",
      });
    }

    const token = jwt.sign(
      {
        id: usuario.id,
        email: usuario.email,
        rol: usuario.rol,
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return res.status(200).json({
      mensaje: "Inicio de sesión exitoso",
      token,
      user: {
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
        telefono: usuario.telefono,
      },
    });
  } catch (error) {
    console.error("Error en loginUsuario:", error);
    return res.status(500).json({
      mensaje: "Error interno al iniciar sesión",
      detalle: error.message,
    });
  }
};

// GET /api/v1/auth/me
const obtenerPerfil = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ mensaje: "Token no proporcionado" });
    }

    const token = authHeader.split(" ")[1];
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch {
      return res.status(401).json({ mensaje: "Token inválido o expirado" });
    }

    const resultado = await pool.query(
      `SELECT id, nombre, email, COALESCE(rol, 'usuario') AS rol, telefono, creado_en
       FROM usuarios
       WHERE id = $1 AND activo = TRUE`,
      [decoded.id]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({ mensaje: "Usuario no encontrado" });
    }

    return res.status(200).json({
      user: resultado.rows[0],
    });
  } catch (error) {
    console.error("Error en obtenerPerfil:", error);
    return res.status(500).json({
      mensaje: "Error al obtener perfil del usuario",
    });
  }
};

module.exports = {
  registrarUsuario,
  loginUsuario,
  obtenerPerfil,
};

