export default function EngineStatus({ engineStatus, gpuMode, onRetry }) {
  if (engineStatus === 'ready') return null

  const badge = gpuMode === 'webgpu'
    ? <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-purple-100 text-purple-700 font-medium">WebGPU</span>
    : gpuMode === 'wasm'
    ? <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-gray-100 text-gray-600 font-medium">WASM</span>
    : null

  if (engineStatus === 'initializing') {
    return (
      <div className="w-full bg-yellow-50 border-b border-yellow-200 px-4 py-3 flex items-center gap-3 text-sm text-yellow-800">
        <svg className="animate-spin h-4 w-4 text-yellow-600 shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
        </svg>
        <span>Loading OCR engine — downloading models (~20–40 MB, cached after first load){badge}</span>
      </div>
    )
  }

  if (engineStatus === 'error') {
    return (
      <div className="w-full bg-red-50 border-b border-red-200 px-4 py-3 flex items-center justify-between text-sm text-red-800">
        <span>OCR engine failed to load. Check your connection and try again.</span>
        <button
          onClick={onRetry}
          className="ml-4 px-3 py-1 rounded bg-red-600 text-white text-xs font-medium hover:bg-red-700 transition-colors"
        >
          Retry
        </button>
      </div>
    )
  }

  return null
}
