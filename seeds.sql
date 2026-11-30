-- Seeds para veterinarias de prueba en Formosa
SET client_encoding = 'UTF8';

ALTER TABLE veterinarias ADD COLUMN IF NOT EXISTS precio_consulta NUMERIC(10, 2) DEFAULT 15000;

INSERT INTO veterinarias (nombre, slug, descripcion, telefono, email_contacto, direccion, localidad, provincia, precio_consulta, ubicacion, activa, verificada)
VALUES 
(
    'Hospital Veterinario Central',
    'hospital-veterinario-central',
    'Centro de alta complejidad con atención de urgencias 24 horas, quirófano y terapia intensiva.',
    '+543704428999',
    'contacto@vetcentral.com.ar',
    'Av. 25 de Mayo 450',
    'Formosa',
    'Formosa',
    18000,
    ST_SetSRID(ST_MakePoint(-58.1750, -26.1820), 4326)::geography,
    TRUE,
    TRUE
),
(
    'Clínica Veterinaria San Martín',
    'clinica-veterinaria-san-martin',
    'Especialistas en traumatología, cirugía ortopédica y atención de animales no convencionales/exóticos.',
    '+543704451234',
    'urgencias@vetsanmartin.com',
    'Av. Gutnisky 2100',
    'Formosa',
    'Formosa',
    16500,
    ST_SetSRID(ST_MakePoint(-58.1920, -26.1950), 4326)::geography,
    TRUE,
    TRUE
),
(
    'Centro Veterinario del Norte',
    'centro-veterinario-del-norte',
    'Consultorio general, laboratorio de análisis clínicos y planes de vacunación.',
    '+543704435678',
    'info@vetnorte.com',
    'Av. Italia 1250',
    'Formosa',
    'Formosa',
    12500,
    ST_SetSRID(ST_MakePoint(-58.1690, -26.1710), 4326)::geography,
    TRUE,
    TRUE
)
ON CONFLICT (slug) DO UPDATE
SET nombre = EXCLUDED.nombre,
    descripcion = EXCLUDED.descripcion,
    telefono = EXCLUDED.telefono,
    direccion = EXCLUDED.direccion,
    precio_consulta = EXCLUDED.precio_consulta,
    ubicacion = EXCLUDED.ubicacion;

-- Guardias vigentes
INSERT INTO guardias (veterinaria_id, estado, notas, actualizado_en)
SELECT id, 'activa', 'Guardia presencial 24hs con cirujano y traumatólogo de turno.', NOW()
FROM veterinarias WHERE slug = 'hospital-veterinario-central'
ON CONFLICT (veterinaria_id) DO UPDATE SET estado = EXCLUDED.estado, notas = EXCLUDED.notas;

INSERT INTO guardias (veterinaria_id, estado, notas, actualizado_en)
SELECT id, 'activa', 'Guardia abierta. Especialista en exóticos disponible.', NOW()
FROM veterinarias WHERE slug = 'clinica-veterinaria-san-martin'
ON CONFLICT (veterinaria_id) DO UPDATE SET estado = EXCLUDED.estado, notas = EXCLUDED.notas;

INSERT INTO guardias (veterinaria_id, estado, notas, actualizado_en)
SELECT id, 'inactiva', 'Guardia cerrada hasta las 08:00 hs.', NOW()
FROM veterinarias WHERE slug = 'centro-veterinario-del-norte'
ON CONFLICT (veterinaria_id) DO UPDATE SET estado = EXCLUDED.estado, notas = EXCLUDED.notas;

INSERT INTO guardias (veterinaria_id, estado, notas, actualizado_en)
SELECT id, 'activa', 'Guardia nocturna activa con internación.', NOW()
FROM veterinarias WHERE slug = 'veterinaria-de-prueba'
ON CONFLICT (veterinaria_id) DO UPDATE SET estado = EXCLUDED.estado, notas = EXCLUDED.notas;

UPDATE veterinarias
SET nombre = 'Veterinaria Panda 24h',
    descripcion = 'Centro de urgencias clínicas, internación y diagnóstico por imágenes las 24 horas.',
    telefono = '+543704491122',
    direccion = 'Av. González Lelong 850',
    precio_consulta = 15000,
    ubicacion = ST_SetSRID(ST_MakePoint(-58.1835, -26.1785), 4326)::geography
WHERE slug = 'veterinaria-de-prueba';

-- Especialidades por veterinaria
-- Hospital Vet Central: Clínica General (1), Traumatología (2), Cardiología (4)
INSERT INTO veterinaria_especialidades (veterinaria_id, especialidad_id)
SELECT v.id, e.id
FROM veterinarias v, especialidades e
WHERE v.slug = 'hospital-veterinario-central' AND e.nombre IN ('Clínica general', 'Traumatología', 'Cardiología')
ON CONFLICT DO NOTHING;

-- Vet San Martín: Traumatología (2), Animales exóticos (3)
INSERT INTO veterinaria_especialidades (veterinaria_id, especialidad_id)
SELECT v.id, e.id
FROM veterinarias v, especialidades e
WHERE v.slug = 'clinica-veterinaria-san-martin' AND e.nombre IN ('Traumatología', 'Animales exóticos')
ON CONFLICT DO NOTHING;

