/** Downscale an uploaded image so it fits comfortably in local storage. Resolves to a JPEG data URL. */
export const compressImage = (file: File, maxEdge = 3840, quality = 0.9): Promise<string> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, maxEdge / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      const ctx = canvas.getContext('2d')
      if (!ctx) return reject(new Error('Canvas unavailable'))
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', quality))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('That file could not be read as an image.'))
    }
    img.src = url
  })

/** A still frame (JPEG blob) from a video file, used as its poster and as the reduced-motion background. */
export const videoPoster = (file: File, maxEdge = 3840): Promise<Blob> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    const done = (fn: () => void) => {
      URL.revokeObjectURL(url)
      video.removeAttribute('src')
      fn()
    }
    const fail = () => done(() => reject(new Error('That video could not be read. Try an H.264 MP4 or a WebM.')))
    video.muted = true
    video.preload = 'auto'
    video.onerror = fail
    video.onloadedmetadata = () => {
      video.currentTime = Math.min(1, (video.duration || 0) / 2)
    }
    video.onseeked = () => {
      const scale = Math.min(1, maxEdge / Math.max(video.videoWidth, video.videoHeight))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale))
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale))
      canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height)
      canvas.toBlob((b) => (b ? done(() => resolve(b)) : fail()), 'image/jpeg', 0.9)
    }
    video.src = url
  })
