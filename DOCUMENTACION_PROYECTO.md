# Documentación Técnica y Funcional del Proyecto: UrgenciasPeludas

> **Sistema Multiplataforma (Móvil y Web) de Geolocalización en Tiempo Real de Guardias Veterinarias 24 hs, Pet Shops y Farmacias Veterinarias.**
> - **Stack Principal:** React Native 0.88 (Expo SDK 58 + Expo Router) · Node.js + Express 5.3.0 · PostgreSQL 17 + PostGIS 3.6 (Docker) · Leaflet 1.9.4 + OpenStreetMap.

---

# BLOQUE 1: PLANIFICACIÓN Y DISEÑO DE NEGOCIO

## 1. Objetivos del Sistema (Metodología SMART)

### Objetivo General
Desarrollar, validar y desplegar antes de la finalización del ciclo lectivo (en un plazo máximo de **16 semanas**) una aplicación móvil y web multiplataforma (**UrgenciasPeludas**) que permita a los tutores de mascotas de la ciudad de **Formosa** localizar en tiempo real y en **menos de 3 segundos** la clínica veterinaria con guardia 24 horas activa más cercana a su posición GPS, consultar el **precio referencial de la consulta**, filtrar por especialidades, servicios de movilidad (*atención a domicilio* y *ambulancia*) y visualizar comercios afines (**Pet Shops** y **Farmacias Veterinarias**), incluyendo un **Panel de Administrador** para la gestión integral del padrón en vivo.

| Criterio SMART | Aplicación en UrgenciasPeludas |
| :--- | :--- |
| **S — Específico (Specific)** | Localización geoespacial en tiempo real de guardias veterinarias 24 hs, consulta de precios de atención, filtros clínicos/movilidad, capa de Pet Shops/Farmacias y Panel de Administración protegido por roles. |
| **M — Medible (Measurable)** | Tiempo de respuesta de consultas espaciales `< 100 ms` en base de datos y renderizado total en `< 3 segundos`; precisión de distancia en kilómetros con 2 decimales (`SRID 4326`); 11 tablas normalizadas y 12 endpoints REST operativos. |
| **A — Alcanzable (Achievable)** | Construido con tecnologías Open Source maduras (`React Native + Expo`, `Node.js + Express`, `PostgreSQL + PostGIS` en `Docker` y `Leaflet`) sin dependencia de licencias ni APIs comerciales pagas. |
| **R — Relevante (Relevant)** | Resuelve una problemática crítica de salud y bienestar animal: la pérdida de minutos vitales durante emergencias nocturnas o en días feriados por falta de información centralizada y confiable. |
| **T — Tiempo límite (Time-bound)** | Planificado y ejecutado en **16 semanas** divididas en 4 fases incrementales dentro del calendario académico. |

### Objetivos Específicos
1. **Modelar e implementar una base de datos relacional y geoespacial en contenedor:** Diseñar un esquema de **11 tablas** en **PostgreSQL 17** con la extensión **PostGIS 3.6** (`schema.sql`), empaquetado en **Docker Compose** (`compose.yml`), utilizando el tipo espacial `GEOGRAPHY(POINT, 4326)` e índices espaciales `GIST` para almacenar clínicas veterinarias, precios de consulta, estados de guardia, auditoría histórica y comercios afines.
2. **Construir una API RESTful segura y transaccional en Node.js y Express:** Desarrollar los controladores y rutas (`backend/src/`) para el cálculo de distancias y radios de cercanía en kilómetros (`ST_Distance` y `ST_DWithin`), filtrado multicriterio y operaciones CRUD transaccionales (`BEGIN` / `COMMIT` / `ROLLBACK`) para el alta y baja lógica de veterinarias, pet shops y farmacias.
3. **Implementar autenticación criptográfica y control de acceso basado en roles (RBAC):** Proteger las cuentas y rutas administrativas mediante hashing de contraseñas con `bcryptjs` (10 rondas de *salt*), sesiones firmadas con `JSON Web Tokens (JWT)` y middlewares de autorización (`verificarToken` y `verificarAdmin`).
4. **Desarrollar la aplicación multiplataforma (Mobile & Web) con diseño para emergencias:** Construir la interfaz en **React Native, TypeScript y Expo Router** con soporte nativo para **Modo Claro / Modo Oscuro**, mapa interactivo **Leaflet** con trazado de ruta, **Botón de Emergencia Inmediata** (que selecciona automáticamente la guardia abierta más cercana), visualización del **precio de consulta** y llamada directa (`tel:`).
5. **Integrar un Panel de Administrador en la aplicación:** Proveer una vista exclusiva para usuarios con rol `'admin'` (`AdminVeterinariasPanel.tsx`) que permita registrar nuevas veterinarias con su precio de consulta, especialidades, servicios y coordenadas GPS, alternar en un toque el estado de guardia 24 hs (`activa` / `inactiva`) y agregar o eliminar **Pet Shops** y **Farmacias Veterinarias** del mapa.

---

## 2. Alcance y Límites del Proyecto

### 2.1. Funcionalidades Incluidas (Dentro del Alcance)
- **Geolocalización GPS en tiempo real y Mapa Interactivo:** Obtención de coordenadas del dispositivo (`expo-location`) con *fallback* automático al centro de Formosa (`-26.1849, -58.1731`), pines diferenciados por estado de guardia (`+` verde para guardia activa, gris para inactiva, rojo para seleccionada) y trazado de línea punteada de ruta.
- **Botón de Emergencia Inmediata (Bypass sin registro):** Acceso de un toque desde la portada o desde el perfil que localiza automáticamente la clínica con `estado_guardia = 'activa'` a menor distancia en kilómetros y despliega su modal de llamado inmediato.
- **Visualización del Precio de Consulta Veterinaria:** Cada veterinaria informa su valor referencial de consulta (en pesos argentinos, ej. `$15.000`, `$18.000`) tanto en las tarjetas del listado y directorio como en el popup del mapa y en la ficha detallada.
- **Motor de Búsqueda y Filtros Combinados:**
  - Switch rápido de **"Guardia 24 h"**.
  - Filtros de movilidad: **"Atiende a domicilio"** y **"Con móvil / ambulancia"**.
  - Filtros por catálogo de **Especialidades** (*Clínica general, Traumatología, Animales exóticos, Cardiología, Dermatología, Oftalmología, Neurología*) y **Servicios** (*Guardia 24 horas, Quirófano, Radiografía, Ecografía, Laboratorio, Internación, Odontología, Vacunación, Análisis clínicos, Ambulancia veterinaria, Atención a domicilio*).
  - Búsqueda por texto libre (`ILIKE` por nombre, dirección, especialidad o servicio).
- **Capa Interactiva de Pet Shops y Farmacias Veterinarias:** Barra superior en el mapa (`MapPlacesBar.tsx`) que permite mostrar, ocultar y enfocar en el mapa comercios de **venta de alimentos balanceados (`🦴 Pet Shops`)** y **venta de insumos/fármacos (`💊 Farmacias`)**.
- **Autenticación JWT y Modo Invitado:** Registro de tutores, inicio de sesión con persistencia local, cuentas rápidas de demostración (*Tutor* y *Administrador*) y acceso libre como invitado para no bloquear emergencias.
- **Panel de Administrador Completo (`rol = 'admin'`):**
  - **Gestión de Veterinarias:** Alta de nuevas clínicas con nombre, teléfono, dirección, **precio de consulta**, coordenadas GPS (con botón *"Usar mi ubicación GPS actual"* y *chips de zonas rápidas de Formosa*), estado de guardia inicial y selección múltiple de especialidades y servicios; cambio de estado de guardia en 1 toque (`activa` / `inactiva`) con auditoría en `historial_guardias`; y baja lógica de clínicas.
  - **Gestión de Pet Shops y Farmacias:** Alta de nuevos comercios clasificados por rubro (`comida` o `medicamentos`), dirección, horario, teléfono, descripción y coordenadas GPS, con impacto inmediato en el mapa, además de eliminación lógica.

### 2.2. Funcionalidades Excluidas (Fuera del Alcance en v1.0)
- **Pasarela de pagos electrónicos o cobro dentro de la app:** El precio de consulta exhibido es informativo/referencial; el pago se realiza directamente en la clínica veterinaria.
- **Historia clínica digital de las mascotas o reserva de turnos programados:** La aplicación está enfocada exclusivamente en la respuesta rápida ante **urgencias**, guardias activas y localización de insumos.
- **Telemedicina por videollamada integrada:** El contacto de urgencia se ejecuta mediante llamada telefónica directa (`Linking -> tel:`) y navegación GPS externa (Google Maps / Apple Maps) para garantizar comunicación aún con baja señal de datos móviles.

