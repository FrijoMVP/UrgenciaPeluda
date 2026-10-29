const express = require("express");
const router = express.Router();

const {
  obtenerVeterinarias
} = require("../controllers/veterinarias.controller");

router.get("/", obtenerVeterinarias);

module.exports = router;
