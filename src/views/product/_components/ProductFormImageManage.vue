<script setup>
import { ref, nextTick, toRef, computed, inject } from 'vue'
import { useImageManagement } from '../_composables/use-image-management'
import { UPLOAD_STATUS } from '../_constants/upload-status'
import { useImageStore } from '../../../store/image'

import ImageCard from './ProductFormImageCard.vue'
import ImageViewer from './ProductImageViewer.vue'

const isShowDialog = defineModel('isShowDialog', { type: Boolean, default: false })
const props = defineProps({
  existImageIds: { type: Array, default: () => [] },
  originCoverImageId: { type: Number, default: null },
  isEditProduct: { type: Boolean, default: false }
})

const $msg = inject('msg')
const imageStore = useImageStore()

const isShowImageViewer = ref(false)
const viewerImages = ref([])

const fileInput = ref(null)
const {
  newImageList,
  existImageList,
  coverImage,
  handleAddNewImages,
  removeNewImage,
  removeExistImage,
  reuploadNewImage,
  removeAllNewImages,
  setCoverImage,
  validateUploadStatus
} = useImageManagement({
  existImageIds: toRef(props, 'existImageIds'),
  originCoverImageId: toRef(props, 'originCoverImageId')
})

const openFileSelector = async () => {
  await nextTick()
  fileInput.value.click()
}

const onFileInputChange = event => {
  if (!event.target.files) return

  const files = Array.from(event.target.files)
  handleAddNewImages(files)
}

const generateImagePayload = () => {
  const list = [...newImageList.value, ...existImageList.value]
  return Object.fromEntries(list.map(image => [image.id, image.id === coverImage.value.id]))
}

const submit = () => {
  const { isValid, message } = validateUploadStatus()

  if (!isValid) {
    $msg.error(message)
    return
  }

  isShowDialog.value = false
}

const openImageViewer = payload => {
  if (!payload?.url) return
  viewerImages.value = [{ url: payload.url, name: payload.name ?? '' }]
  isShowImageViewer.value = true
}

defineExpose({
  summary: computed(() => ({
    total: newImageList.value.length + existImageList.value.length,
    uploading:
      newImageList.value.filter(image => image.status === UPLOAD_STATUS.UPLOADING).length || 0
  })),
  getSubmitData: generateImagePayload,
  coverImageUrl: computed(() => {
    const { id, isNewImage } = coverImage.value
    let url = null

    if (!id) return url

    if (isNewImage) {
      const cover = newImageList.value.find(image => image.id === id)
      url = cover.previewUrl
    } else {
      const cover = imageStore.imageMap.get(id)
      url = cover?.url || null
    }
    return url
  })
})
</script>

<template lang="pug">
v-dialog(
  v-model='isShowDialog'
  width='1200px'
  scrollable
  )
  v-card.rounded-lg(min-height='50dvh')
    v-card-title {{ $t('productFormImageManage.title') }}

    v-card-text.px-4
      .d-flex.align-center.justify-space-between.ga-4.mb-2
        div
          .d-flex.align-center.ga-1
            .font-18.font-weight-medium.text-primary {{ $t('productFormImageManage.title_pending') }}
            v-badge(
              :content='newImageList.length'
              color='primary'
              inline
              )

          small.text-primary {{ $t('productFormImageManage.hint_image_size', { size: MAX_IMAGE_SIZE_MB }) }}

        v-spacer
        v-btn(
          @click='openFileSelector'
          color='primary'
          variant='tonal'
          )
          v-icon.mr-2 mdi-plus
          span {{ $t('productFormImageManage.button_add_img') }}

        v-file-input.d-none(
          ref='fileInput'
          @change='onFileInputChange'
          accept='image/*'
          multiple
          )

        v-btn(
          @click='removeAllNewImages'
          variant='outlined'
          color='primary'
          )
          v-icon.mr-2 mdi-delete-sweep-outline
          span {{ $t('productFormImageManage.button_clear') }}

      v-sheet.overflow-y-auto(v-if='newImageList.length' height='35dvh')
        v-container
          v-row
            v-col(
              v-for='newImage of newImageList'
              :key='newImage.uuid'
              cols='12'
              sm='3'
              )
              ImageCard(
                @preview='openImageViewer'
                @remove='removeNewImage(newImage)'
                @retry='reuploadNewImage(newImage)'
                @toggle-star='setCoverImage(newImage.id, true)'
                :imageItem='newImage'
                :is-new-image='true'
                :cover-image-id='coverImage.id'
                )

      v-sheet.rounded-lg.py-5.bg-grey-light.text-center(v-else) {{ $t('productFormImageManage.hint_no_new_images') }}

      // 已上傳
      template(v-if='isEditProduct')
        .d-flex.align-center.ga-1.mt-4
          .font-18.font-weight-medium.text-primary {{ $t('productFormImageManage.title_uploaded') }}
          v-badge(
            :content='existImageList.length'
            color='primary'
            inline
            )

        v-sheet.overflow-y-auto(v-if='existImageList.length' height='35dvh')
          v-container
            v-row
              v-col(
                v-for='existImage of existImageList'
                :key='existImage.id'
                cols='12'
                sm='3'
                )
                ImageCard(
                  @preview='openImageViewer'
                  @remove='removeExistImage(existImage)'
                  @toggle-star='setCoverImage(existImage.id, false)'
                  :imageItem='existImage'
                  :is-new-image='false'
                  :cover-image-id='coverImage.id'
                  )

        v-sheet.rounded-lg.py-5.bg-grey-light.text-center(v-else) {{ $t('productFormImageManage.hint_no_new_images') }}

    v-card-actions
      v-spacer
      v-btn(
        @click='isShowDialog = false'
        color='grey'
        variant='outlined'
        ) {{ $t('button.cancel') }}

      v-btn(
        @click='submit'
        color='primary'
        variant='flat'
        ) {{ $t('button.confirm') }}

//
ImageViewer(
  v-model='isShowImageViewer'
  :images='viewerImages'
  :start-index='0'
  mode='single'
  )
</template>