### 2.3. Restricciones del Proyecto
- **Infraestructura de ejecución local mediante Docker:** La base de datos PostgreSQL + PostGIS se ejecuta en un contenedor Docker local (`veterinaria_db` en el puerto `5432`) para garantizar portabilidad en el entorno académico sin depender de servidores cloud pagos.
- **Presupuesto de licencias \$0 (Open Source):** Se descartó el uso de APIs comerciales con requerimiento de tarjeta de crédito (como Google Maps Platform), implementando una arquitectura cartográfica libre con **Leaflet + OpenStreetMap** y cálculo matemático espacial propio en **PostGIS**.
- **Tiempo académico acotado:** El ciclo completo de análisis, diseño, codificación, pruebas y documentación se ajustó al calendario lectivo de 16 semanas.

---

## 3. Beneficios Esperados

1. **Reducción drástica del tiempo de respuesta ante emergencias críticas (Impacto en Bienestar Animal):**
   Sustituye una búsqueda manual y caótica de 30 a 40 minutos en redes sociales o llamando a consultorios cerrados por una localización precisa en **menos de 3 segundos**, factor determinante en cuadros de envenenamiento, atropellamientos, torsión gástrica o descompensaciones nocturnas.
2. **Transparencia económica y clínica para el tutor de la mascota:**
   Al informar de antemano el **precio referencial de la consulta**, si la clínica cuenta con **atención a domicilio**, **ambulancia de traslado**, **quirófano** o especialista en **animales exóticos**, el tutor toma decisiones informadas sin desplazamientos fallidos.
3. **Digitalización y autogestión en tiempo real del padrón veterinario:**
   A través del **Panel de Administrador**, la activación o cierre de una guardia 24 hs y la incorporación de nuevas veterinarias, pet shops o farmacias se reflejan instantáneamente en los teléfonos de todos los usuarios, eliminando los cronogramas estáticos en PDF o folletos que quedan obsoletos.
4. **Visibilidad integral del ecosistema de salud animal local:**
   Conecta en un único mapa interactivo a las clínicas de urgencia con las **farmacias veterinarias** y **pet shops**, facilitando que tras una atención de guardia el tutor encuentre dónde adquirir la medicación o el alimento terapéutico recetado.

---

## 4. Diagrama de Gantt (Planificación Temporal y Responsables)

El proyecto se estructuró en **16 semanas (4 meses)** divididas en **5 etapas principales**, asignando responsabilidades específicas por área técnica:

### 4.1. Cronograma General de Ejecución (16 Semanas)

| ID | Fase / Tarea Principal | Responsable(s) | Mes 1 (S1-S4) | Mes 2 (S5-S8) | Mes 3 (S9-S12) | Mes 4 (S13-S16) | Entregable Verificable |
| :-: | :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **F1** | **1. Investigación y Análisis de Requisitos** | Analista Funcional / Líder de Proyecto | `████` (S1-S2) | | | | DRU, Casos de Uso y Relevamiento en Formosa |
| **F2** | **2. Diseño de Base de Datos Geoespacial** | Arquitecto de Datos / Dev Backend | `░░██` (S3-S4) | | | | Contenedor Docker PostGIS, `schema.sql` (11 tablas) e índices `GIST` |
| **F3** | **3. Desarrollo del Backend (API REST + JWT)** | Desarrollador Backend | | `████` (S5-S8) | | | API Express (`app.js`), Auth JWT/Bcrypt, Endpoints PostGIS y Admin |
| **F4** | **4. Desarrollo Frontend (App Móvil y Web)** | Desarrollador Mobile / UI | | `░░██` (S7-S8) | `████` (S9-S12) | | App Expo Router, Mapa Leaflet, Precios de Consulta y Panel Admin |
| **F5** | **5. Pruebas, Documentación y Despliegue** | Equipo Full-Stack / QA | | | | `████` (S13-S16) | Pruebas PostGIS/API, Manual de Usuario y Versión 1.0 Final |

### 4.2. Diagrama Visual de Flujo Temporal y Dependencias

```mermaid
flowchart LR
    subgraph M1["Mes 1 (Semanas 1 a 4)"]
        T1["F1: Investigación y DRU (S1-S2)"] --> T2["F2: Diseño BD PostGIS + Docker (S3-S4)"]
    end

    subgraph M2["Mes 2 (Semanas 5 a 8)"]
        T2 --> T3["F3.1: API Auth JWT + Middlewares Rol (S5-S6)"]
        T3 --> T4["F3.2: Endpoints Espaciales y CRUD Admin (S7-S8)"]
    end

    subgraph M3["Mes 3 (Semanas 9 a 12)"]
        T4 --> T5["F4.1: Mapa Leaflet + Buscador y Filtros (S9-S10)"]
        T5 --> T6["F4.2: Panel Admin + Pet Shops/Farmacias + Precios (S11-S12)"]
    end

    subgraph M4["Mes 4 (Semanas 13 a 16)"]
        T6 --> T7["F5.1: Testing Integración y Tipado TS (S13-S14)"]
        T7 --> T8["F5.2: Despliegue y Documentación Final (S15-S16)"]
    end
```

---

# BLOQUE 2: REQUISITOS Y MODELADO CONCEPTUAL

## 5. Documento de Requisitos del Usuario (DRU)

### 5.1. Requisitos Funcionales (Historias de Usuario en Lenguaje Natural)
- **RF-01 (Emergencia en un toque):** *Como tutor de una mascota en situación de emergencia*, quiero presionar un botón destacado de **"Llevame a la guardia abierta más cercana"** sin tener que registrarme, para que la aplicación me muestre inmediatamente a qué clínica acudir y me permita llamar por teléfono con un solo toque.
- **RF-02 (Mapa interactivo y distancia real):** *Como usuario*, quiero ver mi ubicación actual en el mapa junto con los pines de las veterinarias cercanas y una línea que marque el recorrido, para saber a cuántos kilómetros y minutos en auto se encuentra cada centro.
- **RF-03 (Consulta de precio de atención):** *Como tutor de mascota*, quiero ver el **precio de consulta** de cada veterinaria en la tarjeta de resultados, en el mapa y en la ficha informativa, para conocer el costo referencial de atención antes de trasladarme.
- **RF-04 (Filtros por Guardia 24 h, Especialidad, Servicio y Movilidad):** *Como usuario*, quiero poder filtrar las veterinarias que estén de **Guardia 24 h**, que atiendan una especialidad específica (ej. *Traumatología* o *Animales exóticos*) o que cuenten con **atención a domicilio** o **móvil/ambulancia**, para acudir únicamente a un centro que pueda resolver el cuadro de mi mascota.
- **RF-05 (Localización de Pet Shops y Farmacias Veterinarias):** *Como usuario*, quiero activar o enfocar en el mapa los puntos de **Pet Shops (venta de comida/alimentos medicados)** y **Farmacias Veterinarias (medicamentos)**, para saber dónde comprar insumos cerca de mi ubicación.
- **RF-06 (Registro e Inicio de Sesión):** *Como usuario*, quiero poder crear una cuenta con mi nombre, correo, teléfono y contraseña (o iniciar sesión rápidamente), para guardar mis preferencias en la aplicación.
- **RF-07 (Panel de Administrador — Alta y Baja de Veterinarias):** *Como administrador del sistema*, quiero contar con un apartado exclusivo en la aplicación donde pueda **agregar nuevas veterinarias** indicando su nombre, dirección, teléfono, **precio de consulta**, coordenadas GPS, estado de guardia, especialidades y servicios, o dar de baja clínicas inactivas.
- **RF-08 (Panel de Administrador — Gestión de Guardias 24 hs en vivo):** *Como administrador*, quiero poder activar o desactivar con un solo botón la guardia 24 horas de cualquier clínica registrada, para mantener el mapa actualizado en tiempo real y guardar un historial de auditoría de cada cambio.
- **RF-09 (Panel de Administrador — Alta y Baja de Pet Shops y Farmacias):** *Como administrador*, quiero poder agregar nuevos **Pet Shops** y **Farmacias Veterinarias** desde el panel de administración indicando su rubro, horario, dirección, teléfono y coordenadas, para que aparezcan inmediatamente con sus pines `🦴` y `💊` en el mapa.

