// Dynamic UI strings (toasts, errors, page-picker title). Static SEO copy
// lives directly in each locale's index.html (index.html / en/index.html),
// built as separate pages so each is indexable in its own language.
const dict = {
  es: {
    noFile: 'No se recibió archivo.',
    unsupportedType: (type) => `Tipo no soportado: ${type}. Usa PDF, PNG, JPG o WEBP.`,
    fileTooLarge: (mb) => `Archivo demasiado grande (${mb} MB). Máximo 100 MB.`,
    pickPageTitle: (layer) => `Elegir página — Capa ${layer}`,
    loadFileError: (name, msg) => `Error al cargar "${name}": ${msg}`,
    loadPageError: (msg) => `Error al cargar página: ${msg}`,
  },
  en: {
    noFile: 'No file received.',
    unsupportedType: (type) => `Unsupported type: ${type}. Use PDF, PNG, JPG or WEBP.`,
    fileTooLarge: (mb) => `File too large (${mb} MB). Max 100 MB.`,
    pickPageTitle: (layer) => `Choose page — Layer ${layer}`,
    loadFileError: (name, msg) => `Error loading "${name}": ${msg}`,
    loadPageError: (msg) => `Error loading page: ${msg}`,
  },
}

const locale = document.documentElement.lang === 'en' ? 'en' : 'es'
export const t = dict[locale]
