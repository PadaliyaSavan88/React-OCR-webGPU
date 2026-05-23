import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    // onnxruntime-web ships a CJS-ified bundle — let Vite pre-bundle it to clean ESM.
    // ppu-paddle-ocr/ppu-ocv are pure ESM; exclude them so their static ort import
    // resolves to the pre-bundled onnxruntime-web chunk rather than being double-bundled.
    // @techstark/opencv-js is a browser WASM module that must not be transformed.
    exclude: ['ppu-paddle-ocr', 'ppu-ocv'],
    include: ['onnxruntime-web'],
  },
  server: {
    headers: {
      // Required for SharedArrayBuffer (multi-threaded ONNX WASM)
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
})