### 5.2. Requisitos No Funcionales (Atributos de Calidad)
- **RNF-01 (Rendimiento y Velocidad):** Las búsquedas geoespaciales y el filtrado de clínicas deben responder en **menos de 2 a 3 segundos** gracias al uso de índices espaciales `GIST` en PostGIS.
- **RNF-02 (Usabilidad bajo Estrés y Modo Oscuro):** La interfaz debe ofrecer alto contraste visual, botones de acción grandes y soporte completo para **Modo Claro y Modo Oscuro** (`ThemeContext.tsx`) para facilitar la lectura durante urgencias nocturnas sin cansar la vista.
- **RNF-03 (Seguridad y Control de Roles):** Las contraseñas deben almacenarse hasheadas con `bcrypt`, las sesiones deben validarse mediante `JWT` y las acciones de creación, modificación o baja de veterinarias y comercios deben estar restringidas exclusivamente a usuarios con `rol = 'admin'`.
- **RNF-04 (Portabilidad Multiplataforma):** La aplicación debe funcionar a partir de un único código fuente tanto en teléfonos **Android / iOS** como en **navegadores Web**, sincronizando cambios entre el Panel de Administrador y el mapa al cambiar de pestaña (`useFocusEffect`).

---

## 6. Diagramas de Casos de Uso (UML)

El sistema contempla tres actores principales:
1. **Tutor de Mascota / Invitado:** Utiliza las funciones públicas de emergencia, mapa, directorio, visualización de precios y filtros.
2. **Administrador (`rol = 'admin'`):** Hereda las capacidades del usuario autenticado y accede al **Panel de Administrador** para gestionar veterinarias, guardias, precios de consulta, pet shops y farmacias.
3. **Motor Geoespacial PostGIS / GPS (Actor Secundario / Sistema):** Provee las coordenadas del dispositivo y resuelve los cálculos espaciales `ST_DWithin` y `ST_Distance`.

```mermaid
flowchart LR
    Tutor(["👤 Tutor de Mascota / Invitado"])
    Admin(["🛡️ Administrador (rol: admin)"])
    PostGIS(["🌐 Motor PostGIS / GPS"])

    subgraph Sistema["Sistema UrgenciasPeludas (App Móvil / Web + API REST)"]
        UC1(["UC-01: Acceder a Guardia Abierta Más Cercana (1 Toque)"])
        UC2(["UC-02: Explorar Mapa Interactivo, Rutas y Pines"])
        UC3(["UC-03: Filtrar por Guardia 24h, Especialidad, Servicio y Movilidad"])
        UC4(["UC-04: Consultar Ficha Detallada y Precio de Consulta"])
        UC5(["UC-05: Llamar a Guardia (tel:) o Abrir Navegación GPS"])
        UC6(["UC-06: Visualizar / Ocultar Pet Shops y Farmacias en Mapa"])
        UC7(["UC-07: Registrarse / Iniciar Sesión con JWT"])
        UC8(["UC-08: Agregar o Dar de Baja Veterinarias y Precio de Consulta"])
        UC9(["UC-09: Activar / Desactivar Guardia 24h con Auditoría"])
        UC10(["UC-10: Agregar o Eliminar Pet Shops y Farmacias"])
    end

    Tutor --> UC1
    Tutor --> UC2
    Tutor --> UC3
    Tutor --> UC4
    Tutor --> UC5
    Tutor --> UC6
    Tutor --> UC7

    Admin --> UC7
    Admin --> UC8
    Admin --> UC9
    Admin --> UC10

    UC1 --> PostGIS
    UC2 --> PostGIS
    UC8 --> PostGIS
    UC10 --> PostGIS
```

---

# BLOQUE 3: ARQUITECTURA Y ESPECIFICACIONES TÉCNICAS

## 7. Documento de Especificaciones Técnicas (DET)

### 7.1. Arquitectura del Sistema (Modelo Cliente-Servidor en 3 Capas)
**UrgenciasPeludas** implementa una arquitectura **Cliente-Servidor desacoplada en tres capas** que se comunican mediante peticiones HTTP/REST con carga útil en formato `JSON`:

1. **Capa de Presentación (Cliente Móvil y Web — Frontend):**
   Desarrollada en **React Native con Expo Router**. Gestiona el estado global de sesión (`AuthContext.tsx`) y apariencia (`ThemeContext.tsx`), obtiene la posición satelital mediante `expo-location` (`useLocation.ts`), consume la API REST a través del servicio centralizado `api.ts` (con autodetección de IP LAN, túnel Expo, emulador Android `10.0.2.2` o entorno Web) y renderiza el motor cartográfico **Leaflet** dentro de un contenedor híbrido (`InteractiveMap.tsx` para nativo vía `WebView` e `InteractiveMap.web.tsx` para navegadores).
2. **Capa de Lógica de Negocio (Servidor de Aplicaciones — Backend API REST):**
   Construida sobre **Node.js** y **Express.js**. Expone los endpoints bajo el prefijo `/api/v1`, valida parámetros de entrada, protege las rutas administrativas con middlewares JWT (`auth.middleware.js`) y ejecuta transacciones SQL parametrizadas mediante un *Pool de Conexiones* (`pg.Pool`).
3. **Capa de Persistencia y Motor Espacial (Base de Datos — Docker):**
   Ejecuta **PostgreSQL 17** con la extensión **PostGIS 3.6** dentro de un contenedor Docker (`compose.yml`). Resuelve en el motor de base de datos las operaciones trigonométricas sobre el elipsoide terrestre (`WGS 84 / SRID 4326`), retornando distancias exactas en kilómetros y coordenadas listas para graficar.

```mermaid
flowchart LR
    subgraph Cliente["Capa 1: Cliente Multiplataforma (Expo / React Native)"]
        UI["Pantallas Expo Router\n(index, explore, auth)"]
        AdminUI["Panel de Administrador\n(AdminVeterinariasPanel.tsx)"]
        Leaflet["Mapa Interactivo Leaflet\n(OpenStreetMap Tiles)"]
        APIClient["Cliente HTTP (api.ts)"]
        UI --> APIClient
        AdminUI --> APIClient
        UI --> Leaflet
    end

    subgraph Servidor["Capa 2: Backend API REST (Node.js + Express 5)"]
        Router["Rutas REST (/api/v1/*)"]
        AuthMW["Middleware JWT y Rol\n(verificarToken / verificarAdmin)"]
        Controllers["Controladores\n(veterinarias, comercios, auth)"]
        Pool["Connection Pool (node-postgres)"]
        Router --> AuthMW --> Controllers --> Pool
    end

    subgraph Datos["Capa 3: Base de Datos Espacial (Docker)"]
        PG[("PostgreSQL 17 + PostGIS 3.6\n11 Tablas Relacionales\nÍndices Espaciales GIST")]
    end

    APIClient <-->|"HTTP / JSON + Bearer JWT"| Router
    Pool <-->|"SQL Parametrizado ($1..$n)\nST_DWithin / ST_Distance"| PG
```

### 7.2. Stack Tecnológico y Versiones Exactas

| Capa / Categoría | Tecnología / Librería | Versión Exacta | Propósito Técnico en el Proyecto |
| :--- | :--- | :---: | :--- |
| **Frontend Core** | `React` / `React Native` | `19.3.0` / `0.88.1` | Construcción de componentes nativos multiplataforma (Android, iOS, Web). |
| **Framework & Routing** | `Expo SDK` / `expo-router` | `~58.0.0` / `~58.0.5` | Enrutamiento basado en archivos (`src/app/`) y empaquetado multiplataforma. |
| **Lenguaje Frontend** | `TypeScript` | `~5.9.2` | Tipado estático de interfaces (`Veterinaria`, `ComercioMapa`, `Usuario`). |
| **Geolocalización y Mapa** | `expo-location` + `Leaflet` + `react-native-webview` | `~58.0.4` / `1.9.4` / `14.1.2` | Obtención de coordenadas GPS y renderizado de mapas OpenStreetMap con rutas. |
| **Backend Runtime & Web** | `Node.js` + `Express.js` | `20+ LTS` / `^5.3.0` | Servidor HTTP RESTful, manejo de rutas y middlewares. |
| **Seguridad Backend** | `jsonwebtoken` + `bcryptjs` + `cors` | `^9.0.2` / `^2.4.3` / `^2.8.7` | Firma y verificación de tokens JWT, hashing de contraseñas y políticas CORS. |
| **Driver Base de Datos** | `pg` (`node-postgres`) | `^8.21.3` | Pool de conexiones asíncronas y consultas SQL parametrizadas. |
| **Motor de Base de Datos** | `PostgreSQL` + `PostGIS` | `17` + `3.6` (`postgis/postgis:17-3.6`) | Almacenamiento relacional y cálculo espacial `GEOGRAPHY(POINT, 4326)`. |
| **Contenerización** | `Docker` & `Docker Compose` | `Compose v2` | Orquestación de la base de datos y persistencia en volumen `veterinaria_data`. |

