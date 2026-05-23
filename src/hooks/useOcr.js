import { useEffect, useRef, useState } from 'react'

let ocrInstance = null
let initPromise = null

export function useOcr(dispatch) {
  const [ready, setReady] = useState(false)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true

    async function init() {
      try {
        const { PaddleOcrService, isWebGpuAvailable } = await import('ppu-paddle-ocr/web')

        const gpuAvailable = await isWebGpuAvailable()
        dispatch({ type: 'SET_GPU_MODE', payload: gpuAvailable ? 'webgpu' : 'wasm' })

        if (!ocrInstance) {
          ocrInstance = new PaddleOcrService({
            detection: { maxSideLength: 1920 },
            recognition: { strategy: 'per-box' },
          })
          initPromise = ocrInstance.initialize()
        }

        await initPromise

        if (mountedRef.current) {
          dispatch({ type: 'SET_ENGINE_STATUS', payload: 'ready' })
          setReady(true)
        }
      } catch (err) {
        console.error('OCR init failed:', err)
        if (mountedRef.current) {
          dispatch({ type: 'SET_ENGINE_STATUS', payload: 'error' })
        }
      }
    }

    init()

    return () => {
      mountedRef.current = false
    }
  }, [dispatch])

  async function recognize(canvasEl) {
    if (!ocrInstance) throw new Error('OCR not initialized')
    return ocrInstance.recognize(canvasEl)
  }

  async function retryInit() {
    ocrInstance = null
    initPromise = null
    setReady(false)
    dispatch({ type: 'SET_ENGINE_STATUS', payload: 'initializing' })

    try {
      const { PaddleOcrService, isWebGpuAvailable } = await import('ppu-paddle-ocr/web')
      const gpuAvailable = await isWebGpuAvailable()
      dispatch({ type: 'SET_GPU_MODE', payload: gpuAvailable ? 'webgpu' : 'wasm' })

      ocrInstance = new PaddleOcrService({
        detection: { maxSideLength: 1920 },
        recognition: { strategy: 'per-box' },
      })
      initPromise = ocrInstance.initialize()
      await initPromise

      dispatch({ type: 'SET_ENGINE_STATUS', payload: 'ready' })
      setReady(true)
    } catch (err) {
      console.error('OCR retry failed:', err)
      dispatch({ type: 'SET_ENGINE_STATUS', payload: 'error' })
    }
  }

  return { ready, recognize, retryInit }
}
