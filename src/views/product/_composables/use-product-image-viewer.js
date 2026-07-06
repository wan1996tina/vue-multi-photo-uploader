import { computed, ref, watch } from 'vue'
import { getProductImage } from '@/apis/product/product-list'
import { useImageStore } from '../../../store/image'
import { useTaskQueue } from './use-task-queue'

export const useProductImageViewer = ({ images, startIndex }) => {
  const currentIndex = ref(0)

  const normalizedImages = computed(() => {
    const list = images?.value ?? []
    return list
      .map(item => {
        if (!item) return null
        if (typeof item === 'string') return { url: item, name: '' }
        const url = item.url ?? item.previewUrl ?? item.src ?? ''
        const name = item.name ?? item.fileName ?? item.fullName ?? ''
        return { ...item, url, name }
      })
      .filter(Boolean)
  })

  const clampIndex = nextIndex => {
    const max = normalizedImages.value.length - 1
    if (max < 0) return 0
    return Math.min(Math.max(nextIndex, 0), max)
  }

  const setIndex = nextIndex => {
    currentIndex.value = clampIndex(nextIndex)
  }

  const next = () => setIndex(currentIndex.value + 1)
  const prev = () => setIndex(currentIndex.value - 1)

  const currentImage = computed(() => normalizedImages.value[currentIndex.value] ?? null)
  const canNext = computed(() => currentIndex.value < normalizedImages.value.length - 1)
  const canPrev = computed(() => currentIndex.value > 0)

  watch(
    startIndex,
    val => {
      if (typeof val !== 'number') return
      setIndex(val)
    },
    { immediate: true }
  )

  watch(
    () => normalizedImages.value.length,
    () => {
      setIndex(currentIndex.value)
    }
  )

  return {
    normalizedImages,
    currentIndex,
    currentImage,
    canNext,
    canPrev,
    setIndex,
    next,
    prev
  }
}

// 所有 useImageDownload 實例共用同一個下載佇列
const {
  createTask: _createDownloadQueueTask,
  addTaskToQueue: _addDownloadTask,
  removeTask: _removeDownloadTask
} = useTaskQueue({ maxConcurrency: 3 })

const getImageNameFromResponse = (response, imageId) => {
  const disposition = response.headers['content-disposition']
  let filename = ''

  if (disposition) {
    // 優先處理 RFC 5987（中文編碼）: filename*=UTF-8''%E4%B8%AD%E6%96%87.jpg
    const filenameStarMatch = disposition.match(/filename\*=UTF-8''([^;]+)/i)

    // 一般英文檔名: filename="image.jpg"
    const filenameMatch = disposition.match(/filename="?([^";\n]+)"?/i)

    if (filenameStarMatch) {
      filename = decodeURIComponent(filenameStarMatch[1])
    } else if (filenameMatch) {
      filename = decodeURIComponent(filenameMatch[1].trim())
    }
  }

  // fallback：從 URL 擷取
  if (!filename) {
    const ext = response.data.type.split('/')[1] // e.g. "image/jpeg" -> "jpeg"
    filename = `image-${imageId}.${ext}`
  }

  return filename
}

/**
 * useImageDownload
 * 職責： 下載已上傳的圖片並存入 image store，供瀏覽/預覽情境使用
 */
export const useImageDownload = () => {
  const store = useImageStore()

  const createDownloadTask = imageId => {
    const downloadTaskCreator = async signal => {
      try {
        const response = await getProductImage({ product_image_id: imageId }, { signal })
        const { data: blob } = response

        const name = getImageNameFromResponse(response, imageId)
        const url = URL.createObjectURL(blob)
        store.storeImage(imageId, { url, blob, name })
      } catch (error) {
        if (signal.aborted) return
      }
    }

    return _createDownloadQueueTask({
      id: imageId,
      taskCreator: downloadTaskCreator,
      useController: true
    })
  }

  const download = imageId => {
    if (store.imageMap.has(imageId)) return
    _addDownloadTask(createDownloadTask(imageId))
  }

  const removeDownloadTask = imageId => {
    _removeDownloadTask(imageId)
  }

  return {
    createDownloadTask,
    removeDownloadTask,
    download
  }
}