-- Centro Vet del Norte: Clínica general (1), Dermatología (5)
INSERT INTO veterinaria_especialidades (veterinaria_id, especialidad_id)
SELECT v.id, e.id
FROM veterinarias v, especialidades e
WHERE v.slug = 'centro-veterinario-del-norte' AND e.nombre IN ('Clínica general', 'Dermatología')
ON CONFLICT DO NOTHING;

-- Servicios por veterinaria
INSERT INTO servicios (nombre) VALUES ('Atención a domicilio') ON CONFLICT (nombre) DO NOTHING;

-- Hospital Vet Central: Guardia 24 horas, Quirófano, Radiografía, Internación, Ambulancia veterinaria, Atención a domicilio
INSERT INTO veterinaria_servicios (veterinaria_id, servicio_id, disponible)
SELECT v.id, s.id, TRUE
FROM veterinarias v, servicios s
WHERE v.slug = 'hospital-veterinario-central' AND s.nombre IN ('Guardia 24 horas', 'Quirófano', 'Radiografía', 'Internación', 'Ambulancia veterinaria', 'Atención a domicilio')
ON CONFLICT DO NOTHING;

-- Vet San Martín: Guardia 24 horas, Quirófano, Ecografía, Laboratorio, Atención a domicilio
INSERT INTO veterinaria_servicios (veterinaria_id, servicio_id, disponible)
SELECT v.id, s.id, TRUE
FROM veterinarias v, servicios s
WHERE v.slug = 'clinica-veterinaria-san-martin' AND s.nombre IN ('Guardia 24 horas', 'Quirófano', 'Ecografía', 'Laboratorio', 'Atención a domicilio')
ON CONFLICT DO NOTHING;

-- Vet Panda 24h: Guardia 24 horas, Internación, Ambulancia veterinaria
INSERT INTO veterinaria_servicios (veterinaria_id, servicio_id, disponible)
SELECT v.id, s.id, TRUE
FROM veterinarias v, servicios s
WHERE v.slug = 'veterinaria-de-prueba' AND s.nombre IN ('Guardia 24 horas', 'Internación', 'Ambulancia veterinaria')
ON CONFLICT DO NOTHING;

-- Centro Vet del Norte: Vacunación, Análisis clínicos
INSERT INTO veterinaria_servicios (veterinaria_id, servicio_id, disponible)
SELECT v.id, s.id, TRUE
FROM veterinarias v, servicios s
WHERE v.slug = 'centro-veterinario-del-norte' AND s.nombre IN ('Vacunación', 'Análisis clínicos')
ON CONFLICT DO NOTHING;

-- Usuario de prueba para tutores de mascotas (Password: 123456)
INSERT INTO usuarios (nombre, email, password_hash, rol, telefono, activo)
VALUES (
    'Juan Sola',
    'juan.sola@email.com',
    '$2b$10$OM6EgNd/EWDIH2WeqJrTfOlWKnDuTsAvNOu9OuMTJ8ExmitBG7NJ6',
    'usuario',
    '+543704123456',
    TRUE
),
(
    'Administrador General',
    'admin@urgenciaspeludas.com',
    '$2b$10$OM6EgNd/EWDIH2WeqJrTfOlWKnDuTsAvNOu9OuMTJ8ExmitBG7NJ6',
    'admin',
    '+543704999999',
    TRUE
)
ON CONFLICT (email) DO UPDATE
SET password_hash = EXCLUDED.password_hash,
    rol = EXCLUDED.rol,
    telefono = EXCLUDED.telefono;

-- Comercios iniciales (Pet Shop y Farmacia Veterinaria)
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

INSERT INTO comercios (nombre, categoria, direccion, localidad, horario, telefono, descripcion, ubicacion, activo)
SELECT
    'Pet Shop y Forrajería El Peludo',
    'comida',
    'Av. 9 de Julio 620',
    'Formosa',
    'Lun a Sáb de 8:00 a 21:00 h',
    '+543704411001',
    'Venta de alimentos balanceados, dietas medicadas (renal, urinaria, gastrointestinal) y suplementos nutricionales.',
    ST_SetSRID(ST_MakePoint(-58.1715, -26.1812), 4326)::geography,
    TRUE
WHERE NOT EXISTS (SELECT 1 FROM comercios WHERE nombre = 'Pet Shop y Forrajería El Peludo');

INSERT INTO comercios (nombre, categoria, direccion, localidad, horario, telefono, descripcion, ubicacion, activo)
SELECT
    'Farmacia Veterinaria Formosa',
    'medicamentos',
    'España 480',
    'Formosa',
    'Todos los días de 8:00 a 22:00 h',
    '+543704411002',
    'Venta de medicamentos veterinarios, antibióticos, analgésicos, descartables e insumos para urgencias.',
    ST_SetSRID(ST_MakePoint(-58.1742, -26.1868), 4326)::geography,
    TRUE
WHERE NOT EXISTS (SELECT 1 FROM comercios WHERE nombre = 'Farmacia Veterinaria Formosa');




