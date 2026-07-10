import { t } from './i18n.js'

const ACCEPTED = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp']

// ─── State ────────────────────────────────────────────
export const state = {
  a: { canvas: null, pageNum: 1, totalPages: 1, opacity: 1.0, offset: { x: 0, y: 0 } },
  b: { canvas: null, pageNum: 1, totalPages: 1, opacity: 0.8, offset: { x: 0, y: 0 } },
  zoom: 1.0,
  dragMode: null, // 'a' | 'b' | null
}

// ─── DOM refs ─────────────────────────────────────────
const $ = (id) => document.getElementById(id)

export const els = {
  dropA:          $('drop-a'),
  dropB:          $('drop-b'),
  fileA:          $('file-a'),
  fileB:          $('file-b'),
  pickA:          $('pick-a'),
  pickB:          $('pick-b'),
  clearA:         $('clear-a'),
  clearB:         $('clear-b'),
  thumbA:         $('thumb-a'),
  thumbB:         $('thumb-b'),
  controlsA:      $('controls-a'),
  controlsB:      $('controls-b'),
  opacityA:       $('opacity-a'),
  opacityB:       $('opacity-b'),
  opacityANum:    $('opacity-a-num'),
  opacityBNum:    $('opacity-b-num'),
  pageControlA:   $('page-control-a'),
  pageControlB:   $('page-control-b'),
  pageAInfo:      $('page-a-info'),
  pageBInfo:      $('page-b-info'),
  pageAPrev:      $('page-a-prev'),
  pageANext:      $('page-a-next'),
  pageAPick:      $('page-a-pick'),
  pageAGoto:      $('page-a-goto'),
  pageBPrev:      $('page-b-prev'),
  pageBNext:      $('page-b-next'),
  pageBPick:      $('page-b-pick'),
  pageBGoto:      $('page-b-goto'),
  pagePicker:      $('page-picker'),
  pagePickerTitle: $('page-picker-title'),
  pagePickerClose: $('page-picker-close'),
  pagePickerGrid:  $('page-picker-grid'),
  offsetDisplayA: $('offset-display-a'),
  offsetDisplayB: $('offset-display-b'),
  offsetAX:       $('offset-a-x'),
  offsetAY:       $('offset-a-y'),
  offsetBX:       $('offset-b-x'),
  offsetBY:       $('offset-b-y'),
  offsetResetA:   $('offset-reset-a'),
  offsetResetB:   $('offset-reset-b'),
  fileInfoA:      $('file-info-a'),
  fileInfoB:      $('file-info-b'),
  outputCanvas:   $('output-canvas'),
  canvasEmpty:    $('canvas-empty'),
  canvasWrapper:  $('canvas-wrapper'),
  dragModeA:      $('drag-mode-a'),
  dragModeB:      $('drag-mode-b'),
  resetOffsets:   $('reset-offsets'),
  zoomIn:         $('zoom-in'),
  zoomOut:        $('zoom-out'),
  zoomLevel:      $('zoom-level'),
  zoomReset:      $('zoom-reset'),
  btnSwap:        $('btn-swap'),
  btnReset:       $('btn-reset'),
  btnExport:      $('btn-export'),
  toast:          $('toast'),
  themeToggle:      $('theme-toggle'),
  onboardingModal:  $('onboarding-modal'),
  onboardingClose:  $('onboarding-close'),
  onboardingGotIt:  $('onboarding-got-it'),
}

// ─── Toast ────────────────────────────────────────────
let toastTimer = null
export function showError(msg) {
  els.toast.textContent = msg
  els.toast.hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { els.toast.hidden = true }, 3500)
}

// ─── Drop zone visual state ───────────────────────────
function setDropState(dropEl, st) {
  dropEl.dataset.state = st
}

function validateFile(file) {
  if (!file) return t.noFile
  if (!ACCEPTED.includes(file.type) && !file.name.endsWith('.pdf')) {
    return t.unsupportedType(file.type || file.name)
  }
  if (file.size > 100 * 1024 * 1024) {
    return t.fileTooLarge((file.size / 1024 / 1024).toFixed(1))
  }
  return null
}

