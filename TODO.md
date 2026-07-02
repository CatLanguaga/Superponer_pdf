# TODO — Superponer PDF

## Drag & drop (prioridad alta)
- [x] Zona fija en tamaño (220px) — antes usaba `flex:1` y al cargar archivo (aparecían los controles) el panel entero saltaba/reflow. Ahora `flex: 0 0 220px`.
- [x] Cross-fade entre estados idle/hover/loaded vía capas absolutas + opacity, en vez de `display:none/flex` brusco.
- [x] Resaltado global: al arrastrar cualquier archivo sobre la ventana, ambas zonas se iluminan de una vez (clase `dragging-file` en `<body>`), no hace falta acertar el target exacto.
- [x] `preventDefault` global en `dragover`/`drop` para que el navegador no abra el archivo si se suelta fuera de una zona.
- [ ] Feedback visual claro de archivo inválido (tipo no soportado) sin usar solo `showError` genérico
- [ ] Soporte para arrastrar múltiples archivos y asignarlos automático a capa A/B si ambas están vacías

## Bugs corregidos
- [x] Canvas de salida se deformaba al arrastrar en offsets positivos — `compositor.js` sumaba el offset al tamaño del canvas (`width + offsetA.x`), creciendo sin límite y rompiendo el zoom/layout. Ahora el frame de salida es fijo al tamaño natural de las capas; el offset solo desplaza el contenido dentro/fuera del marco (se recorta lo que se sale).
- [x] Páginas de distinto tamaño (A4 vs Letter, distinto DPI de render, etc.) ya no quedan desalineadas — `fitCanvasToSize()` en `compositor.js` escala la página entrante al tamaño de la capa ya cargada (contain, centrado), aplicado en `processFile` y `setPage` de `main.js`.
- [x] Ya no hace falta apretar "Capa A/B" antes de poder arrastrar — al cargar una capa se activa el modo drag automático para ella (`setLayerLoaded` en `ui.js`); si se limpia la capa activa y la otra sigue cargada, el drag pasa a esa automáticamente.

## Selección de página PDF
- [x] Grid de miniaturas de todas las páginas (modal `page-picker` en `index.html`, `openPagePicker()` en `ui.js`) pa elegir de un vistazo
- [x] Al cargar PDF de +1 página, se abre el picker automático antes de renderizar (no asume página 1)
- [x] Botón `▦` junto a prev/next pa reabrir el picker y cambiar de página cuando sea
- [x] Cache de páginas ya renderizadas por capa (`_pageCache` en `main.js`) — `pdf-loader.js` ahora carga el doc una vez (`loadPdfDocument`) y renderiza páginas sueltas (`renderPdfPage`), sin re-decodificar el PDF cada vez
- [ ] Input numérico directo "ir a página N" además de flechas/grid

## UI general
- [x] Revisar jerarquía visual — layout se reorganiza mucho al cargar archivos, sensación de "salto". Causa: `.layer-panel` sin altura fija + `[hidden]` en `.layer-controls` (display:none→flex) crecía el panel al cargar, y `main` (grid de 1 fila) estiraba toda la fila incl. canvas. Fix: `min-height: 440px` en `.layer-panel` (`style.css`) reserva el espacio de los controles desde el inicio.
- [x] Spinner de carga visible — bug encontrado: `::after` (fondo oscuro) tapaba el shimmer de `::before` por orden de pintado de pseudo-elementos, quedaba casi invisible. Reemplazado por spinner girando real (`style.css`, sección "Loading overlay")
- [ ] Modo responsive / mobile (verificar `style.css`, layout actual parece pensado para desktop)
- [ ] Atajos de teclado para swap, reset, export
- [x] Controles de opacidad y offset con input numérico editable (antes solo texto de solo lectura) — opacidad sincroniza slider↔número, offset X/Y editable a mano además del drag del canvas
- [ ] Dark mode
- [ ] Onboarding / tooltip inicial explicando flujo (cargar A, cargar B, arrastrar para alinear, exportar)

## SEO
- [x] Meta tags Open Graph / Twitter Card agregadas en `<head>` de `index.html`, con `og:image`/`twitter:image` apuntando a `public/og-image.png` (captura de pantalla movida ahí desde la raíz)
- [x] Meta description reescrita, más específica (versiones, márgenes, alineación, opacidad, PNG)
- [x] Contenido SEO real debajo de la herramienta (misma página, sin home separado): sección "Cómo funciona" (3 pasos), "Casos de uso" (6 tarjetas), FAQ (`<details>` nativo, 6 preguntas) + `footer.site-footer` — copy específico a la herramienta, no genérico
- [x] JSON-LD `FAQPage` agregado antes de `</body>`, sincronizado 1:1 con el FAQ visible
- [x] Tagline del header ampliada para reforzar keywords (opacidad, alineación, exportar PNG)
- [ ] `og:url` / `canonical` / sitemap.xml — pendientes hasta tener dominio público definido
- [ ] Ejecutar skills de SEO del proyecto (`.claude/skills/seo-*`) sobre `index.html` una vez publicado:
  - seo-technical — auditoría técnica base
  - seo-schema — validar el JSON-LD FAQPage ya agregado (Rich Results Test)
  - seo-sitemap — generar sitemap.xml (requiere dominio)
  - seo-images — alt text, optimización de `og-image.png`
  - seo-content — revisión de calidad/E-E-A-T del copy ya escrito
  - seo-plan — plan general de posicionamiento
  - seo-audit — auditoría completa antes de publicar
