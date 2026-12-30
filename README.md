# Almanaque
Calendario de suscripciones (con logo) y eventos, y objetivos del año con su avance. HTML, CSS y JavaScript sin dependencias ni compilación.

- `js/fechas.js`: repeticiones y cuentas de fechas. Pruebas: `node --test pruebas/*.test.mjs`
- `js/store.js`: validación, guardado en el dispositivo y respaldo
- `js/objetivos.js`: tipos de objetivo, ritmo y semanas; `js/objetivos-vista.js`: sus pantallas
- `js/planes.js`: precios de lista (con fecha) e impuestos según el medio de pago
- `js/logos.js`: logos de Simple Icons (CC0; las marcas son de sus dueños)
- `?demo` en la dirección abre datos de ejemplo que no se guardan
- Al publicar cambios, subir el número de `CACHE` en `sw.js`