// ─── Drag & Drop wiring ───────────────────────────────
function wireDrop(dropEl, fileInput) {
  dropEl.addEventListener('dragover', (e) => {
    e.preventDefault()
    if (dropEl.dataset.state !== 'loaded') setDropState(dropEl, 'hover')
  })
  dropEl.addEventListener('dragleave', (e) => {
    if (!dropEl.contains(e.relatedTarget)) {
      if (dropEl.dataset.state !== 'loaded') setDropState(dropEl, 'idle')
    }
  })
  dropEl.addEventListener('drop', (e) => {
    e.preventDefault()
    const files = e.dataTransfer.files
    // Multiple files dropped at once: let the window-level handler
    // assign them across both empty layers instead of just this zone.
    if (files.length > 1) {
      if (dropEl.dataset.state !== 'loaded') setDropState(dropEl, 'idle')
      return
    }
    const file = files[0]
    const err = validateFile(file)
    if (err) { showError(err); setDropState(dropEl, 'idle'); return }
    fileInput.dispatchEvent(Object.assign(new Event('_drop'), { droppedFile: file }))
  })
  dropEl.addEventListener('click', (e) => {
    if (e.target.closest('.btn-clear')) return
    if (dropEl.dataset.state !== 'loaded') fileInput.click()
  })
}

wireDrop(els.dropA, els.fileA)
wireDrop(els.dropB, els.fileB)

// ─── Global drag affordance ────────────────────────────
// Highlights both drop zones as soon as a file enters the window
// (not just the exact drop target) and stops the browser from
// navigating away if the file is dropped outside a drop zone.
let dragDepth = 0

window.addEventListener('dragenter', (e) => {
  if (!e.dataTransfer?.types.includes('Files')) return
  dragDepth++
  document.body.classList.add('dragging-file')
})

window.addEventListener('dragover', (e) => {
  if (e.dataTransfer?.types.includes('Files')) e.preventDefault()
})

window.addEventListener('dragleave', () => {
  dragDepth = Math.max(0, dragDepth - 1)
  if (dragDepth === 0) document.body.classList.remove('dragging-file')
})

window.addEventListener('drop', (e) => {
  e.preventDefault()
  dragDepth = 0
  document.body.classList.remove('dragging-file')
  const files = Array.from(e.dataTransfer?.files ?? [])
  if (files.length > 1) assignMultiFiles(files)
})

// Multiple files dropped at once (on a zone or anywhere on the page):
// fill whichever layers are still empty, in A-then-B order.
function assignMultiFiles(files) {
  const queue = [...files]
  for (const layer of ['a', 'b']) {
    if (state[layer].canvas) continue
    const file = queue.shift()
    if (!file) break
    const err = validateFile(file)
    if (err) { showError(err); continue }
    const input = layer === 'a' ? els.fileA : els.fileB
    input.dispatchEvent(Object.assign(new Event('_drop'), { droppedFile: file }))
  }
}

els.pickA.addEventListener('click', (e) => { e.stopPropagation(); els.fileA.click() })
els.pickB.addEventListener('click', (e) => { e.stopPropagation(); els.fileB.click() })

// ─── Slider wiring ────────────────────────────────────
els.opacityA.addEventListener('input', () => {
  state.a.opacity = els.opacityA.value / 100
  els.opacityANum.value = els.opacityA.value
})
els.opacityB.addEventListener('input', () => {
  state.b.opacity = els.opacityB.value / 100
  els.opacityBNum.value = els.opacityB.value
})

// ─── Zoom ─────────────────────────────────────────────
export function setZoom(z) {
  state.zoom = Math.min(4, Math.max(0.25, z))
  els.outputCanvas.style.transform = `scale(${state.zoom})`
  els.zoomLevel.textContent = `${Math.round(state.zoom * 100)}%`
}

els.zoomIn.addEventListener('click', () => setZoom(state.zoom + 0.25))
els.zoomOut.addEventListener('click', () => setZoom(state.zoom - 0.25))
els.zoomReset.addEventListener('click', () => setZoom(1))
els.canvasWrapper.addEventListener('wheel', (e) => {
  if (!e.ctrlKey) return
  e.preventDefault()
  setZoom(state.zoom + (e.deltaY < 0 ? 0.1 : -0.1))
}, { passive: false })

