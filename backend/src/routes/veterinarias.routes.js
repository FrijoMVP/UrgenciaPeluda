const express = require("express");
const router = express.Router();

const {
  obtenerVeterinarias,
  obtenerVeterinariaPorId,
  obtenerEspecialidades,
  obtenerServicios,
  crearVeterinaria,
  actualizarGuardiaVeterinaria,
  eliminarVeterinaria,
} = require("../controllers/veterinarias.controller");
const { verificarToken, verificarAdmin } = require("../middlewares/auth.middleware");

router.get("/", obtenerVeterinarias);
router.get("/especialidades", obtenerEspecialidades);
router.get("/servicios", obtenerServicios);
router.get("/:id", obtenerVeterinariaPorId);

// Rutas protegidas de administración
router.post("/", verificarToken, verificarAdmin, crearVeterinaria);
router.patch("/:id/guardia", verificarToken, verificarAdmin, actualizarGuardiaVeterinaria);
router.delete("/:id", verificarToken, verificarAdmin, eliminarVeterinaria);

module.exports = router;
