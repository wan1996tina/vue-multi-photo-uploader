import { ref, onUnmounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useNewImageUpload, useExistImageList } from './use-image-upload-manager'
import { useImageDownload } from './use-product-image-viewer'
import { useConfirm } from '@/components/confirm-dialog/useConfirm.hook'

const MAX_IMAGE_SIZE_MB = 2

export const useImageManagement = ({ existImageIds, originCoverImageId }) => {
  const { showConfirm } = useConfirm()
  const { t } = useI18n()

  const {
    newImageList,
    addFiles,
    removeImage: removeNewImageRaw,
    removeAllImages: removeAllNewImagesRaw,
    retryUpload,
    getBlockingIssue
  } = useNewImageUpload({ maxSizeMB: MAX_IMAGE_SIZE_MB })

  const confirmRemoveExistImage = () =>
    showConfirm({
      title: t('productFormImageManage.confirm_title_delete'),
      message: t('productFormImageManage.confirm_message_delete'),
      alertType: 'error',
      confirmColor: 'error',
      confirmText: t('button.delete')
    })
  const {
    imageList: existImageList,
    initExistImageList,
    removeImage: removeExistImageRaw
  } = useExistImageList({ confirmRemove: confirmRemoveExistImage })

  const { download } = useImageDownload()
  const coverImage = ref({ id: null, isNewImage: false })

  const handleAddNewImages = files => addFiles(files)

  const removeNewImage = imageItem => {
    if (imageItem.id && imageItem.id === coverImage.value.id) {
      coverImage.value = { id: null, isNewImage: false }
    }
    removeNewImageRaw(imageItem)
  }

  const removeExistImage = image => {
    removeExistImageRaw(image, () => {
      if (image.id !== coverImage.value.id) return

      coverImage.value = { id: null, isNewImage: false }
    })
  }

  const removeAllNewImages = () => {
    removeAllNewImagesRaw()

    if (coverImage.value.isNewImage) {
      coverImage.value = { id: null, isNewImage: false }
    }
  }

  const setCoverImage = (imageId, isNewImage = false) => {
    if (imageId === coverImage.value.id) {
      coverImage.value.id = null
      return
    }
    coverImage.value = { id: imageId, isNewImage }
  }

  const handleLoadExistImages = () => {
    if (!existImageList.value.length) return

    existImageList.value.forEach(image => download(image.id))
  }

  const validateUploadStatus = () => {
    const blockingIssue = getBlockingIssue()
    if (blockingIssue) {
      return { isValid: false, message: t(blockingIssue) }
    }

    if (!coverImage.value || !coverImage.value.id) {
      return { isValid: false, message: t('productFormImageManage.msg_cover_not_set') }
    }

    return { isValid: true, message: '' }
  }

  watch(existImageIds, newValue => {
    if (!newValue.length) return
    initExistImageList(newValue)
    handleLoadExistImages()
  })

  watch(originCoverImageId, newValue => {
    if (!newValue) return
    setCoverImage(newValue, false)
  })

  onUnmounted(() => {
    removeAllNewImagesRaw()
  })

  return {
    newImageList,
    existImageList,
    coverImage,
    handleAddNewImages,
    removeNewImage,
    removeExistImage,
    reuploadNewImage: retryUpload,
    removeAllNewImages,
    setCoverImage,
    validateUploadStatus
  }
}
