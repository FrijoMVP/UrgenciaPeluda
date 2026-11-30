const express = require("express");
const router = express.Router();

const {
  obtenerComercios,
  crearComercio,
  eliminarComercio,
} = require("../controllers/comercios.controller");
const { verificarToken, verificarAdmin } = require("../middlewares/auth.middleware");

router.get("/", obtenerComercios);
router.post("/", verificarToken, verificarAdmin, crearComercio);
router.delete("/:id", verificarToken, verificarAdmin, eliminarComercio);

module.exports = router;
