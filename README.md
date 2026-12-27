# Propuesta de página para Rhema E-School

Rediseño de la página del colegio virtual Rhema E-School. **Es una propuesta, no el sitio oficial** (el oficial es https://rhemaschool.com).

## Archivos
- `index.html`: textos y secciones
- `estilos.css`: colores y diseño
- `app.js`: reto de programación, horarios por país, edades, videos, precios y mensaje de WhatsApp
- `planeta.js`: el planeta 3D (hecho con three.js, incluido en `lib/`)
- `salon.js`: los dos salones 3D que se comparan arrastrando la línea
- `planeta.webp` y `salon.webp`: imágenes de respaldo para equipos sin 3D

Para verla en tu computador, abre una terminal en esta carpeta, escribe `python3 -m http.server` y entra a http://localhost:8000. Si abres `index.html` con doble clic, el 3D no carga.

## Publicar con dominio gratis
En GitHub: **Settings > Pages > Deploy from a branch > main > / (root) > Save**.
La dirección queda como `https://USUARIO.github.io/rhema-school/`.

## Cuando el colegio la apruebe
1. Confirmar con el colegio precios, certificación y contenido de cada aldea.
2. En `index.html`, quitar el aviso de propuesta (arriba y en el pie) y la línea `noindex`.
3. Conectar el dominio del colegio en Settings > Pages > Custom domain.