---

## 8. Contrato y Documentación de la API (Endpoints)

Todas las rutas tienen como URL base `http://<HOST>:3000/api/v1`. Las rutas marcadas con 🔒 requieren el encabezado `Authorization: Bearer <token_jwt>` de un usuario con `rol: "admin"`.

| Método | URL | Descripción | Request Body / Query Params (JSON) | Response (JSON) / HTTP Status |
| :---: | :--- | :--- | :--- | :--- |
| **GET** | `/api/v1/salud` | Verifica conexión activa con PostgreSQL y versión de PostGIS. | *Ninguno* | `200 OK` -> `{"estado": "Conectado", "baseDatos": "veterinaria", "postgis": "POSTGIS=\"3.6...\""}`<br>`500 Internal Error` |
| **POST** | `/api/v1/auth/register` | Registra un nuevo usuario tutor con contraseña encriptada con `bcrypt`. | `{"nombre": "Ana Gómez", "email": "ana@mail.com", "password": "123456", "telefono": "3704112233"}` | `201 Created` -> `{"mensaje": "Usuario registrado...", "token": "eyJhbG...", "user": {"id": 3, "nombre": "Ana Gómez", "rol": "usuario"}}`<br>`400 Bad Request` · `409 Conflict` |
| **POST** | `/api/v1/auth/login` | Autentica a un tutor o administrador y retorna un JWT válido por 7 días. | `{"email": "admin@urgenciaspeludas.com", "password": "123456"}` | `200 OK` -> `{"mensaje": "Inicio de sesión exitoso", "token": "eyJhbG...", "user": {"id": 2, "nombre": "Administrador General", "rol": "admin"}}`<br>`401 Unauthorized` · `403 Forbidden` |
| **GET** | `/api/v1/auth/me` | Valida el token JWT actual y devuelve los datos frescos del perfil. | Header: `Authorization: Bearer <JWT>` | `200 OK` -> `{"user": {"id": 2, "nombre": "Administrador General", "email": "admin@urgenciaspeludas.com", "rol": "admin"}}`<br>`401 Unauthorized` |
| **GET** | `/api/v1/veterinarias` | Lista veterinarias activas filtradas por radio GPS (`ST_DWithin`), guardia 24h, especialidad, servicio o texto, incluyendo `precio_consulta` y `distancia_km`. | Query Params opcionales:<br>`?lat=-26.1849&lng=-58.1731&radio=25&guardia24=true&especialidad_id=2&servicio_id=5&q=central` | `200 OK` -> `[{"id": 1, "nombre": "Hospital Veterinario Central", "direccion": "Av. 25 de Mayo 450", "telefono": "+543704428999", "precio_consulta": "18000.00", "latitud": -26.182, "longitud": -58.175, "estado_guardia": "activa", "distancia_km": "0.38", "especialidades": [...], "servicios": [...]}]` |
| **GET** | `/api/v1/veterinarias/:id` | Obtiene la ficha completa de una veterinaria específica por su ID. | Parámetro URL: `:id` (entero positivo) | `200 OK` -> `{"id": 1, "nombre": "Hospital Veterinario Central", "precio_consulta": "18000.00", "estado_guardia": "activa", "notas_guardia": "Guardia presencial 24hs...", "especialidades": [...], "servicios": [...]}`<br>`404 Not Found` |
| **POST** | `/api/v1/veterinarias` 🔒 | **(Solo Admin)** Crea transaccionalmente una veterinaria con punto PostGIS, precio de consulta, guardia inicial, auditoría, especialidades y servicios. | `{"nombre": "Veterinaria San Roque", "telefono": "+543704556677", "direccion": "Av. 9 de Julio 1150", "precio_consulta": 15000, "latitud": -26.1849, "longitud": -58.1731, "estado_guardia": "activa", "notas_guardia": "Guardia 24h activa", "especialidades_ids": [1, 2], "servicios_ids": [1, 5, 11]}` | `201 Created` -> Objeto completo de la `Veterinaria` creada con `id`, `slug`, `precio_consulta`, coordenadas y relaciones.<br>`400 Bad Request` · `401 Unauthorized` · `403 Forbidden` |
| **PATCH** | `/api/v1/veterinarias/:id/guardia` 🔒 | **(Solo Admin)** Actualiza en vivo el estado de guardia (`activa`, `inactiva`, `desconocida`) y registra el cambio en `historial_guardias`. | `{"estado_guardia": "activa", "notas_guardia": "Guardia 24hs confirmada por administración."}` | `200 OK` -> `{"mensaje": "Estado de guardia actualizado correctamente", "id": 1, "estado_guardia": "activa"}`<br>`403 Forbidden` · `404 Not Found` |
| **DELETE** | `/api/v1/veterinarias/:id` 🔒 | **(Solo Admin)** Realiza la baja lógica (`activa = FALSE`) de una veterinaria. | Parámetro URL: `:id` | `200 OK` -> `{"mensaje": "La veterinaria fue dada de baja correctamente.", "id": 5}`<br>`403 Forbidden` · `404 Not Found` |
| **GET** | `/api/v1/especialidades` | Retorna el catálogo activo de especialidades médicas veterinarias. | *Ninguno* | `200 OK` -> `[{"id": 1, "nombre": "Clínica general"}, {"id": 2, "nombre": "Traumatología"}, ...]` |
| **GET** | `/api/v1/servicios` | Retorna el catálogo activo de servicios e infraestructura (incluye movilidad). | *Ninguno* | `200 OK` -> `[{"id": 1, "nombre": "Guardia 24 horas"}, {"id": 10, "nombre": "Ambulancia veterinaria"}, ...]` |
| **GET** | `/api/v1/comercios` | Lista todos los **Pet Shops** (`comida`) y **Farmacias Veterinarias** (`medicamentos`) activos para el mapa. | Query opcional: `?categoria=comida` o `?categoria=medicamentos` | `200 OK` -> `[{"id": 1, "nombre": "Pet Shop y Forrajería El Peludo", "categoria": "comida", "direccion": "Av. 9 de Julio 620", "horario": "Lun a Sáb de 8:00 a 21:00 h", "telefono": "+543704411001", "latitud": -26.1812, "longitud": -58.1715}]` |
| **POST** | `/api/v1/comercios` 🔒 | **(Solo Admin)** Crea un nuevo Pet Shop o Farmacia Veterinaria con punto geográfico PostGIS. | `{"nombre": "Farmacia Vet del Sol", "categoria": "medicamentos", "direccion": "España 650", "horario": "Todos los días 8 a 22 h", "telefono": "+543704499887", "descripcion": "Antibióticos e insumos", "latitud": -26.1855, "longitud": -58.1740}` | `201 Created` -> Objeto `ComercioMapa` recién creado.<br>`400 Bad Request` · `403 Forbidden` |
| **DELETE** | `/api/v1/comercios/:id` 🔒 | **(Solo Admin)** Realiza la baja lógica (`activo = FALSE`) de un Pet Shop o Farmacia. | Parámetro URL: `:id` | `200 OK` -> `{"mensaje": "El comercio fue eliminado correctamente.", "id": 3}`<br>`403 Forbidden` · `404 Not Found` |

---

## 9. Diseño de Interfaz de Usuario (UI) y Flujo de Navegación

### 9.1. Mapa de Pantallas y Wireframes Estructurales

La interfaz de **UrgenciasPeludas** consta de **5 vistas principales** adaptables a Modo Claro y Modo Oscuro:

