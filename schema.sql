-- Veterinaria Vergara - esquema inicial PostgreSQL + PostGIS
-- Ejecutar sobre la base de datos `veterinaria`.
SET client_encoding = 'UTF8';

CREATE EXTENSION IF NOT EXISTS postgis;

-- 1. Cuentas de usuarios (tutores de mascotas y administradores).
CREATE TABLE IF NOT EXISTS usuarios (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    email VARCHAR(254) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    rol VARCHAR(20) NOT NULL DEFAULT 'usuario',
    telefono VARCHAR(40),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Centros veterinarios.
CREATE TABLE IF NOT EXISTS veterinarias (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(160) NOT NULL,
    slug VARCHAR(180) NOT NULL UNIQUE,
    descripcion TEXT,
    telefono VARCHAR(40) NOT NULL,
    email_contacto VARCHAR(254),
    sitio_web TEXT,
    direccion VARCHAR(220) NOT NULL,
    localidad VARCHAR(120) NOT NULL,
    provincia VARCHAR(120) NOT NULL,
    codigo_postal VARCHAR(20),
    precio_consulta NUMERIC(10, 2) DEFAULT 15000,
    ubicacion GEOGRAPHY(POINT, 4326) NOT NULL,
    activa BOOLEAN NOT NULL DEFAULT TRUE,
    verificada BOOLEAN NOT NULL DEFAULT FALSE,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_veterinarias_ubicacion ON veterinarias USING GIST (ubicacion);
CREATE INDEX IF NOT EXISTS idx_veterinarias_localidad ON veterinarias (localidad, provincia);
CREATE INDEX IF NOT EXISTS idx_veterinarias_activa ON veterinarias (activa) WHERE activa = TRUE;

-- 3. Permisos: un usuario puede administrar más de una veterinaria.
CREATE TABLE IF NOT EXISTS usuario_veterinaria (
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    veterinaria_id BIGINT NOT NULL REFERENCES veterinarias(id) ON DELETE CASCADE,
    rol VARCHAR(20) NOT NULL DEFAULT 'admin'
        CHECK (rol IN ('propietario', 'admin', 'editor')),
    asignado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (usuario_id, veterinaria_id)
);
CREATE INDEX IF NOT EXISTS idx_usuario_veterinaria_veterinaria ON usuario_veterinaria (veterinaria_id);

-- 4. Horarios habituales. dia_semana: 0=domingo, 1=lunes, ..., 6=sábado.
-- Si cruza_medianoche=true, el cierre corresponde al día siguiente.
CREATE TABLE IF NOT EXISTS horarios_atencion (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    veterinaria_id BIGINT NOT NULL REFERENCES veterinarias(id) ON DELETE CASCADE,
    dia_semana SMALLINT NOT NULL CHECK (dia_semana BETWEEN 0 AND 6),
    hora_apertura TIME,
    hora_cierre TIME,
    cruza_medianoche BOOLEAN NOT NULL DEFAULT FALSE,
    cerrado BOOLEAN NOT NULL DEFAULT FALSE,
    notas VARCHAR(250),
    CHECK (
        (cerrado = TRUE AND hora_apertura IS NULL AND hora_cierre IS NULL)
        OR
        (cerrado = FALSE AND hora_apertura IS NOT NULL AND hora_cierre IS NOT NULL
         AND (cruza_medianoche = TRUE OR hora_cierre > hora_apertura))
    )
);
CREATE INDEX IF NOT EXISTS idx_horarios_veterinaria_dia ON horarios_atencion (veterinaria_id, dia_semana);

-- 5. Catálogos de especialidades y relación con veterinarias.
CREATE TABLE IF NOT EXISTS especialidades (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    descripcion TEXT,
    activa BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS veterinaria_especialidades (
    veterinaria_id BIGINT NOT NULL REFERENCES veterinarias(id) ON DELETE CASCADE,
    especialidad_id BIGINT NOT NULL REFERENCES especialidades(id) ON DELETE RESTRICT,
    PRIMARY KEY (veterinaria_id, especialidad_id)
);
CREATE INDEX IF NOT EXISTS idx_vet_especialidades_especialidad ON veterinaria_especialidades (especialidad_id, veterinaria_id);

-- 6. Catálogos de servicios y relación con veterinarias.
CREATE TABLE IF NOT EXISTS servicios (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    descripcion TEXT,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS veterinaria_servicios (
    veterinaria_id BIGINT NOT NULL REFERENCES veterinarias(id) ON DELETE CASCADE,
    servicio_id BIGINT NOT NULL REFERENCES servicios(id) ON DELETE RESTRICT,
    disponible BOOLEAN NOT NULL DEFAULT TRUE,
    notas VARCHAR(250),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (veterinaria_id, servicio_id)
);
CREATE INDEX IF NOT EXISTS idx_vet_servicios_servicio ON veterinaria_servicios (servicio_id, veterinaria_id);

-- 7. Estado vigente de guardia: una fila por veterinaria.
-- 'desconocida' evita afirmar que está abierta cuando nadie confirmó el estado.
CREATE TABLE IF NOT EXISTS guardias (
    veterinaria_id BIGINT PRIMARY KEY REFERENCES veterinarias(id) ON DELETE CASCADE,
    estado VARCHAR(20) NOT NULL DEFAULT 'desconocida'
        CHECK (estado IN ('activa', 'inactiva', 'desconocida')),
    notas VARCHAR(500),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_por BIGINT REFERENCES usuarios(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_guardias_estado_actualizacion ON guardias (estado, actualizado_en DESC);

-- 8. Historial de cambios de guardia para auditoría y seguimiento.
CREATE TABLE IF NOT EXISTS historial_guardias (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    veterinaria_id BIGINT NOT NULL REFERENCES veterinarias(id) ON DELETE CASCADE,
    estado VARCHAR(20) NOT NULL CHECK (estado IN ('activa', 'inactiva', 'desconocida')),
    notas VARCHAR(500),
    cambiado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    cambiado_por BIGINT REFERENCES usuarios(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_historial_guardias_vet_fecha ON historial_guardias (veterinaria_id, cambiado_en DESC);

-- 8b. Comercios afines en el mapa (Pet Shops / Venta de comida y Farmacias veterinarias).
CREATE TABLE IF NOT EXISTS comercios (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(160) NOT NULL,
    categoria VARCHAR(30) NOT NULL CHECK (categoria IN ('comida', 'medicamentos')),
    direccion VARCHAR(220) NOT NULL,
    localidad VARCHAR(120) NOT NULL DEFAULT 'Formosa',
    horario VARCHAR(160) NOT NULL DEFAULT 'Lun a Sáb de 8:00 a 20:00 h',
    telefono VARCHAR(40) NOT NULL,
    descripcion TEXT,
    ubicacion GEOGRAPHY(POINT, 4326) NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_comercios_ubicacion ON comercios USING GIST (ubicacion);
CREATE INDEX IF NOT EXISTS idx_comercios_categoria ON comercios (categoria) WHERE activo = TRUE;

-- 9. Datos iniciales de catálogos: pueden ampliarse desde el backend.
INSERT INTO especialidades (nombre) VALUES
    ('Clínica general'), ('Traumatología'), ('Animales exóticos'),
    ('Cardiología'), ('Dermatología'), ('Oftalmología'), ('Neurología')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO servicios (nombre) VALUES
    ('Guardia 24 horas'), ('Radiografía'), ('Ecografía'), ('Laboratorio'),
    ('Quirófano'), ('Internación'), ('Odontología'), ('Vacunación'),
    ('Análisis clínicos'), ('Ambulancia veterinaria'), ('Atención a domicilio')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO veterinarias (
    nombre,
    slug,
    descripcion,
    telefono,
    direccion,
    localidad,
    provincia,
    ubicacion
)
VALUES (
    'Veterinaria de Prueba',
    'veterinaria-de-prueba',
    'Centro veterinario para pruebas del sistema',
    '3704000000',
    'Dirección de ejemplo',
    'Formosa',
    'Formosa',
    ST_SetSRID(
        ST_MakePoint(-58.1781, -26.1849),
        4326
    )::geography
)
ON CONFLICT (slug) DO NOTHING;

-- Ejemplo de ubicación (NO es una veterinaria real):
-- ST_SetSRID(ST_MakePoint(longitud, latitud), 4326)::geography
-- Importante: primero longitud, después latitud.
