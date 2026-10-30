const express = require("express");
const router = express.Router();

const {
  obtenerVeterinarias,
  obtenerVeterinariaPorId,
  obtenerEspecialidades,
  obtenerServicios,
} = require("../controllers/veterinarias.controller");

router.get("/", obtenerVeterinarias);
router.get("/especialidades", obtenerEspecialidades);
router.get("/servicios", obtenerServicios);
router.get("/:id", obtenerVeterinariaPorId);

module.exports = router;