```text
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ 1. PORTADA / GATE DE EMERGENCIA (UserAuthView.tsx)                                     │
│  ┌──────────────────────────────────────────────────────────────────────────────────┐  │
│  │ 🚨 ¿Necesitás atención urgente ahora?                                            │  │
│  │ [ 🧭 LLEVAME A LA GUARDIA ABIERTA MÁS CERCANA ]  [ 🗺️ Ver mapa sin iniciar sesión ]│  │
│  └──────────────────────────────────────────────────────────────────────────────────┘  │
│  [ Iniciar sesión ] | [ Crear cuenta ]                                                 │
│  Email: [____________________]  Contraseña: [____________________]                     │
│  [ Ingresar a mi cuenta ]                                                              │
│  [ Probar como Tutor (juan.sola@email.com) ]                                           │
│  [ 🛡️ Probar como Administrador (admin@urgenciaspeludas.com) ]                         │
└────────────────────────────────────────────────────────────────────────────────────────┘
                                           │
         ┌─────────────────────────────────┼─────────────────────────────────┐
         ▼                                 ▼                                 ▼
┌─────────────────────────┐  ┌───────────────────────────┐  ┌────────────────────────────┐
│ 2. MAPA Y URGENCIAS     │  │ 3. FICHA MODAL DE CLÍNICA │  │ 4. PANEL DE ADMINISTRADOR  │
│ (src/app/index.tsx)     │  │ (VeterinariaModal.tsx)    │  │ (AdminVeterinariasPanel)   │
│ ─────────────────────── │  │ ───────────────────────── │  │ ────────────────────────── │
│ 🔍 [Buscar...] [24h:ON] │  │ 🟢 Guardia 24h disponible │  │ 🛡️ PANEL DE ADMINISTRADOR  │
│ [🏠 Domicilio] [🚑Móvil]│  │ Hospital Vet. Central     │  │ [Veterinarias] [Comercios] │
│ En mapa: [🦴PetShops(2)]│  │ 📍 Av. 25 de Mayo 450     │  │                            │
│          [💊Farmacias(2)]│ │ 🚗 A 0.4 km · 2 min auto  │  │ [➕ Agregar veterinaria]   │
│ ─────────────────────── │  │ 💵 Consulta: $18.000      │  │ [🦴+ PetShop] [💊+Farmacia]│
│   [ MAPA LEAFLET ]      │  │    (valor referencial)    │  │ ────────────────────────── │
│   📍 Vos  ➕ Vet Activa │  │ [📞 LLAMAR A LA GUARDIA ] │  │ • Hospital Vet Central     │
│   🦴 PetShop 💊Farmacia │  │ [🧭 CÓMO LLEGAR POR GPS ] │  │   💲 Consulta: $18.000     │
│ ─────────────────────── │  │ Especialidades y Servicios│  │   [Activar/Cerrar] [🗑️]    │
│ • Hospital Vet Central  │  └───────────────────────────┘  └────────────────────────────┘
│   🟢 24h | 💵 $18.000   │
└─────────────────────────┘
```

### 9.2. Diagrama de Flujo de Navegación entre Pantallas

```mermaid
flowchart TD
    Start(["Inicio de la App (_layout.tsx)"]) --> AuthCheck{"¿Tiene sesión JWT o modo Invitado?"}

    AuthCheck -- "No" --> Gate["Pantalla Gate Inicial (UserAuthView.tsx)"]
    Gate -->|"Botón Rojo: Emergencia 1 Toque"| Bypass["Activa Invitado + Disparador de Emergencia"]
    Gate -->|"Ver mapa sin iniciar sesión"| Guest["Activa Modo Invitado"]
    Gate -->|"Login Tutor"| TutorSession["Guarda JWT (rol: usuario)"]
    Gate -->|"Login Admin"| AdminSession["Guarda JWT (rol: admin)"]

    AuthCheck -- "Sí" --> Tabs["Navegador Principal (AppTabs)"]
    Bypass --> Tabs
    Guest --> Tabs
    TutorSession --> Tabs
    AdminSession --> Tabs

    Tabs --> Tab1["Pestaña 1: Urgencias y Mapa (index.tsx)"]
    Tabs --> Tab2["Pestaña 2: Directorio Completo (explore.tsx)"]
    Tabs --> Tab3["Pestaña 3: Mi Perfil / Administración (auth.tsx)"]

    Tab1 -->|"Toca Pin o Tarjeta"| ModalVet["Modal de Detalle (VeterinariaModal.tsx)\nMuestra Precio de Consulta + Llamada + GPS"]
    Tab2 -->|"Selecciona Clínica"| ModalVet
    Bypass -.->|"Filtra guardia='activa' y menor distancia_km"| ModalVet

    Tab3 -->|"Si user.rol === 'admin'"| AdminPanel["Panel de Administrador (AdminVeterinariasPanel.tsx)"]
    AdminPanel -->|"Solapa Veterinarias"| CRUDVet["Alta de Veterinaria con Precio de Consulta,\nCambio de Guardia 24h y Baja Lógica"]
    AdminPanel -->|"Solapa Pet Shops y Farmacias"| CRUDComercio["Alta y Baja de Pet Shops (🦴) y Farmacias (💊)"]

    CRUDVet -.->|"useFocusEffect actualiza en vivo"| Tab1
    CRUDComercio -.->|"useFocusEffect actualiza pines en vivo"| Tab1
```

---

# BLOQUE 4: ESTRUCTURA DE DATOS Y LÓGICA DE RED

## 10. Diagrama Relacional de la Base de Datos (DER — 11 Tablas)

El esquema relacional y geoespacial (`schema.sql`) está normalizado en **11 tablas** sobre **PostgreSQL 17 + PostGIS 3.6**:
- **Relación $1:1$:** Entre `VETERINARIAS` y `GUARDIAS` (cada clínica tiene un único estado de guardia vigente).
- **Relaciones $1:N$:** Entre `VETERINARIAS` y `HORARIOS_ATENCION`, y entre `VETERINARIAS` e `HISTORIAL_GUARDIAS` (auditoría histórica de cambios).
- **Relaciones $N:M$:** Resueltas mediante las tablas intermedias `USUARIO_VETERINARIA`, `VETERINARIA_ESPECIALIDADES` y `VETERINARIA_SERVICIOS`.
- **Tabla Espacial Independiente:** `COMERCIOS` almacena los **Pet Shops (`comida`)** y **Farmacias Veterinarias (`medicamentos`)** con su propio índice espacial `GIST`.

```mermaid
erDiagram
    USUARIOS {
        bigint id PK
        varchar nombre
        varchar email UK
        text password_hash
        varchar rol "usuario | admin"
        varchar telefono
        boolean activo
        timestamptz creado_en
        timestamptz actualizado_en
    }

    VETERINARIAS {
        bigint id PK
        varchar nombre
        varchar slug UK
        text descripcion
        varchar telefono
        varchar email_contacto
        text sitio_web
        varchar direccion
        varchar localidad
        varchar provincia
        varchar codigo_postal
        numeric precio_consulta "Default 15000"
        geography_point_4326 ubicacion "Indice GIST"
        boolean activa
        boolean verificada
        timestamptz creado_en
        timestamptz actualizado_en
    }

    USUARIO_VETERINARIA {
        bigint usuario_id PK,FK
        bigint veterinaria_id PK,FK
        varchar rol "propietario | admin | editor"
        timestamptz asignado_en
    }

    HORARIOS_ATENCION {
        bigint id PK
        bigint veterinaria_id FK
        smallint dia_semana "0=Dom .. 6=Sab"
        time hora_apertura
        time hora_cierre
        boolean cruza_medianoche
        boolean cerrado
        varchar notas
    }

    ESPECIALIDADES {
        bigint id PK
        varchar nombre UK
        text descripcion
        boolean activa
    }

    VETERINARIA_ESPECIALIDADES {
        bigint veterinaria_id PK,FK
        bigint especialidad_id PK,FK
    }

    SERVICIOS {
        bigint id PK
        varchar nombre UK
        text descripcion
        boolean activo
    }

    VETERINARIA_SERVICIOS {
        bigint veterinaria_id PK,FK
        bigint servicio_id PK,FK
        boolean disponible
        varchar notas
        timestamptz actualizado_en
    }

    GUARDIAS {
        bigint veterinaria_id PK,FK
        varchar estado "activa | inactiva | desconocida"
        varchar notas
        timestamptz actualizado_en
        bigint actualizado_por FK
    }

    HISTORIAL_GUARDIAS {
        bigint id PK
        bigint veterinaria_id FK
        varchar estado "activa | inactiva | desconocida"
        varchar notas
        timestamptz cambiado_en
        bigint cambiado_por FK
    }

    COMERCIOS {
        bigint id PK
        varchar nombre
        varchar categoria "comida | medicamentos"
        varchar direccion
        varchar localidad
        varchar horario
        varchar telefono
        text descripcion
        geography_point_4326 ubicacion "Indice GIST"
        boolean activo
        timestamptz creado_en
        timestamptz actualizado_en
    }

    USUARIOS ||--o{ USUARIO_VETERINARIA : "administra"
    VETERINARIAS ||--o{ USUARIO_VETERINARIA : "administrada por"
    VETERINARIAS ||--o{ HORARIOS_ATENCION : "tiene horarios"
    VETERINARIAS ||--o{ VETERINARIA_ESPECIALIDADES : "ofrece"
    ESPECIALIDADES ||--o{ VETERINARIA_ESPECIALIDADES : "asignada a"
    VETERINARIAS ||--o{ VETERINARIA_SERVICIOS : "cuenta con"
    SERVICIOS ||--o{ VETERINARIA_SERVICIOS : "incluido en"
    VETERINARIAS ||--o| GUARDIAS : "estado actual (1:1)"
    USUARIOS ||--o{ GUARDIAS : "actualiza"
    VETERINARIAS ||--o{ HISTORIAL_GUARDIAS : "audita cambios (1:N)"
    USUARIOS ||--o{ HISTORIAL_GUARDIAS : "modifica"
```