// ─── Drag mode ────────────────────────────────────────
export function setDragMode(mode) {
  state.dragMode = state.dragMode === mode ? null : mode
  els.dragModeA.dataset.active = String(state.dragMode === 'a')
  els.dragModeB.dataset.active = String(state.dragMode === 'b')
  els.canvasWrapper.dataset.drag = state.dragMode ?? ''
}

els.dragModeA.addEventListener('click', () => setDragMode('a'))
els.dragModeB.addEventListener('click', () => setDragMode('b'))

// ─── Offset display ───────────────────────────────────
export function updateOffsetDisplay(layer) {
  const st = state[layer]
  const xEl = layer === 'a' ? els.offsetAX : els.offsetBX
  const yEl = layer === 'a' ? els.offsetAY : els.offsetBY
  xEl.value = Math.round(st.offset.x)
  yEl.value = Math.round(st.offset.y)
}

// ─── PDF page picker ──────────────────────────────────
// Renders a thumbnail grid for every page of pdfDoc and resolves with
// the page number the user clicks. Resolves with currentPage if closed.
export function openPagePicker(layer, pdfDoc, totalPages, currentPage = 1) {
  return new Promise((resolve) => {
    const grid = els.pagePickerGrid
    grid.innerHTML = ''
    els.pagePickerTitle.textContent = t.pickPageTitle(layer.toUpperCase())
    els.pagePicker.hidden = false

    let settled = false
    const cleanup = () => {
      if (settled) return
      settled = true
      els.pagePicker.hidden = true
      els.pagePickerClose.removeEventListener('click', onClose)
      els.pagePicker.removeEventListener('click', onOverlayClick)
    }
    const onClose = () => { cleanup(); resolve(currentPage) }
    const onOverlayClick = (e) => { if (e.target === els.pagePicker) onClose() }
    els.pagePickerClose.addEventListener('click', onClose)
    els.pagePicker.addEventListener('click', onOverlayClick)

    for (let n = 1; n <= totalPages; n++) {
      const thumb = document.createElement('button')
      thumb.className = 'page-picker-thumb'
      if (n === currentPage) thumb.classList.add('selected')
      thumb.addEventListener('click', () => { cleanup(); resolve(n) })

      const canvas = document.createElement('canvas')
      const label = document.createElement('span')
      label.textContent = n
      thumb.append(canvas, label)
      grid.appendChild(thumb)

      pdfDoc.getPage(n).then((page) => {
        const viewport = page.getViewport({ scale: 0.25 })
        canvas.width = viewport.width
        canvas.height = viewport.height
        return page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise
      }).then(() => {
        thumb.classList.add('ready')
      }).catch(() => {})
    }
  })
}

// ─── Layer loaded state ───────────────────────────────
export function setLayerLoaded(layer, fileName, totalPages, pageNum = 1) {
  const isA = layer === 'a'
  const drop         = isA ? els.dropA         : els.dropB
  const controls     = isA ? els.controlsA     : els.controlsB
  const clearBtn     = isA ? els.clearA        : els.clearB
  const pageCtrl     = isA ? els.pageControlA  : els.pageControlB
  const pageInfo     = isA ? els.pageAInfo     : els.pageBInfo
  const offsetDisp   = isA ? els.offsetDisplayA : els.offsetDisplayB
  const fileInfo     = isA ? els.fileInfoA     : els.fileInfoB
  const st           = isA ? state.a           : state.b

  setDropState(drop, 'loaded')
  controls.hidden = false
  clearBtn.hidden = false
  offsetDisp.hidden = false
  fileInfo.textContent = fileName

  st.totalPages = totalPages
  st.pageNum = pageNum

  if (totalPages > 1) {
    pageCtrl.hidden = false
    pageInfo.textContent = `${pageNum} / ${totalPages}`
  } else {
    pageCtrl.hidden = true
  }

  updateOffsetDisplay(layer)
  updateActionButtons()

  // Dragging shouldn't require pressing "Capa A/B" first — arm it
  // automatically for whichever layer just loaded, if nothing is active yet.
  if (!state.dragMode) setDragMode(layer)
}

