import { useEffect, useRef, useState } from 'react'
import CameraCapture from './CameraCapture.jsx'

const MAX_FILE_BYTES = 5 * 1024 * 1024

export default function ImageInput({ onImage, onPdf, disabled }) {
  const inputRef = useRef(null)
  const [dragOver, setDragOver] = useState(false)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [sizeError, setSizeError] = useState(false)
  const isTouchDevice = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

  useEffect(() => {
    function onPaste(e) {
      const items = Array.from(e.clipboardData?.items ?? [])
      const imageItem = items.find(item => item.type.startsWith('image/'))
      if (!imageItem) return
      handleBlob(imageItem.getAsFile())
    }
    document.addEventListener('paste', onPaste)
    return () => document.removeEventListener('paste', onPaste)
  }, [disabled])

  function handleFile(file) {
    if (!file) return
    setSizeError(false)

    if (file.type === 'application/pdf') {
      onPdf(file)
      return
    }

    if (!file.type.startsWith('image/')) return

    if (file.size > MAX_FILE_BYTES) { setSizeError(true); return }
    onImage(file)
  }

  function handleBlob(blob) {
    if (!blob) return
    setSizeError(false)
    if (blob.size > MAX_FILE_BYTES) { setSizeError(true); return }
    onImage(blob)
  }

  function onFileChange(e) {
    handleFile(e.target.files?.[0])
    e.target.value = ''
  }

  function onDrop(e) {
    e.preventDefault()
    setDragOver(false)
    handleFile(e.dataTransfer.files?.[0])
  }

  return (
    <>
      <div
        onClick={() => !disabled && inputRef.current?.click()}
        onDragOver={isTouchDevice ? undefined : (e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={isTouchDevice ? undefined : () => setDragOver(false)}
        onDrop={isTouchDevice ? undefined : onDrop}
        className={[
          'relative flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-8 text-center transition-colors cursor-pointer select-none',
          dragOver ? 'border-blue-400 bg-blue-50' : 'border-gray-300 hover:border-blue-300 hover:bg-gray-50',
          disabled ? 'opacity-50 cursor-not-allowed' : '',
        ].join(' ')}
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>

        <div>
          <p className="text-sm font-medium text-gray-700">
            {isTouchDevice ? 'Tap to upload a document or PDF' : 'Drop an image or PDF here, or click to upload'}
          </p>
          {!isTouchDevice && (
            <p className="text-xs text-gray-400 mt-1">Also supports Ctrl+V paste for images</p>
          )}
          <p className="text-xs text-gray-400 mt-0.5">Images max 5 MB · JPG, PNG, WEBP · PDF (all pages auto-scanned)</p>
        </div>

        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); if (!disabled) setCameraOpen(true) }}
          disabled={disabled}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-gray-300 text-sm text-gray-700 font-medium shadow-sm hover:bg-gray-50 disabled:opacity-50 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          Use Camera
        </button>

        <input
          ref={inputRef}
          type="file"
          accept="image/*,application/pdf"
          className="hidden"
          onChange={onFileChange}
        />
      </div>

      {sizeError && (
        <p className="mt-2 text-sm text-red-600 text-center">
          File exceeds 5 MB limit. Please choose a smaller image.
        </p>
      )}

      {cameraOpen && (
        <CameraCapture
          onCapture={(blob) => { setCameraOpen(false); handleBlob(blob) }}
          onClose={() => setCameraOpen(false)}
        />
      )}
    </>
  )
}