---

## 11. Diagrama de Clases (UML)

El siguiente diagrama modela las entidades de dominio, los controladores del Backend y los servicios/contextos del Frontend junto con sus atributos, métodos y relaciones:

```mermaid
classDiagram
    class Usuario {
        +number id
        +string nombre
        +string email
        +string rol
        +string telefono
        +boolean activo
    }

    class Veterinaria {
        +number id
        +string nombre
        +string slug
        +string descripcion
        +string telefono
        +string direccion
        +string localidad
        +string provincia
        +number precio_consulta
        +number latitud
        +number longitud
        +string estado_guardia
        +string notas_guardia
        +number distancia_km
        +Especialidad[] especialidades
        +Servicio[] servicios
        +formatearPrecioConsulta(precio) string
    }

    class Especialidad {
        +number id
        +string nombre
        +string descripcion
    }

    class Servicio {
        +number id
        +string nombre
        +string descripcion
        +boolean disponible
    }

    class ComercioMapa {
        +number id
        +string nombre
        +CategoriaComercio categoria
        +string direccion
        +string localidad
        +string horario
        +string telefono
        +string descripcion
        +number latitud
        +number longitud
    }

    class AuthMiddleware {
        +verificarToken(req, res, next) void
        +verificarAdmin(req, res, next) void
    }

    class VeterinariasController {
        +obtenerVeterinarias(req, res) Promise~void~
        +obtenerVeterinariaPorId(req, res) Promise~void~
        +crearVeterinaria(req, res) Promise~void~
        +actualizarGuardiaVeterinaria(req, res) Promise~void~
        +eliminarVeterinaria(req, res) Promise~void~
        +obtenerEspecialidades(req, res) Promise~void~
        +obtenerServicios(req, res) Promise~void~
    }

    class ComerciosController {
        +obtenerComercios(req, res) Promise~void~
        +crearComercio(req, res) Promise~void~
        +eliminarComercio(req, res) Promise~void~
    }

    class ApiServiceFrontend {
        +getBaseUrl() string
        +getVeterinarias(filtros) Promise~Veterinaria[]~
        +getVeterinariaById(id) Promise~Veterinaria~
        +crearVeterinaria(datos, token) Promise~Veterinaria~
        +actualizarGuardiaVeterinaria(id, datos, token) Promise~any~
        +eliminarVeterinaria(id, token) Promise~any~
        +getComercios() Promise~ComercioMapa[]~
        +crearComercio(datos, token) Promise~ComercioMapa~
        +eliminarComercio(id, token) Promise~any~
        +loginUsuario(email, password) Promise~AuthResponse~
    }

    Veterinaria "1" *-- "0..*" Especialidad : contiene
    Veterinaria "1" *-- "0..*" Servicio : ofrece
    VeterinariasController ..> AuthMiddleware : protegido por
    ComerciosController ..> AuthMiddleware : protegido por
    ApiServiceFrontend ..> Veterinaria : consume/envía
    ApiServiceFrontend ..> ComercioMapa : consume/envía
    ApiServiceFrontend ..> Usuario : autentica
```

---

## 12. Diagramas de Secuencia (Flujo de Datos en la Red)

### 12.1. Secuencia A: Búsqueda Geoespacial de Emergencia (Tutor de Mascota)
Muestra el recorrido completo desde que el usuario abre el mapa o presiona el botón de emergencia hasta que PostGIS calcula las distancias reales y devuelve las clínicas con su precio de consulta:

```mermaid
sequenceDiagram
    autonumber
    actor Tutor as 👤 Tutor de Mascota
    participant App as 📱 App React Native (index.tsx)
    participant API as ⚙️ API Express (veterinarias.controller.js)
    participant DB as 🗄️ PostgreSQL + PostGIS (Docker)

    Tutor->>App: Abre la App / Toca "Guardia abierta más cercana"
    App->>App: useLocation() obtiene GPS (lat: -26.1849, lng: -58.1731)
    App->>API: GET /api/v1/veterinarias?lat=-26.1849&lng=-58.1731&radio=25&guardia24=true
    API->>API: Valida coordenadas (-90..90, -180..180) y radio (1..100 km)
    API->>DB: SELECT v.*, v.precio_consulta, ST_Distance(v.ubicacion, ST_MakePoint(lng,lat))/1000 AS distancia_km WHERE ST_DWithin(...)
    DB-->>API: Retorna filas ordenadas por distancia_km ASC con especialidades y servicios en JSON
    API-->>App: 200 OK (JSON Array de Veterinarias)
    App->>App: Renderiza pines en Mapa Leaflet y tarjetas con Precio de Consulta ($18.000)
    Tutor->>App: Toca una clínica o se auto-selecciona la más cercana
    App->>API: GET /api/v1/veterinarias/:id
    API->>DB: SELECT detalle completo + notas_guardia + precio_consulta
    DB-->>API: Registro de la veterinaria
    API-->>App: 200 OK (Detalle completo)
    App-->>Tutor: Despliega VeterinariaModal con Precio, Ruta GPS y Botón "Llamar ahora"
```

### 12.2. Secuencia B: Alta Transaccional de Veterinaria desde el Panel de Administrador
Muestra cómo viaja la petición autenticada con JWT, cómo el middleware verifica el rol `'admin'` y cómo se ejecuta la transacción SQL atómica en PostgreSQL + PostGIS:

```mermaid
sequenceDiagram
    autonumber
    actor Admin as 🛡️ Administrador
    participant Panel as 📱 AdminVeterinariasPanel.tsx
    participant MW as 🔒 auth.middleware.js
    participant Ctrl as ⚙️ veterinarias.controller.js
    participant DB as 🗄️ PostgreSQL + PostGIS

    Admin->>Panel: Completa formulario (Nombre, Dirección, Precio Consulta, Lat/Lng, Guardia, Chips)
    Panel->>MW: POST /api/v1/veterinarias (Header: Authorization Bearer <JWT>)
    MW->>MW: jwt.verify(token, JWT_SECRET)
    MW->>DB: SELECT id, rol, activo FROM usuarios WHERE id = decoded.id
    DB-->>MW: { id: 2, rol: 'admin', activo: true }
    MW->>Ctrl: Pasa control (req.user.rol === 'admin')
    Ctrl->>DB: BEGIN TRANSACTION
    Ctrl->>DB: INSERT INTO veterinarias (..., precio_consulta, ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography)
    DB-->>Ctrl: RETURNING nuevaVetId
    Ctrl->>DB: INSERT INTO guardias (veterinaria_id, estado, notas, actualizado_por)
    Ctrl->>DB: INSERT INTO historial_guardias (veterinaria_id, estado, notas, cambiado_por)
    Ctrl->>DB: INSERT INTO veterinaria_especialidades & veterinaria_servicios
    Ctrl->>DB: COMMIT TRANSACTION
    Ctrl-->>Panel: 201 Created (Objeto Veterinaria completo)
    Panel-->>Admin: Muestra banner "¡Veterinaria agregada exitosamente!" y actualiza Mapa
```

---

# BLOQUE 5: SEGURIDAD, CÓDIGO Y ENTORNO

## 13. Modelo de Seguridad e Implementación

El sistema implementa una estrategia de defensa en profundidad estructurada en cuatro niveles:

