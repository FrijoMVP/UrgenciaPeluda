const express = require("express");
const router = express.Router();
const {
  registrarUsuario,
  loginUsuario,
  obtenerPerfil,
} = require("../controllers/auth.controller");

router.post("/register", registrarUsuario);
router.post("/login", loginUsuario);
router.get("/me", obtenerPerfil);

module.exports = router;

