import './style.css'
import {
  state, els, showError,
  setLayerLoaded, setLayerCleared,
  updateCanvasVisibility, updateActionButtons,
  updatePageInfo, updateOffsetDisplay,
  setLoading, setZoom, setDragMode,
  openPagePicker
} from './ui.js'
import { loadPdfDocument, renderPdfPage } from './pdf-loader.js'
import { loadImage } from './image-loader.js'
import { composite, fitCanvasToSize } from './compositor.js'
import { exportPng } from './export.js'
import { t } from './i18n.js'

// ─── PDF page cache ───────────────────────────────────
// Pages already rendered for the current file are kept per-layer so
// navigating/re-picking pages doesn't re-decode the PDF each time.
async function getPage(st, pageNum) {
  if (st._pageCache.has(pageNum)) return st._pageCache.get(pageNum)
  const canvas = await renderPdfPage(st._pdfDoc, pageNum, 1.5)
  st._pageCache.set(pageNum, canvas)
  return canvas
}

// ─── Match page size to the other layer ────────────────
// Different documents can have different page sizes (A4 vs Letter,
// different render DPI, etc). Scale the incoming page to whatever the
// other loaded layer already has so both overlay at the same frame.
function fitToSibling(layer, canvas) {
  const other = state[layer === 'a' ? 'b' : 'a'].canvas
  if (!other || (canvas.width === other.width && canvas.height === other.height)) return canvas
  return fitCanvasToSize(canvas, other.width, other.height)
}

// ─── Load file ────────────────────────────────────────
async function processFile(layer, file) {
  const isPdf = file.type === 'application/pdf' || file.name.endsWith('.pdf')
  const st    = state[layer]
  const thumb = layer === 'a' ? els.thumbA : els.thumbB

  setLoading(layer, true)
  try {
    let canvas, totalPages = 1, pageNum = 1
    if (isPdf) {
      const pdfDoc = await loadPdfDocument(file)
      totalPages = pdfDoc.numPages
      st._file = file
      st._pdfDoc = pdfDoc
      st._pageCache = new Map()
      if (totalPages > 1) {
        pageNum = await openPagePicker(layer, pdfDoc, totalPages, 1)
      }
      canvas = await getPage(st, pageNum)
    } else {
      canvas = await loadImage(file)
      st._file = null
      st._pdfDoc = null
      st._pageCache = null
    }
    st.canvas = fitToSibling(layer, canvas)
    drawThumb(thumb, st.canvas)
    setLayerLoaded(layer, file.name, totalPages, pageNum)
    updatePageInfo(layer)
    updateCanvasVisibility()
    render()
  } catch (err) {
    showError(t.loadFileError(file.name, err.message))
  } finally {
    setLoading(layer, false)
  }
}

// ─── Thumbnail ────────────────────────────────────────
function drawThumb(thumbCanvas, sourceCanvas) {
  const maxW = 240, maxH = 220
  const ratio = Math.min(maxW / sourceCanvas.width, maxH / sourceCanvas.height, 1)
  thumbCanvas.width  = Math.round(sourceCanvas.width  * ratio)
  thumbCanvas.height = Math.round(sourceCanvas.height * ratio)
  thumbCanvas.getContext('2d').drawImage(sourceCanvas, 0, 0, thumbCanvas.width, thumbCanvas.height)
}

// ─── Render composite ─────────────────────────────────
let rafPending = false
export function render() {
  if (rafPending) return
  rafPending = true
  requestAnimationFrame(() => {
    rafPending = false
    composite(
      els.outputCanvas,
      state.a.canvas, state.a.opacity, state.a.offset,
      state.b.canvas, state.b.opacity, state.b.offset
    )
  })
}

// ─── Opacity → re-render ──────────────────────────────
els.opacityA.addEventListener('input', render)
els.opacityB.addEventListener('input', render)

// ─── Opacity numeric input ─────────────────────────────
function wireOpacityNum(numInput, slider, layer) {
  numInput.addEventListener('input', () => {
    const clamped = Math.min(100, Math.max(0, Number(numInput.value) || 0))
    slider.value = clamped
    state[layer].opacity = clamped / 100
    render()
  })
  numInput.addEventListener('blur', () => { numInput.value = slider.value })
}
wireOpacityNum(els.opacityANum, els.opacityA, 'a')
wireOpacityNum(els.opacityBNum, els.opacityB, 'b')

// ─── Offset numeric inputs ─────────────────────────────
function wireOffsetNum(input, layer, axis) {
  input.addEventListener('input', () => {
    const val = Number(input.value)
    if (Number.isNaN(val)) return
    state[layer].offset[axis] = val
    render()
  })
  input.addEventListener('blur', () => updateOffsetDisplay(layer))
}
wireOffsetNum(els.offsetAX, 'a', 'x')
wireOffsetNum(els.offsetAY, 'a', 'y')
wireOffsetNum(els.offsetBX, 'b', 'x')
wireOffsetNum(els.offsetBY, 'b', 'y')

// ─── File inputs ──────────────────────────────────────
function wireFileInput(input, layer) {
  input.addEventListener('change', () => {
    if (input.files[0]) processFile(layer, input.files[0])
    input.value = ''
  })
  input.addEventListener('_drop', (e) => processFile(layer, e.droppedFile))
}
wireFileInput(els.fileA, 'a')
wireFileInput(els.fileB, 'b')

