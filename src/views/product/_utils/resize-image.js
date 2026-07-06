/**
 * 輔助函式：將 File 轉換為 Image 物件
 */
const loadImage = file => {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)

    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }

    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('圖片載入失敗'))
    }

    img.src = url
  })
}

/**
 * 輔助函式：使用 Canvas 繪製新 size 的圖片
 */
const redrawImage = (img, newWidth, newHeight) => {
  const canvas = document.createElement('canvas')
  canvas.width = newWidth
  canvas.height = newHeight

  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, newWidth, newHeight)

  return canvas
}

/**
 * 輔助函式：將 Canvas 轉換為 Blob
 */
const canvasToBlob = (canvas, type, quality) => {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      blob => {
        blob ? resolve(blob) : reject(new Error('canvas 轉檔失敗'))
      },
      type,
      quality
    )
  })
}

/**
 * 主函式：Resize 流程
 */
export const resizeImage = async ({
  // 原始圖片檔
  file,
  // 圖片最大檔案大小 (bytes)，預設 2MB
  maxFileSize = 2 * 1024 * 1024,
  // 圖片單邊最大尺寸 (pixels)，預設 1024px
  maxDimension = 1024,
  // 圖片品質，預設 0.9
  quality = 0.9
}) => {
  // 1. 載入圖片
  const img = await loadImage(file)

  // 2. 判斷是否需要縮圖
  const isSmallEnough = file.size < maxFileSize
  const isDimensionsValid = img.width <= maxDimension && img.height <= maxDimension
  if (isSmallEnough && isDimensionsValid) return file

  // 3. 計算新比例：取寬高限縮後縮放倍率之最小值，並以 1 (原倍率) 為上限避免放大。
  const ratio = Math.min(maxDimension / img.width, maxDimension / img.height, 1)
  const newWidth = Math.round(img.width * ratio)
  const newHeight = Math.round(img.height * ratio)

  // 4. 使用 Canvas 重新繪製
  const canvas = redrawImage(img, newWidth, newHeight)

  // 5. 輸出新檔案
  const blob = await canvasToBlob(canvas, file.type, quality)
  return new File([blob], file.name, {
    type: file.type,
    lastModified: Date.now()
  })
}
