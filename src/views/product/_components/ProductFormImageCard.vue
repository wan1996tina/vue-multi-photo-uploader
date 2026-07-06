<script setup>
import { computed } from 'vue'
import { UPLOAD_STATUS, UPLOAD_STATUS_COLOR, UPLOAD_STATUS_TEXT } from '../_constants/upload-status'
import { useI18n } from 'vue-i18n'
import { useImageStore } from '../../../store/image'

const props = defineProps({
  imageItem: { type: Object, required: true, default: () => null },
  isNewImage: { type: Boolean, required: true, default: false },
  coverImageId: { type: Number, default: null }
})
const emit = defineEmits(['remove', 'retry', 'preview', 'toggle-star'])

const { t } = useI18n()
const imageStore = useImageStore()

const byteToMB = bytes => bytes / 1024 / 1024

const getFileExtension = fileName => {
  if (!fileName) return { name: '', ext: '' }

  const lastDotIndex = fileName.lastIndexOf('.')

  if (lastDotIndex === -1) return { name: fileName, ext: '' }

  return {
    name: fileName.substring(0, lastDotIndex),
    ext: fileName.substring(lastDotIndex + 1)
  }
}

const info = computed(() => {
  let imageName = null
  let size = null
  let previewUrl = null

  if (props.isNewImage) {
    const file = props.imageItem.compressedFile || props.imageItem.file
    imageName = file.name
    size = file.size
    previewUrl = props.imageItem.previewUrl
  } else {
    const imageInfo = imageStore.imageMap.get(props.imageItem.id)
    imageName = imageInfo?.name || ''
    size = imageInfo?.blob?.size || 0
    previewUrl = imageInfo?.url || null
  }

  const { name, ext } = getFileExtension(imageName)

  return {
    previewUrl,
    fullName: imageName,
    name,
    ext,
    size: byteToMB(size).toFixed(2)
  }
})
const isCoverImage = computed(() => props.imageItem.id && props.imageItem.id === props.coverImageId)
const status = computed(() => ({
  text: t(UPLOAD_STATUS_TEXT[props.imageItem.status] ?? 'common.unknown'),
  color: UPLOAD_STATUS_COLOR[props.imageItem.status] ?? 'transparent'
}))

const emitPreview = () => {
  if (!info.value.previewUrl) return
  emit('preview', { url: info.value.previewUrl, name: info.value.fullName })
}
</script>

<template lang="pug">
.image-card.h-100.rounded-lg.d-flex.flex-column.ga-2.py-3(
  :class='{ "is-invalid": props.imageItem.validationError, "is-exist": !props.isNewImage }'
  )
  v-img(
    v-if='info.previewUrl'
    @click='emitPreview'
    :src='info.previewUrl'
    width='100%'
    height='130px'
    max-height='130px'
    )

  .px-2(v-else)
    v-skeleton-loader(type='image')

  .px-3
    .d-flex.align-center(
      :title='info.fullName'
      style='width: fit-content; max-width: 100%'
      )
      .single-ellipsis.flex-shrink-1 {{ info.name }}
      .flex-shrink-0 .{{ info.ext }}
    small.text-grey-darken-2 {{ info.size }} MB

    .mt-3(v-if='isNewImage && imageItem.status !== UPLOAD_STATUS.REJECTED')
      v-progress-linear(
        :model-value='imageItem.progress'
        :color='status.color'
        height='6'
        rounded
        )

      .d-flex.align-center.mt-1
        span.font-12.text-grey-darken-1 {{ status.text }}

        template(v-if='imageItem.status === UPLOAD_STATUS.UPLOADING')
          span.font-12 ({{ imageItem.progress }}%)

        template(v-if='imageItem.status === UPLOAD_STATUS.SUCCESS')
          v-icon.ml-1(:color='status.color' size='14px') mdi-check-circle

        template(v-if='imageItem.status === UPLOAD_STATUS.ERROR')
          v-icon.ml-1(:color='status.color' size='14px') mdi-alert
          v-spacer
          v-btn(
            @click='emit("retry", imageItem)'
            color='primary'
            variant='text'
            size='x-small'
            min-height='0'
            height='20'
            )
            v-icon.mr-1(size='14px') mdi-refresh
            span.font-12 {{ $t('productFormImageManage.button_retry') }}

  .star-btn.cursor-pointer(
    @click='emit("toggle-star", imageItem.uuid)'
    :title='$t("productFormImageManage.button_star_title")'
    :class='{ "is-star": isCoverImage, disabled: !imageItem.id }'
    )
    v-icon(size='20px' color='white') {{ isCoverImage ? 'mdi-star' : 'mdi-star-outline' }}
    span(v-if='isCoverImage') {{ $t('productFormImageManage.button_star') }}

    v-tooltip(
      v-if='!imageItem.id'
      activator='parent'
      location='end'
      width='200'
      content-class='bg-grey-darken-2'
      ) {{ $t('productFormImageManage.tooltip_can_not_star') }}

  .delete-btn.cursor-pointer(
    @click='emit("remove", imageItem.uuid)'
    :title='$t("button.delete")'
    )
    v-icon(size='18px' color='white') mdi-close-thick

small.text-error {{ imageItem.validationError }}
</template>

<style lang="scss" scoped>
@import '@/styles/_variables.scss';

.image-card {
  border: 2px dashed rgba(141, 159, 237, 0.5);
  background: rgb(248, 250, 255);

  position: relative;

  .star-btn {
    position: absolute;
    left: 16px;
    top: 16px;

    background: rgba(0, 0, 0, 0.35);
    width: 28px;
    height: 28px;
    border-radius: 4px;

    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;

    &:hover {
      background: rgba(0, 0, 0, 0.45);
    }

    &.is-star {
      width: fit-content;
      padding: 0px 8px;
      background: rgba(251, 172, 0, 0.9);
      color: #fff;
      font-size: 14px;
    }

    &.disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  }

  .delete-btn {
    position: absolute;
    right: -8px;
    top: -8px;
    z-index: 10;

    width: 28px;
    height: 28px;
    border-radius: 100%;
    background: rgba(15, 82, 125, 0.7);
    transition: 0.2s;

    display: flex;
    align-items: center;
    justify-content: center;

    &:hover {
      background: rgba(15, 82, 125, 0.9);
    }
  }

  &.is-invalid {
    border-color: rgba(var(--v-theme-error), 0.6);
    background: rgba(var(--v-theme-error), 0.08);
  }

  &.is-exist {
    border-color: rgba(var(--v-theme-warning), 0.6);
    background: rgba(var(--v-theme-warning), 0.08);
  }
}
</style>
