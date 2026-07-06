import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { uploadImage } from '@/apis/product/product-list'
import { resizeImage } from '../_utils/resize-image'
import { checkIsImage, checkSize } from '../_utils/validate-image'
import { UPLOAD_STATUS } from '../_constants/upload-status'
import { useTaskQueue } from './use-task-queue'

/**
 * new image list item
 * @typedef {Object} ImageListItem
 * @property {string} uuid - UUID (僅前端使用)
 * @property {File} file - 原始檔（驗證用、顯示名稱大小）
 * @property {File | null} compressedFile - 壓縮後的圖檔 (上傳用，null 表示尚未壓縮)
 * @property {string} previewUrl - 預覽 URL (createObjectURL 產生)
 * @property {string | null} validationError - 驗證結果 (null 表示通過)
 * @property {string | null} id - 實際 ID (上傳成功後 api 會回傳)
 * @property {number} progress - 上傳進度 (0-100)
 * @property {import('../_constants/upload-status').UploadStatus} status - 上傳狀態
 * @property {string | null} uploadError - 上傳錯誤訊息
 */

/**
 * exist image list item
 * @typedef {Object} ExistImageListItem
 * @property {number} id - 圖片 ID
 */

const createImageItem = data => ({
  uuid: data.uuid,
  file: data.file,
  compressedFile: null,
  previewUrl: data.previewUrl,
  validationError: data.validationError || null,
  id: null,
  progress: 0,
  status: UPLOAD_STATUS.PENDING,
  uploadError: null
})

const useImageList = () => {
  const imageList = ref([])

  const addImage = image => {
    imageList.value.push(image)
  }

  const updateImage = (uuid, updates) => {
    const image = imageList.value.find(item => item.uuid === uuid)
    if (image) {
      Object.assign(image, updates)
    }
  }

  const removeImage = uuid => {
    imageList.value = imageList.value.filter(item => item.uuid !== uuid)
  }

  const removeAllImages = () => {
    imageList.value = []
  }

  return {
    imageList,
    addImage,
    updateImage,
    removeImage,
    removeAllImages
  }
}

export const useExistImageList = ({ confirmRemove }) => {
  const imageList = ref([])

  const initExistImageList = imageIds => {
    imageList.value = imageIds.map(id => ({ id }))
  }

  const removeImage = async (image, onSuccess) => {
    const confirmed = await confirmRemove()

    if (!confirmed) return

    imageList.value = imageList.value.filter(item => item.id !== image.id)
    onSuccess?.()
  }

  return {
    imageList,
    initExistImageList,
    removeImage
  }
}

const useImageValidate = maxMB => {
  const { t } = useI18n()

  const imageRule = v => checkIsImage(v) || t('product.rule_image_only')
  const sizeRule = v => checkSize(v, maxMB) || t('product.rule_image_size_limit', { size: maxMB })

  const validate = file => {
    const results = [imageRule(file), sizeRule(file)]
    const error = results.find(result => result !== true)
    return { isValid: !error, error: error || null }
  }

  return { validate }
}

const useImageProcessor = () => {
  const createId = () => crypto.randomUUID()

  const generatePreviewUrl = file => URL.createObjectURL(file)

  const clearPreviewUrl = url => URL.revokeObjectURL(url)

  return {
    createId,
    generatePreviewUrl,
    clearPreviewUrl
  }
}