// ─── Clear ────────────────────────────────────────────
els.clearA.addEventListener('click', () => { setLayerCleared('a'); render() })
els.clearB.addEventListener('click', () => { setLayerCleared('b'); render() })

// ─── Page navigation ──────────────────────────────────
async function setPage(layer, pageNum) {
  const st = state[layer]
  setLoading(layer, true)
  try {
    st.pageNum = pageNum
    st.canvas = fitToSibling(layer, await getPage(st, pageNum))
    drawThumb(layer === 'a' ? els.thumbA : els.thumbB, st.canvas)
    updatePageInfo(layer)
    render()
  } catch (err) {
    showError(t.loadPageError(err.message))
  } finally {
    setLoading(layer, false)
  }
}

async function changePage(layer, delta) {
  const st = state[layer]
  if (!st._pdfDoc) return
  const next = st.pageNum + delta
  if (next < 1 || next > st.totalPages) return
  await setPage(layer, next)
}
els.pageAPrev.addEventListener('click', () => changePage('a', -1))
els.pageANext.addEventListener('click', () => changePage('a', +1))
els.pageBPrev.addEventListener('click', () => changePage('b', -1))
els.pageBNext.addEventListener('click', () => changePage('b', +1))

async function pickPage(layer) {
  const st = state[layer]
  if (!st._pdfDoc) return
  const chosen = await openPagePicker(layer, st._pdfDoc, st.totalPages, st.pageNum)
  if (chosen === st.pageNum) return
  await setPage(layer, chosen)
}
els.pageAPick.addEventListener('click', () => pickPage('a'))
els.pageBPick.addEventListener('click', () => pickPage('b'))

// ─── Go to page N ──────────────────────────────────────
function wireGoto(input, layer) {
  const go = () => {
    const st = state[layer]
    if (!st._pdfDoc || !input.value) return
    const n = Math.min(st.totalPages, Math.max(1, Math.round(Number(input.value))))
    input.value = ''
    if (Number.isFinite(n) && n !== st.pageNum) setPage(layer, n)
  }
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { go(); input.blur() } })
  input.addEventListener('blur', go)
}
wireGoto(els.pageAGoto, 'a')
wireGoto(els.pageBGoto, 'b')

// ─── Canvas drag to move layers ───────────────────────
let dragActive = false
let dragLastX = 0, dragLastY = 0

els.canvasWrapper.addEventListener('mousedown', (e) => {
  if (!state.dragMode) return
  if (!state[state.dragMode].canvas) return
  e.preventDefault()
  dragActive = true
  dragLastX = e.clientX
  dragLastY = e.clientY
  els.canvasWrapper.classList.add('dragging')
})

window.addEventListener('mousemove', (e) => {
  if (!dragActive || !state.dragMode) return
  const dx = (e.clientX - dragLastX) / state.zoom
  const dy = (e.clientY - dragLastY) / state.zoom
  dragLastX = e.clientX
  dragLastY = e.clientY
  state[state.dragMode].offset.x += dx
  state[state.dragMode].offset.y += dy
  updateOffsetDisplay(state.dragMode)
  render()
})

window.addEventListener('mouseup', () => {
  if (!dragActive) return
  dragActive = false
  els.canvasWrapper.classList.remove('dragging')
})

// ─── Offset reset buttons ─────────────────────────────
function resetOffset(layer) {
  state[layer].offset = { x: 0, y: 0 }
  updateOffsetDisplay(layer)
  render()
}
els.offsetResetA.addEventListener('click', () => resetOffset('a'))
els.offsetResetB.addEventListener('click', () => resetOffset('b'))
els.resetOffsets.addEventListener('click', () => { resetOffset('a'); resetOffset('b') })

// ─── Swap layers ──────────────────────────────────────
els.btnSwap.addEventListener('click', () => {
  const tmp = { canvas: state.a.canvas, _file: state.a._file, _pdfDoc: state.a._pdfDoc, _pageCache: state.a._pageCache, pageNum: state.a.pageNum, totalPages: state.a.totalPages, offset: state.a.offset }
  state.a.canvas = state.b.canvas; state.a._file = state.b._file
  state.a._pdfDoc = state.b._pdfDoc; state.a._pageCache = state.b._pageCache
  state.a.pageNum = state.b.pageNum; state.a.totalPages = state.b.totalPages; state.a.offset = state.b.offset
  state.b.canvas = tmp.canvas; state.b._file = tmp._file
  state.b._pdfDoc = tmp._pdfDoc; state.b._pageCache = tmp._pageCache
  state.b.pageNum = tmp.pageNum; state.b.totalPages = tmp.totalPages; state.b.offset = tmp.offset
  if (state.a.canvas) drawThumb(els.thumbA, state.a.canvas)
  if (state.b.canvas) drawThumb(els.thumbB, state.b.canvas)
  updateOffsetDisplay('a'); updateOffsetDisplay('b')
  render()
})

// ─── Reset vista ──────────────────────────────────────
els.btnReset.addEventListener('click', () => {
  els.opacityA.value = 100; state.a.opacity = 1; els.opacityANum.value = 100
  els.opacityB.value = 80;  state.b.opacity = 0.8; els.opacityBNum.value = 80
  resetOffset('a'); resetOffset('b')
  setZoom(1)
  render()
})

// ─── Export ───────────────────────────────────────────
els.btnExport.addEventListener('click', () => exportPng(els.outputCanvas))
