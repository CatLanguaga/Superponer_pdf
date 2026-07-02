// Scales `source` to fit within targetW×targetH (preserving aspect
// ratio, centered) so pages of different sizes still overlay comparably
// instead of drifting apart at different scales.
export function fitCanvasToSize(source, targetW, targetH) {
  const scale = Math.min(targetW / source.width, targetH / source.height)
  const w = Math.round(source.width * scale)
  const h = Math.round(source.height * scale)
  const x = Math.round((targetW - w) / 2)
  const y = Math.round((targetH - h) / 2)

  const out = document.createElement('canvas')
  out.width = targetW
  out.height = targetH
  out.getContext('2d').drawImage(source, x, y, w, h)
  return out
}

export function composite(
  outputCanvas,
  canvasA, opacityA, offsetA = { x: 0, y: 0 },
  canvasB, opacityB, offsetB = { x: 0, y: 0 }
) {
  // Output frame is fixed to the layers' natural size — offset only
  // shifts where content is drawn inside it, never grows the canvas.
  const w = Math.max(canvasA?.width  ?? 0, canvasB?.width  ?? 0, 1)
  const h = Math.max(canvasA?.height ?? 0, canvasB?.height ?? 0, 1)

  outputCanvas.width  = w
  outputCanvas.height = h

  const ctx = outputCanvas.getContext('2d')
  ctx.clearRect(0, 0, w, h)

  if (canvasA) {
    ctx.globalAlpha = Math.max(0, Math.min(1, opacityA))
    ctx.drawImage(canvasA, offsetA.x, offsetA.y)
  }
  if (canvasB) {
    ctx.globalAlpha = Math.max(0, Math.min(1, opacityB))
    ctx.drawImage(canvasB, offsetB.x, offsetB.y)
  }
  ctx.globalAlpha = 1
}
