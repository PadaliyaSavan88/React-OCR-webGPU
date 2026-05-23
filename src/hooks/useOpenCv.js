import opencvUrl from '@techstark/opencv-js/dist/opencv.js?url'
import { useEffect, useState } from 'react'

const MAX_DIMENSION = 2048

export function useOpenCv() {
  const [cvReady, setCvReady] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function loadCv() {
      if (window.cv?.Mat) {
        if (!cancelled) setCvReady(true)
        return
      }

      try {
        await new Promise((resolve, reject) => {
          if (document.querySelector('script[data-opencv]')) { resolve(); return }
          const script = document.createElement('script')
          script.setAttribute('data-opencv', '')
          script.src = opencvUrl
          script.onload = resolve
          script.onerror = () => reject(new Error('Failed to load opencv.js'))
          document.head.appendChild(script)
        })

        await new Promise((resolve) => {
          if (window.cv?.Mat) { resolve(); return }
          const hook = () => resolve()
          if (window.cv) {
            window.cv.onRuntimeInitialized = hook
          } else {
            const id = setInterval(() => {
              if (window.cv?.Mat) { clearInterval(id); resolve() }
              else if (window.cv) { clearInterval(id); window.cv.onRuntimeInitialized = hook }
            }, 50)
          }
        })

        if (!cancelled) setCvReady(true)
      } catch (err) {
        console.error('OpenCV load failed:', err)
      }
    }

    loadCv()
    return () => { cancelled = true }
  }, [])

  function preprocess(imageEl) {
    const cv = window.cv

    let w = imageEl.naturalWidth
    let h = imageEl.naturalHeight

    if (Math.max(w, h) > MAX_DIMENSION) {
      const scale = MAX_DIMENSION / Math.max(w, h)
      w = Math.round(w * scale)
      h = Math.round(h * scale)
    }

    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    canvas.getContext('2d').drawImage(imageEl, 0, 0, w, h)

    let src = cv.imread(canvas)
    let gray = new cv.Mat()
    let enhanced = new cv.Mat()

    try {
      // Grayscale — PaddleOCR works better on gray+contrast than on binarized images
      cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY)

      // CLAHE: adaptive contrast boost, preserves gradients the model needs
      const clahe = new cv.CLAHE(2.0, new cv.Size(8, 8))
      clahe.apply(gray, enhanced)
      clahe.delete()

      const deskewed = deskewMat(cv, enhanced)

      const out = document.createElement('canvas')
      cv.imshow(out, deskewed)
      deskewed.delete()

      return out
    } finally {
      src.delete()
      gray.delete()
      enhanced.delete()
    }
  }

  return { cvReady, preprocess }
}

function deskewMat(cv, mat) {
  // Threshold just to find text contours — the returned image is still gray
  let thresh = new cv.Mat()
  let contours = new cv.MatVector()
  let hierarchy = new cv.Mat()

  try {
    cv.threshold(mat, thresh, 0, 255, cv.THRESH_BINARY_INV + cv.THRESH_OTSU)
    cv.findContours(thresh, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE)

    const pts = []
    for (let i = 0; i < contours.size(); i++) {
      const c = contours.get(i)
      for (let j = 0; j < c.rows; j++) {
        pts.push(c.intAt(j, 0), c.intAt(j, 1))
      }
      c.delete()
    }

    if (pts.length < 4) return mat.clone()

    const ptsMat = cv.matFromArray(pts.length / 2, 1, cv.CV_32FC2, pts)
    const rect = cv.minAreaRect(ptsMat)
    ptsMat.delete()

    let angle = rect.angle
    if (angle < -45) angle += 90
    if (Math.abs(angle) < 1.0) return mat.clone()

    const center = new cv.Point(mat.cols / 2, mat.rows / 2)
    const rotMat = cv.getRotationMatrix2D(center, angle, 1.0)
    const rotated = new cv.Mat()
    cv.warpAffine(mat, rotated, rotMat, new cv.Size(mat.cols, mat.rows), cv.INTER_LINEAR, cv.BORDER_REPLICATE)
    rotMat.delete()

    return rotated
  } finally {
    thresh.delete()
    contours.delete()
    hierarchy.delete()
  }
}
