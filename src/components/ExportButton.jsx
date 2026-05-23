export default function ExportButton({ scans }) {
  if (scans.filter(s => s.status === 'done').length < 2) return null

  function exportAll() {
    const doneScans = scans.filter(s => s.status === 'done')
    const content = doneScans
      .map((scan, i) => {
        const time = new Date(scan.timestamp).toLocaleString()
        return `--- Document ${i + 1} | ${time} ---\n\n${scan.text ?? ''}`
      })
      .join('\n\n\n')

    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ocr-export-${Date.now()}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <button
      onClick={exportAll}
      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-800 text-white text-sm font-medium hover:bg-gray-700 transition-colors shadow-sm"
    >
      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
      </svg>
      Export All as .txt
    </button>
  )
}