const useImageUpload = ({ updateImage }) => {
  const { createTask, addTaskToQueue, removeTask, clearAllTasks } = useTaskQueue({
    maxConcurrency: 3
  })

  const createUploadTask = imageItem => {
    const { uuid } = imageItem

    const uploadTaskCreator = async signal => {
      updateImage(uuid, { status: UPLOAD_STATUS.UPLOADING, uploadError: null, progress: 0 })

      try {
        const formData = new FormData()
        const fileToUpload = imageItem.compressedFile || imageItem.file
        formData.append('file', fileToUpload)

        const { data: id } = await uploadImage(formData, {
          signal,
          onUploadProgress: progressEvent => {
            const { loaded, total } = progressEvent
            const percent = total > 0 ? Math.round((loaded * 100) / total) : 0
            updateImage(uuid, { progress: percent })
          }
        })

        updateImage(uuid, { status: UPLOAD_STATUS.SUCCESS, id, progress: 100 })
      } catch (error) {
        console.error(error)

        if (signal.aborted) return

        updateImage(uuid, { status: UPLOAD_STATUS.ERROR, uploadError: error?.message || null })
      }
    }

    return createTask({
      id: uuid,
      taskCreator: uploadTaskCreator,
      useController: true
    })
  }

  const upload = imageItem => {
    addTaskToQueue(createUploadTask(imageItem))
  }

  const reupload = imageItem => {
    // 清除舊任務、狀態後再次加入佇列
    removeTask(imageItem.uuid)
    upload(imageItem)
  }

  const cancelUpload = uuid => {
    removeTask(uuid)
  }

  return {
    upload,
    reupload,
    cancelUpload,
    cancelAllUploads: clearAllTasks
  }
}

// 限制上傳進度最高 90% (後面10% 等待 server 回應一次完成)
// 上傳失敗處理? 需要外拋?

/**
 * useNewImageUpload
 * 職責： 新增圖片的完整流程（驗證、壓縮、上傳、清單狀態），
 * 對外只暴露「加入檔案 / 移除 / 重試 / 是否有阻擋提交的問題」等高階操作，
 * 內部如何驗證、壓縮、跑佇列都不外洩給呼叫端。
 */
export const useNewImageUpload = ({ maxSizeMB }) => {
  const {
    imageList: newImageList,
    addImage,
    updateImage,
    removeImage: removeImageRaw,
    removeAllImages: removeAllImagesRaw
  } = useImageList()
  const { validate } = useImageValidate(maxSizeMB)
  const { createId, generatePreviewUrl, clearPreviewUrl } = useImageProcessor()
  const { upload, reupload, cancelUpload, cancelAllUploads } = useImageUpload({ updateImage })

  const addFiles = async files => {
    if (!files) return

    try {
      for (const file of files) {
        const { isValid, error } = validate(file)

        const imageItem = createImageItem({
          uuid: createId(),
          file,
          previewUrl: generatePreviewUrl(file),
          validationError: error
        })
        addImage(imageItem)

        if (!isValid) {
          updateImage(imageItem.uuid, { status: UPLOAD_STATUS.REJECTED })
          continue
        }

        const compressedFile = await resizeImage({
          file,
          maxFileSize: maxSizeMB * 1024 * 1024,
          maxDimension: 1024
        })
        updateImage(imageItem.uuid, { compressedFile })
        upload(imageItem)
      }
    } catch (error) {
      console.error(error)
    }
  }

  const removeImage = imageItem => {
    cancelUpload(imageItem.uuid)
    clearPreviewUrl(imageItem.previewUrl)
    removeImageRaw(imageItem.uuid)
  }

  const removeAllImages = () => {
    cancelAllUploads()
    newImageList.value.forEach(image => clearPreviewUrl(image.previewUrl))
    removeAllImagesRaw()
  }

  const retryUpload = imageItem => reupload(imageItem)

  // 是否存在會阻擋送出的狀態（上傳中/格式不符/上傳失敗），回傳對應的錯誤訊息 i18n key
  const getBlockingIssue = () => {
    const status = newImageList.value.reduce(
      (acc, image) => {
        if (image.status === UPLOAD_STATUS.UPLOADING) acc.uploading++
        if (image.status === UPLOAD_STATUS.REJECTED) acc.rejected++
        if (image.status === UPLOAD_STATUS.ERROR) acc.error++
        return acc
      },
      { uploading: 0, rejected: 0, error: 0 }
    )

    if (status.rejected > 0) return 'productFormImageManage.msg_upload_invalid_rejected'
    if (status.uploading > 0) return 'productFormImageManage.msg_upload_invalid_uploading'
    if (status.error > 0) return 'productFormImageManage.msg_upload_invalid_error'
    return null
  }

  return {
    newImageList,
    addFiles,
    removeImage,
    removeAllImages,
    retryUpload,
    getBlockingIssue
  }
}
