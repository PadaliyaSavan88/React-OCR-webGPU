import { useState } from 'react'

export default function ScanCard({ scan, gpuMode, onDelete }) {
  const [copied, setCopied] = useState(false)

  async function copyText() {
    await navigator.clipboard.writeText(scan.text ?? '')
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const gpuBadge = gpuMode === 'webgpu'
    ? <span className="px-2 py-0.5 text-xs rounded-full bg-purple-100 text-purple-700 font-medium">WebGPU</span>
    : gpuMode === 'wasm'
    ? <span className="px-2 py-0.5 text-xs rounded-full bg-gray-100 text-gray-500 font-medium">WASM</span>
    : null

  const formattedTime = new Date(scan.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  const isPdfPage = !!scan.label

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
      {isPdfPage && (
        <div className="flex items-center gap-2 px-4 py-2 bg-orange-50 border-b border-orange-100 text-xs text-orange-700 font-medium">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
          {scan.label}
        </div>
      )}
      <div className="flex flex-col sm:flex-row gap-0">
        {/* Thumbnail */}
        <div className="sm:w-48 shrink-0 bg-gray-50 border-b sm:border-b-0 sm:border-r border-gray-200 flex items-center justify-center p-3">
          <img
            src={scan.imageUrl}
            alt="Scanned document"
            className="max-h-48 sm:max-h-40 w-full object-contain rounded-lg"
          />
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col min-w-0">
          {scan.status === 'processing' && (
            <div className="flex-1 flex items-center justify-center gap-2 p-6 text-gray-500 text-sm">
              <svg className="animate-spin h-4 w-4 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              Preprocessing &amp; extracting text…
            </div>
          )}

          {scan.status === 'error' && (
            <div className="flex-1 flex items-center gap-2 p-6 text-red-600 text-sm">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 shrink-0" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              {scan.error ?? 'OCR failed for this image.'}
            </div>
          )}

          {scan.status === 'done' && (
            <textarea
              readOnly
              value={scan.text}
              className="flex-1 resize-none p-4 text-sm text-gray-800 font-mono bg-transparent outline-none min-h-[120px]"
              placeholder="No text detected."
            />
          )}

          {/* Footer */}
          <div className="flex flex-wrap items-center gap-2 px-4 py-2 border-t border-gray-100 bg-gray-50/50 text-xs text-gray-500">
            <span>{formattedTime}</span>
            {scan.status === 'done' && (
              <>
                <span>·</span>
                <span>{scan.charCount ?? 0} chars</span>
                {scan.processingMs != null && (
                  <>
                    <span>·</span>
                    <span>{(scan.processingMs / 1000).toFixed(1)}s</span>
                  </>
                )}
              </>
            )}
            {gpuBadge}

            <div className="ml-auto flex items-center gap-2">
              {scan.status === 'done' && (
                <button
                  onClick={copyText}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-gray-200 transition-colors text-gray-600"
                >
                  {copied ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-green-600" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  )}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              )}
              <button
                onClick={onDelete}
                className="p-1 rounded-lg hover:bg-red-100 text-gray-400 hover:text-red-500 transition-colors"
                title="Delete scan"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
