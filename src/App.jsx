import { useCallback, useReducer } from 'react'
import { useOcr } from './hooks/useOcr.js'
import { renderPdfPages } from './hooks/usePdf.js'
import EngineStatus from './components/EngineStatus.jsx'
import ImageInput from './components/ImageInput.jsx'
import ScanCard from './components/ScanCard.jsx'
import ExportButton from './components/ExportButton.jsx'

const MAX_DIMENSION = 2048

function reducer(state, action) {
  switch (action.type) {
    case 'SET_ENGINE_STATUS':
      return { ...state, engineStatus: action.payload }
    case 'SET_GPU_MODE':
      return { ...state, gpuMode: action.payload }
    case 'ADD_SCAN':
      return { ...state, scans: [action.payload, ...state.scans] }
    case 'UPDATE_SCAN':
      return {
        ...state,
        scans: state.scans.map(s => s.id === action.payload.id ? { ...s, ...action.payload } : s),
      }
    case 'DELETE_SCAN':
      return { ...state, scans: state.scans.filter(s => s.id !== action.payload) }
    case 'CLEAR_ALL':
      return { ...state, scans: [] }
    default:
      return state
  }
}

const initialState = { scans: [], engineStatus: 'initializing', gpuMode: null }

export default function App() {
  const [state, dispatch] = useReducer(reducer, initialState)
  const { ready, recognize, retryInit } = useOcr(dispatch)

  const processBlob = useCallback(async (blob, label) => {
    const id = crypto.randomUUID()
    const imageUrl = URL.createObjectURL(blob)

    dispatch({
      type: 'ADD_SCAN',
      payload: { id, imageUrl, label: label ?? null, text: null, timestamp: Date.now(), charCount: 0, processingMs: null, status: 'processing', error: null },
    })

    try {
      // Draw the original image at natural size (capped at 2048px) — keep all color info
      const canvas = await blobToCanvas(imageUrl)

      const start = performance.now()
      const result = await recognize(canvas)
      const processingMs = Math.round(performance.now() - start)

      const text = result?.text ?? ''
      dispatch({
        type: 'UPDATE_SCAN',
        payload: { id, text, charCount: text.length, processingMs, status: 'done' },
      })
    } catch (err) {
      console.error('OCR pipeline error:', err)
      dispatch({
        type: 'UPDATE_SCAN',
        payload: { id, status: 'error', error: err?.message ?? 'OCR failed for this image.' },
      })
    }
  }, [recognize])

  const onImage = useCallback((blob) => {
    if (!ready) return
    processBlob(blob, null)
  }, [ready, processBlob])

  const onPdf = useCallback(async (file) => {
    if (!ready) return
    try {
      await renderPdfPages(file, (blob, pageNum, total) => {
        const label = total > 1 ? `${file.name} — page ${pageNum}/${total}` : file.name
        processBlob(blob, label)
      })
    } catch (err) {
      console.error('PDF render failed:', err)
    }
  }, [ready, processBlob])

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <EngineStatus engineStatus={state.engineStatus} gpuMode={state.gpuMode} onRetry={retryInit} />

      <header className="bg-white border-b border-gray-200 px-4 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-bold text-gray-900">Document OCR</h1>
            <p className="text-xs text-gray-400">Powered by PaddleOCR v5 · runs entirely in your browser</p>
          </div>
          <div className="flex items-center gap-2">
            <ExportButton scans={state.scans} />
            {state.scans.length > 0 && (
              <button
                onClick={() => dispatch({ type: 'CLEAR_ALL' })}
                className="px-3 py-2 rounded-lg border border-gray-300 text-sm text-gray-600 font-medium hover:bg-gray-50 transition-colors"
              >
                Clear All
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-6 space-y-6">
        <div>
          {!ready && (
            <p className="text-xs text-center text-gray-400 mb-3">
              {state.engineStatus === 'initializing'
                ? 'Loading OCR engine…'
                : 'OCR engine unavailable.'}
            </p>
          )}
          <ImageInput onImage={onImage} onPdf={onPdf} disabled={!ready} />
        </div>

        {state.scans.length > 0 && (
          <div className="space-y-4">
            {state.scans.map(scan => (
              <ScanCard
                key={scan.id}
                scan={scan}
                gpuMode={state.gpuMode}
                onDelete={() => dispatch({ type: 'DELETE_SCAN', payload: scan.id })}
              />
            ))}
          </div>
        )}

        {state.scans.length === 0 && ready && (
          <div className="text-center py-12 text-gray-400 text-sm">
            Upload, paste, or capture a document image — or drop a PDF to scan all pages.
          </div>
        )}
      </main>
    </div>
  )
}

async function blobToCanvas(objectUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      let w = img.naturalWidth
      let h = img.naturalHeight

      if (Math.max(w, h) > MAX_DIMENSION) {
        const scale = MAX_DIMENSION / Math.max(w, h)
        w = Math.round(w * scale)
        h = Math.round(h * scale)
      }

      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      // Boost contrast + slight sharpness using CSS filter on canvas context.
      // Keeps full color — PaddleOCR's detection model uses all three channels.
      ctx.filter = 'contrast(1.4) brightness(1.05)'
      ctx.drawImage(img, 0, 0, w, h)
      ctx.filter = 'none'
      resolve(canvas)
    }
    img.onerror = reject
    img.src = objectUrl
  })
}