export function setLayerCleared(layer) {
  const isA = layer === 'a'
  const drop         = isA ? els.dropA         : els.dropB
  const controls     = isA ? els.controlsA     : els.controlsB
  const clearBtn     = isA ? els.clearA        : els.clearB
  const pageCtrl     = isA ? els.pageControlA  : els.pageControlB
  const offsetDisp   = isA ? els.offsetDisplayA : els.offsetDisplayB
  const fileInfo     = isA ? els.fileInfoA     : els.fileInfoB
  const st           = isA ? state.a           : state.b

  setDropState(drop, 'idle')
  controls.hidden = true
  clearBtn.hidden = true
  pageCtrl.hidden = true
  offsetDisp.hidden = true
  fileInfo.textContent = ''
  st.canvas = null
  st.pageNum = 1
  st.totalPages = 1
  st.offset = { x: 0, y: 0 }

  // disable drag mode if it was for this layer, but keep dragging
  // available for the other layer if it's still loaded
  if (state.dragMode === layer) {
    setDragMode(null)
    const other = layer === 'a' ? 'b' : 'a'
    if (state[other].canvas) setDragMode(other)
  }

  updateCanvasVisibility()
  updateActionButtons()
}

// ─── Canvas visibility ────────────────────────────────
export function updateCanvasVisibility() {
  const hasAny = !!(state.a.canvas || state.b.canvas)
  els.canvasEmpty.hidden   = hasAny
  els.canvasWrapper.hidden = !hasAny
}

// ─── Action buttons ───────────────────────────────────
export function updateActionButtons() {
  const bothLoaded = !!(state.a.canvas && state.b.canvas)
  const anyLoaded  = !!(state.a.canvas || state.b.canvas)
  els.btnSwap.disabled   = !bothLoaded
  els.btnReset.disabled  = !anyLoaded
  els.btnExport.disabled = !anyLoaded
}

// ─── Page info ────────────────────────────────────────
export function updatePageInfo(layer) {
  const isA = layer === 'a'
  const st       = isA ? state.a : state.b
  const pageInfo = isA ? els.pageAInfo : els.pageBInfo
  const prevBtn  = isA ? els.pageAPrev : els.pageBPrev
  const nextBtn  = isA ? els.pageANext : els.pageBNext
  pageInfo.textContent = `${st.pageNum} / ${st.totalPages}`
  prevBtn.disabled = st.pageNum <= 1
  nextBtn.disabled = st.pageNum >= st.totalPages
}

// ─── Loading state ────────────────────────────────────
export function setLoading(layer, loading) {
  const drop = layer === 'a' ? els.dropA : els.dropB
  drop.classList.toggle('loading', loading)
}

// ─── Theme (dark/light) ────────────────────────────────
const THEME_KEY = 'superponer-pdf-theme'

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme
  if (els.themeToggle) els.themeToggle.textContent = theme === 'light' ? '☀️' : '🌙'
}

// Light is the primary theme — it's what :root renders by default, so
// only switch away from it when the user explicitly picked dark before.
const savedTheme = localStorage.getItem(THEME_KEY)
applyTheme(savedTheme || 'light')

els.themeToggle?.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'
  localStorage.setItem(THEME_KEY, next)
  applyTheme(next)
})

// ─── Onboarding ────────────────────────────────────────
const ONBOARDED_KEY = 'superponer-pdf-onboarded'

function closeOnboarding() {
  els.onboardingModal.hidden = true
  localStorage.setItem(ONBOARDED_KEY, '1')
}

if (els.onboardingModal && !localStorage.getItem(ONBOARDED_KEY)) {
  els.onboardingModal.hidden = false
}
els.onboardingClose?.addEventListener('click', closeOnboarding)
els.onboardingGotIt?.addEventListener('click', closeOnboarding)
els.onboardingModal?.addEventListener('click', (e) => {
  if (e.target === els.onboardingModal) closeOnboarding()
})
