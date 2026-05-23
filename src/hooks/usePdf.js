import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

let pdfjsLib = null

async function getPdfjs() {
  if (pdfjsLib) return pdfjsLib
  const lib = await import('pdfjs-dist')
  lib.GlobalWorkerOptions.workerSrc = workerUrl
  pdfjsLib = lib
  return lib
}

// Renders every page of a PDF file to a Blob (JPEG), calling onPage for each.
// onPage(blob, pageNumber, totalPages) — called in order, page 1..n
export async function renderPdfPages(file, onPage) {
  const lib = await getPdfjs()
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await lib.getDocument({ data: arrayBuffer }).promise
  const total = pdf.numPages

  for (let i = 1; i <= total; i++) {
    const page = await pdf.getPage(i)
    // Scale 2× for better OCR resolution
    const viewport = page.getViewport({ scale: 2.0 })

    const canvas = document.createElement('canvas')
    canvas.width = viewport.width
    canvas.height = viewport.height

    await page.render({
      canvasContext: canvas.getContext('2d'),
      viewport,
    }).promise

    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.92)
    )

    onPage(blob, i, total)
  }
}