### 13.1. Manejo de Sesiones y Autorización por Roles con JWT (`JSON Web Tokens`)
- **Generación y Firma:** Cuando un usuario inicia sesión en `POST /api/v1/auth/login` o se registra en `POST /api/v1/auth/register`, el servidor firma un token utilizando la librería `jsonwebtoken` con algoritmo `HS256`, una clave secreta de entorno (`JWT_SECRET`) y un tiempo de expiración de 7 días (`expiresIn: "7d"`). El payload firmado incluye `{ id, email, rol }`.
- **Verificación en Tiempo Real contra Base de Datos:** En lugar de confiar ciegamente en el rol guardado dentro del token antiguo, el middleware [`verificarToken`](file:///c:/Users/Adrian/Desktop/UrgenciaPeluda/backend/src/middlewares/auth.middleware.js#L10-L50) decodifica el JWT y consulta la tabla `usuarios` para confirmar que la cuenta siga activa (`activo = TRUE`) y obtener su rol vigente (`rol`).
- **Control de Acceso Basado en Roles (RBAC):** El middleware [`verificarAdmin`](file:///c:/Users/Adrian/Desktop/UrgenciaPeluda/backend/src/middlewares/auth.middleware.js#L56-L63) bloquea con código `403 Forbidden` cualquier intento de ejecutar `POST`, `PATCH` o `DELETE` sobre `/api/v1/veterinarias` o `/api/v1/comercios` si `req.user.rol !== 'admin'`.

### 13.2. Criptografía de Contraseñas (`bcryptjs`)
- Ninguna contraseña se almacena en texto plano. Durante el registro (`auth.controller.js`), se aplica la función de derivación adaptativa `bcrypt.hash(password, 10)` con **10 rondas de *salt*** aleatorio, generando hashes irreversibles bajo el estándar `$2b$10$...`.
- Durante el login, la validación se realiza en tiempo constante mediante `bcrypt.compare(passwordPlano, usuario.password_hash)` para mitigar ataques de diccionario y fuerza bruta.

### 13.3. Prevención de Inyección SQL y Atomicidad Transaccional
- **Consultas 100% Parametrizadas:** Todas las consultas enviadas mediante `node-postgres` (`pg`) separan la estructura SQL de los datos del usuario usando marcadores posicionales (`$1, $2, ..., $n`). Incluso en filtros dinámicos de texto (`ILIKE`) y coordenadas espaciales (`ST_MakePoint($1, $2)`), los valores viajan en el arreglo de parámetros, neutralizando por completo ataques de *SQL Injection*.
- **Transacciones ACID:** La creación de veterinarias y la actualización de guardias emplean `BEGIN`, `COMMIT` y `ROLLBACK` sobre un cliente dedicado del pool, evitando datos huérfanos si ocurre un fallo a mitad del proceso.

### 13.4. Políticas de CORS y Validación Estricta de Entradas
- El backend implementa el middleware `cors()` para habilitar peticiones seguras entre el cliente Web/Expo y la API REST, junto con `express.json()` y validadores numéricos de rango geográfico (`latitud` entre `-90` y `90`, `longitud` entre `-180` y `180`, `radio` entre `1` y `100 km`, y `precio_consulta >= 0`).

---

## 14. Código Fuente Comentado (Fragmentos Críticos del Sistema)

> **Estructura del Repositorio:**
> - [`schema.sql`](file:///c:/Users/Adrian/Desktop/UrgenciaPeluda/schema.sql) y [`seeds.sql`](file:///c:/Users/Adrian/Desktop/UrgenciaPeluda/seeds.sql): Esquema espacial PostGIS de 11 tablas y datos semilla de Formosa.
> - [`backend/src/middlewares/auth.middleware.js`](file:///c:/Users/Adrian/Desktop/UrgenciaPeluda/backend/src/middlewares/auth.middleware.js): Middlewares de seguridad JWT y verificación de rol Administrador.
> - [`backend/src/controllers/veterinarias.controller.js`](file:///c:/Users/Adrian/Desktop/UrgenciaPeluda/backend/src/controllers/veterinarias.controller.js) y [`comercios.controller.js`](file:///c:/Users/Adrian/Desktop/UrgenciaPeluda/backend/src/controllers/comercios.controller.js): Lógica geoespacial y transaccional.
> - [`UrgenciasPeludas/src/components/admin/AdminVeterinariasPanel.tsx`](file:///c:/Users/Adrian/Desktop/UrgenciaPeluda/UrgenciasPeludas/src/components/admin/AdminVeterinariasPanel.tsx): Panel de administración móvil y web.

### 14.1. Middleware de Autenticación JWT y Control de Rol Administrador (`backend/src/middlewares/auth.middleware.js`)

```javascript
const jwt = require("jsonwebtoken");
const pool = require("../db");

const JWT_SECRET = process.env.JWT_SECRET || "urgencias_peludas_secret_key_2026";

/**
 * Middleware 1: Extrae el token Bearer del header Authorization,
 * verifica su firma criptográfica y comprueba en PostgreSQL que el
 * usuario exista y esté activo.
 */
const verificarToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        mensaje: "No autorizado. Token de sesión no proporcionado.",
      });
    }

    // Extraemos el JWT después de la palabra "Bearer "
    const token = authHeader.split(" ")[1];
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch {
      return res.status(401).json({
        mensaje: "Sesión inválida o expirada. Iniciá sesión nuevamente.",
      });
    }

    // Consultamos la base de datos para obtener el rol real y estado activo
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

    // Adjuntamos el usuario verificado al objeto request
    req.user = resultado.rows[0];
    next();
  } catch (error) {
    return res.status(500).json({
      mensaje: "Error interno al verificar la autenticación.",
    });
  }
};

/**
 * Middleware 2: Garantiza que solo los usuarios con rol 'admin'
 * puedan crear, modificar o eliminar veterinarias, pet shops y farmacias.
 */
const verificarAdmin = (req, res, next) => {
  if (!req.user || req.user.rol !== "admin") {
    return res.status(403).json({
      mensaje: "Acceso denegado. Se requieren permisos de administrador.",
    });
  }
  next();
};
```

### 14.2. Consulta Geoespacial PostGIS con `ST_DWithin`, `ST_Distance` y Precio de Consulta (`backend/src/controllers/veterinarias.controller.js`)

```javascript
// Si el cliente envía latitud y longitud, activamos el motor espacial PostGIS
if (filtrarUbicacion) {
  // Importante: En PostGIS ST_MakePoint recibe (longitud, latitud) y el radio en metros
  valores.push(longitud, latitud, radioKm * 1000);

  const puntoUsuario = `ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography`;

  // Calcula la distancia real sobre la curvatura terrestre en kilómetros con 2 decimales
  distanciaSelect = `
    ROUND((ST_Distance(v.ubicacion, ${puntoUsuario}) / 1000)::numeric, 2) AS distancia_km
  `;

  // Filtra usando el índice espacial GIST solo las clínicas dentro del radio en metros
  condiciones.push(`ST_DWithin(v.ubicacion, ${puntoUsuario}, $3)`);
  orden = "distancia_km ASC, v.nombre ASC";
}

const consulta = `
  SELECT
    v.id,
    v.nombre,
    v.telefono,
    v.direccion,
    v.localidad,
    v.precio_consulta,
    ST_Y(v.ubicacion::geometry) AS latitud,
    ST_X(v.ubicacion::geometry) AS longitud,
    COALESCE(g.estado, 'desconocida') AS estado_guardia,
    g.notas AS notas_guardia,
    ${distanciaSelect}
  FROM veterinarias v
  LEFT JOIN guardias g ON g.veterinaria_id = v.id
  WHERE ${condiciones.join(" AND ")}
  ORDER BY ${orden}
  LIMIT 100;
`;
```

### 14.3. Alta Transaccional de Veterinaria con Punto PostGIS y Auditoría (`backend/src/controllers/veterinarias.controller.js`)

```javascript
const client = await pool.connect();
try {
  // Iniciamos transacción ACID para garantizar que se inserten todos los registros o ninguno
  await client.query("BEGIN");

  // 1. Insertamos la veterinaria con su precio_consulta y coordenada espacial GEOGRAPHY(POINT, 4326)
  const insertVetResult = await client.query(
    `INSERT INTO veterinarias (
      nombre, slug, descripcion, telefono, email_contacto, sitio_web,
      direccion, localidad, provincia, precio_consulta, ubicacion, activa, verificada
    )
    VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
      ST_SetSRID(ST_MakePoint($11, $12), 4326)::geography,
      TRUE, TRUE
    )
    RETURNING id`,
    [
      cleanNombre, slugFinal, cleanDescripcion, cleanTelefono, cleanEmail, cleanWeb,
      cleanDireccion, cleanLocalidad, cleanProvincia, precioNum, lngNum, latNum,
    ]
  );

  const nuevaVetId = insertVetResult.rows[0].id;
  const adminId = req.user ? req.user.id : null;

  // 2. Registramos el estado inicial de guardia (tabla 1:1) y su historial de auditoría (tabla 1:N)
  await client.query(
    `INSERT INTO guardias (veterinaria_id, estado, notas, actualizado_en, actualizado_por)
     VALUES ($1, $2, $3, NOW(), $4)`,
    [nuevaVetId, estado_guardia, cleanNotasGuardia, adminId]
  );

  await client.query(
    `INSERT INTO historial_guardias (veterinaria_id, estado, notas, cambiado_en, cambiado_por)
     VALUES ($1, $2, $3, NOW(), $4)`,
    [nuevaVetId, estado_guardia, cleanNotasGuardia, adminId]
  );

  await client.query("COMMIT");
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
}
```

---

# BLOQUE 6: IMPLEMENTACIÓN, PRUEBAS Y CIERRE

## 15. Manual de Usuario Final (Tutores de Mascotas y Administradores)

### 15.1. Guía Rápida para el Tutor de Mascota (En caso de Emergencia)

1. **Acceso Inmediato sin Registro (Pantalla de Inicio):**
   - Al abrir **UrgenciasPeludas**, no es obligatorio recordar una contraseña si tu mascota tiene una urgencia.
   - Presioná el botón rojo **"🧭 Llevame a la guardia abierta más cercana"**.
   - El sistema activará tu GPS, buscará automáticamente la clínica con **Guardia 24 hs activa** a menor distancia en kilómetros y abrirá su ficha de contacto.
2. **Uso del Mapa Interactivo, Filtros y Precios de Consulta (Pestaña "Urgencias / Mapa y guardias"):**
   - **Pines del Mapa:** Tu posición se muestra con un punto verde pulsante. Las clínicas con guardia 24 hs activa aparecen en **verde (`+`)** y las de horario habitual en **gris (`•`)**.
   - **Filtros Rápidos:** En la barra superior podés activar o desactivar el interruptor **"Guardia 24 h"**, filtrar cuáles **"Atienden a domicilio"** o tienen **"Móvil / ambulancia"**, y tocar cualquier especialidad (ej. *Traumatología*, *Animales exóticos*) o servicio (ej. *Quirófano*, *Radiografía*).
   - **Precio de Consulta:** En cada tarjeta de la lista inferior y al tocar cualquier pin del mapa verás la etiqueta **`💲 Consulta: $18.000`** con el valor referencial de atención de esa clínica.
3. **Visualización de Pet Shops y Farmacias Veterinarias en el Mapa:**
   - Debajo de los filtros encontrarás la barra **"En el mapa:"** con dos botones:
     - **`🦴 Pet Shops / Comida`**: Muestra y enfoca en el mapa los comercios de alimentos balanceados y dietas terapéuticas (pines naranjas `🦴`).
     - **`💊 Farmacias`**: Muestra y enfoca en el mapa las farmacias veterinarias donde adquirir medicamentos e insumos (pines violetas `💊`).
   - Podés tocar el ícono del ojo (`👁️`) al lado de cada píldora para encender u ocultar esa capa del mapa.
4. **Ficha Detallada, Llamada Directa y Cómo Llegar:**
   - Al tocar cualquier veterinaria se despliega su ventana de información completa con:
     - Distancia en kilómetros y **tiempo estimado de viaje en auto**.
     - **Valor de consulta veterinaria** destacado.
     - Notas actualizadas del equipo de guardia (ej. *"Cirujano de turno disponible"*).
     - Botón rojo **"📞 Llamar ahora a la guardia"** (marca automáticamente el número en tu teléfono).
     - Botón **"🧭 Cómo llegar desde mi ubicación"** (abre la ruta guiada por voz en Google Maps o Apple Maps).

---

### 15.2. Guía de Gestión de Cuenta (Registro, Inicio de Sesión y Modo Oscuro)

1. **Crear una cuenta o Iniciar Sesión:**
   - Ingresá a la pestaña **"Mi Perfil / Ingresar"**.
   - Para registrarte, seleccioná la solapa **"Crear cuenta"**, completá tu nombre, correo electrónico, teléfono (opcional) y una contraseña de al menos 6 caracteres, y presioná **"Guardar mi cuenta"**.
   - Para pruebas rápidas, en la solapa **"Iniciar sesión"** contás con dos botones de autocompletado en un toque:
     - **`Probar como Tutor (juan.sola@email.com)`** (Contraseña: `123456`).
     - **`🛡️ Probar como Administrador (admin@urgenciaspeludas.com)`** (Contraseña: `123456`).
2. **Cambiar entre Modo Claro y Modo Oscuro:**
   - Tanto en la pantalla de acceso como dentro de **"Mi Perfil"**, podés alternar en cualquier momento entre **☀️ Modo claro** y **🌙 Modo oscuro** (ideal para uso nocturno).
3. **Recuperación de Acceso / Cierre de Sesión:**
   - Si olvidaste tu contraseña o necesitás restablecer tus credenciales, comunicate con el administrador del sistema (`admin@urgenciaspeludas.com`) para el blanqueo de clave en la base de datos. Para salir de tu cuenta, presioná el botón **"Cerrar sesión"** al pie de tu perfil.

---

### 15.3. Manual del Panel de Administrador (`rol = 'admin'`)

Al iniciar sesión con una cuenta de administrador (ej. `admin@urgenciaspeludas.com` / `123456`), dentro de la pestaña **"Mi Perfil"** se habilita automáticamente el **🛡️ PANEL DE ADMINISTRADOR** dividido en dos secciones:

#### A. Gestión de Veterinarias, Precios de Consulta y Guardias 24 hs
1. **Agregar una nueva veterinaria:**
   - En la solapa **`Veterinarias`**, presioná el botón **"➕ Agregar nueva veterinaria"**.
   - Completá los datos obligatorios:
     - **Nombre de la veterinaria**, **Teléfono de urgencias** y **Dirección**.
     - **Precio de consulta (\$ ARS):** Ingresá el valor referencial (ej. `15000` o `18000`).
   - **Ubicación en el mapa (Coordenadas):** Podés presionar **"📍 Usar mi ubicación GPS actual"**, tocar uno de los **chips de zonas rápidas de Formosa** (*Centro*, *Av. Gutnisky*, *Zona Norte / C5*, *B° San Miguel*) o escribir la `Latitud` y `Longitud` exactas.
   - Elegí el **Estado de Guardia 24 hs** inicial (`🟢 Activa 24h`, `⚪ Inactiva` o `🟡 Sin confirmar`), escribí las notas de guardia y seleccioná tocando los chips todas las **Especialidades** y **Servicios** que ofrece la clínica (incluyendo *Atención a domicilio* y *Ambulancia veterinaria*).
   - Presioná **"Guardar veterinaria"**. La clínica aparecerá de inmediato en el mapa y en el directorio con su precio de consulta.
2. **Activar o Desactivar Guardia 24 hs en 1 toque:**
   - En la lista de clínicas activas del panel, cada tarjeta tiene el botón **"Activar guardia 24h"** / **"Pasar a guardia inactiva"**. Al presionarlo, el estado cambia en vivo en la base de datos y queda registrado en el historial de auditoría.
3. **Dar de baja una veterinaria:**
   - Presioná el botón rojo de papelera (`🗑️`) junto a la clínica y confirmá con **"Sí, eliminar"**.

#### B. Gestión de Pet Shops y Farmacias Veterinarias
1. Cambiá a la solapa **`Pet Shops y Farmacias`** dentro del Panel de Administrador.
2. Presioná **"🦴 Agregar Pet Shop"** (para locales de venta de alimentos balanceados) o **"💊 Agregar Farmacia"** (para farmacias veterinarias).
3. Completá el **Nombre del comercio**, **Teléfono**, **Dirección**, **Horario de atención** (ej. *Lun a Sáb de 8:00 a 21:00 h*), **Descripción** de los productos y sus **Coordenadas GPS** (usando el botón de GPS actual o los chips de zonas de Formosa).
4. Al presionar **"Guardar Pet Shop"** o **"Guardar Farmacia"**, el nuevo comercio se suma automáticamente a la barra superior del mapa con su pin `🦴` o `💊`.
