# TODO — Superponer PDF

## Drag & drop (prioridad alta)
- [x] Zona fija en tamaño (220px) — antes usaba `flex:1` y al cargar archivo (aparecían los controles) el panel entero saltaba/reflow. Ahora `flex: 0 0 220px`.
- [x] Cross-fade entre estados idle/hover/loaded vía capas absolutas + opacity, en vez de `display:none/flex` brusco.
- [x] Resaltado global: al arrastrar cualquier archivo sobre la ventana, ambas zonas se iluminan de una vez (clase `dragging-file` en `<body>`), no hace falta acertar el target exacto.
- [x] `preventDefault` global en `dragover`/`drop` para que el navegador no abra el archivo si se suelta fuera de una zona.
- [ ] Feedback visual claro de archivo inválido (tipo no soportado) sin usar solo `showError` genérico
- [x] Soporte para arrastrar múltiples archivos y asignarlos automático a capa A/B si ambas están vacías — `assignMultiFiles()` en `ui.js`, dropar 2+ archivos en cualquier zona o fuera de ellas los reparte en orden A→B saltando capas ya cargadas

## Bugs corregidos
- [x] Canvas de salida se deformaba al arrastrar en offsets positivos — `compositor.js` sumaba el offset al tamaño del canvas (`width + offsetA.x`), creciendo sin límite y rompiendo el zoom/layout. Ahora el frame de salida es fijo al tamaño natural de las capas; el offset solo desplaza el contenido dentro/fuera del marco (se recorta lo que se sale).
- [x] Páginas de distinto tamaño (A4 vs Letter, distinto DPI de render, etc.) ya no quedan desalineadas — `fitCanvasToSize()` en `compositor.js` escala la página entrante al tamaño de la capa ya cargada (contain, centrado), aplicado en `processFile` y `setPage` de `main.js`.
- [x] Ya no hace falta apretar "Capa A/B" antes de poder arrastrar — al cargar una capa se activa el modo drag automático para ella (`setLayerLoaded` en `ui.js`); si se limpia la capa activa y la otra sigue cargada, el drag pasa a esa automáticamente.

## Selección de página PDF
- [x] Grid de miniaturas de todas las páginas (modal `page-picker` en `index.html`, `openPagePicker()` en `ui.js`) pa elegir de un vistazo
- [x] Al cargar PDF de +1 página, se abre el picker automático antes de renderizar (no asume página 1)
- [x] Botón `▦` junto a prev/next pa reabrir el picker y cambiar de página cuando sea
- [x] Cache de páginas ya renderizadas por capa (`_pageCache` en `main.js`) — `pdf-loader.js` ahora carga el doc una vez (`loadPdfDocument`) y renderiza páginas sueltas (`renderPdfPage`), sin re-decodificar el PDF cada vez
- [x] Input numérico directo "ir a página N" además de flechas/grid — campo `#page-a-goto`/`#page-b-goto` en el `page-nav`, clamp a `[1, totalPages]`, dispara en Enter o blur (`wireGoto()` en `main.js`)

## UI general
- [x] Revisar jerarquía visual — layout se reorganiza mucho al cargar archivos, sensación de "salto". Causa: `.layer-panel` sin altura fija + `[hidden]` en `.layer-controls` (display:none→flex) crecía el panel al cargar, y `main` (grid de 1 fila) estiraba toda la fila incl. canvas. Fix: `min-height: 440px` en `.layer-panel` (`style.css`) reserva el espacio de los controles desde el inicio.
- [x] Spinner de carga visible — bug encontrado: `::after` (fondo oscuro) tapaba el shimmer de `::before` por orden de pintado de pseudo-elementos, quedaba casi invisible. Reemplazado por spinner girando real (`style.css`, sección "Loading overlay")
- [ ] Modo responsive / mobile (verificar `style.css`, layout actual parece pensado para desktop)
- [ ] Atajos de teclado para swap, reset, export
- [x] Controles de opacidad y offset con input numérico editable (antes solo texto de solo lectura) — opacidad sincroniza slider↔número, offset X/Y editable a mano además del drag del canvas
- [x] Dark mode — ahora vive detrás de `:root[data-theme="dark"]` en `style.css` (opt-in vía toggle)
- [x] Light mode — es el tema **primario/por defecto** (paleta directa en `:root`, sin depender de atributo ni de `prefers-color-scheme`, evita flash oscuro). Toggle `#theme-toggle` en el header, persiste en `localStorage`. Paleta recalibrada para contraste real: variable `--icon` propia para glifos de íconos (antes se perdían en `--text-muted` sobre `--surface-2`), piso de opacidad de `button:disabled` subido de 0.35→0.5 en claro (los botones de acción deshabilitados eran casi invisibles)
- [x] Onboarding / tooltip inicial explicando flujo (cargar A, cargar B, arrastrar para alinear, exportar) — modal `#onboarding-modal`, se muestra una sola vez (flag en `localStorage`)
- [ ] Exportar también a PDF (hoy solo PNG)
- [ ] Modo comparación lado-a-lado (split view) como alternativa al overlay
- [ ] Comparar PDF completo página por página en lote (no solo la página seleccionada)
- [ ] Guardar/restaurar posición y opacidad como preset por sesión

