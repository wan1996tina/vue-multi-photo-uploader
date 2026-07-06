<script setup>
import { computed, onMounted, onUnmounted, toRef } from 'vue'
import { useProductImageViewer } from '@/views/product/_composables/use-product-image-viewer'

const isShowDialog = defineModel({ type: Boolean, default: false })

const props = defineProps({
  mode: {
    type: String,
    required: true,
    validator: v => ['single', 'album'].includes(v)
  },
  images: { type: Array, default: () => [] },
  startIndex: { type: Number, default: 0 },
  title: { type: String, default: '商品圖片' }
})

const imagesRef = toRef(props, 'images')
const startIndexRef = toRef(props, 'startIndex')

const { normalizedImages, currentIndex, currentImage, canNext, canPrev, setIndex, next, prev } =
  useProductImageViewer({ images: imagesRef, startIndex: startIndexRef })

const dialogWidth = computed(() => (props.mode === 'single' ? '1000px' : '1200px'))
const mainImgHeight = computed(() => (props.mode === 'single' ? '70dvh' : '65dvh'))

const handleKeyDown = e => {
  if (!isShowDialog.value) return

  if (e.key === 'Escape') {
    isShowDialog.value = false
    return
  }
  if (props.mode === 'album') {
    if (e.key === 'ArrowLeft') prev()
    if (e.key === 'ArrowRight') next()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
})
</script>

<template lang="pug">
v-dialog(v-model='isShowDialog' :width='dialogWidth')
  v-card.rounded-lg
    v-card-title.pt-0
      v-toolbar(elevation='0' color='transparent')
        v-toolbar-title.font-20 {{ props.title }}
        v-spacer

        v-btn.mr-0(
          @click='isShowDialog = false'
          variant='flat'
          height='52'
          icon
          )
          v-icon mdi-close

    v-card-text.px-4
      v-sheet.bg-grey-light.rounded-lg.pb-3
        .pa-2.d-flex.align-center(v-if='props.mode === "album"')
          v-btn(
            @click='prev'
            :disabled='!canPrev'
            variant='text'
            )
            v-icon mdi-chevron-left

          .flex-grow-1.text-center.font-14.text-grey-darken-1 {{ normalizedImages.length ? `${currentIndex + 1} / ${normalizedImages.length}` : '' }}

          v-btn(
            @click='next'
            :disabled='!canNext'
            variant='text'
            )
            v-icon mdi-chevron-right

        v-img(
          v-if='currentImage?.url'
          :src='currentImage.url'
          :alt='currentImage.name || "product image"'
          :height='mainImgHeight'
          width='100%'
          contain
          )
        v-sheet.d-flex.align-center.justify-center(
          v-else
          :height='mainImgHeight'
          width='100%'
          )
          v-skeleton-loader(type='image')

      v-sheet.mt-3.bg-transparent(
        v-if='props.mode === "album" && normalizedImages.length'
        )
        v-slide-group(show-arrows)
          v-slide-group-item(
            v-for='(img, idx) in normalizedImages'
            :key='img.id ?? img.url ?? idx'
            )
            v-sheet.mx-1.rounded.border.cursor-pointer(
              :class='{ active: idx === currentIndex }'
              style='overflow: hidden; width: 92px; height: 64px'
              )
              v-img(
                @click='setIndex(idx)'
                :src='img.url'
                width='92'
                height='64'
                cover
                )
</template>

<style scoped>
.active {
  border-width: 2px !important;
  border-color: rgb(var(--v-theme-primary)) !important;
}
</style>