## SEO
- [x] Meta tags Open Graph / Twitter Card agregadas en `<head>` de `index.html`, con `og:image`/`twitter:image` apuntando a `public/og-image.png` (captura de pantalla movida ahí desde la raíz)
- [x] Meta description reescrita, más específica (versiones, márgenes, alineación, opacidad, PNG)
- [x] Contenido SEO real debajo de la herramienta (misma página, sin home separado): sección "Cómo funciona" (3 pasos), "Casos de uso" (6 tarjetas), FAQ (`<details>` nativo, 6 preguntas) + `footer.site-footer` — copy específico a la herramienta, no genérico
- [x] JSON-LD `FAQPage` agregado antes de `</body>`, sincronizado 1:1 con el FAQ visible
- [x] Tagline del header ampliada para reforzar keywords (opacidad, alineación, exportar PNG)
- [x] `og:url` / `canonical` / `sitemap.xml` — dominio confirmado (`pdf-compare.online`), agregados en `index.html`/`en/index.html` + `public/sitemap.xml` con hreflang cruzado
- [ ] Ejecutar skills de SEO del proyecto (`.claude/skills/seo-*`) sobre `index.html` una vez publicado:
  - seo-technical — auditoría técnica base
  - seo-schema — validar el JSON-LD FAQPage ya agregado (Rich Results Test)
  - seo-sitemap — generar sitemap.xml (requiere dominio)
  - seo-images — alt text, optimización de `og-image.png`
  - seo-content — revisión de calidad/E-E-A-T del copy ya escrito
  - seo-plan — plan general de posicionamiento
  - seo-audit — auditoría completa antes de publicar
- [x] JSON-LD `WebApplication` agregado (nombre, categoría, oferta gratis, plataforma navegador) junto al `FAQPage` ya existente, en `index.html` y `en/index.html`
- [x] Unificado keywords entre `<title>`, meta description y OG — `<title>` ahora "Superponer PDF gratis online — comparar y alinear PDFs e imágenes" (antes solo "Superponer PDF")
- [x] `robots.txt` básico (allow all + referencia a sitemap.xml) — agregado en `public/robots.txt` con dominio `pdf-compare.online`
- [x] `llms.txt` en `public/` — resumen Markdown del sitio pa agentes IA, con secciones funcionalidad/páginas/notas pa agentes
- [x] `manifest.json` + `apple-touch-icon` + favicon PNG fallback — iconos rasterizados desde `favicon.svg` (`sharp-cli`) sobre fondo blanco redondeado: `icon-192.png`/`icon-512.png` (manifest), `apple-touch-icon.png` (180×180), `favicon-32.png`/`favicon-16.png`; `theme-color` agregado
- [ ] Revisar `hero.png` en `src/assets` — parece no referenciado en `index.html`, usarlo (ej. imagen ilustrativa con alt) o eliminarlo

## Accesibilidad
- [ ] `aria-label` en botones solo-ícono (`#clear-a`/`b`, `#zoom-in`/`out`, prev/next de página, swap, reset) — hoy dependen solo de `title` o nada
- [ ] `role="alert"` en `#toast` para que errores se anuncien a lectores de pantalla
- [ ] Foco visible y focus-trap en modal `#page-picker` (atrapar Tab dentro, Esc para cerrar, devolver foco al trigger)
- [ ] Skip-link al contenido principal
- [ ] Contraste de color insuficiente en algún texto/fondo — detectado vía `lighthouse_audit` live (audit `color-contrast`, Accessibility 95/100)

## Performance
- [x] Optimizar peso de `favicon.svg` — era export de Figma con mask + 12 elipses con `feGaussianBlur` (glow interno invisible a tamaño de favicon) + fallbacks `display-p3` + 2 filtros duplicados. Aplanado a 1 path sólido: 9.5KB → 485 bytes
- [x] `hero.png` en `src/assets` confirmado huérfano (0 referencias) — eliminado
- [ ] Lazy-load o code-split de `pdfjs-dist` si en el futuro se agregan más vistas (hoy no es problema: worker ya carga vía `?url`, no inline; bundle es chico)

## Multiidioma / i18n
- [x] Decisión: páginas estáticas separadas por idioma (build-time), no toggle JS — necesario pa SEO real (Google indexa URL/HTML servido, no texto cambiado post-carga)
- [x] `src/i18n.js` — diccionario es/en pa strings dinámicos (errores de carga, tipo de archivo inválido, título del selector de página), detecta locale por `document.documentElement.lang`
- [x] `en/index.html` — página completa en inglés (meta/OG/Twitter/copy SEO/FAQ/JSON-LD traducidos), generada como entry aparte
- [x] `vite.config.js` — build multi-página (`rollupOptions.input`: `index.html` + `en/index.html`), comparten `src/main.js`/`style.css`
- [x] Selector de idioma — link cruzado en header (`/` ↔ `/en/`) con `hreflang`/`lang` en el `<a>`
- [x] `og:locale:alternate` agregado en ambas páginas
- [x] hreflang tags `<link rel="alternate" hreflang="...">` completos (es/en/x-default) + `sitemap.xml` con ambas URLs — dominio `pdf-compare.online` confirmado

## Deployment (Coolify)
- [x] `Dockerfile` (multi-stage node build + nginx alpine), `nginx.conf` (gzip, cache 1 año en `/assets/`), `.dockerignore` (excluye `chrome/`, `.claude/`, backups)
- [ ] Configurar recurso en Coolify: repo público `CatLanguaga/Superponer_pdf`, build pack Dockerfile, puerto 80, dominio `pdf-compare.online`
- [ ] DNS: registro `A` de `pdf-compare.online` → IP del server Coolify (acción manual del usuario en el proveedor del dominio)
- [ ] Tras deploy: reejecutar `live-seo-check` contra `https://pdf-compare.online` y validar JSON-LD con Rich Results Test
