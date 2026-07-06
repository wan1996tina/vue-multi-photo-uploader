<script setup>
import { ref, computed, onMounted } from 'vue'
import { useImageStore } from '../../../store/image'
import { useImageDownload } from '../_composables/use-product-image-viewer'
import ProductImageViewer from './ProductImageViewer.vue'

const props = defineProps({
  imageIds: { type: Array, required: true, default: () => [] },
  coverImageId: { type: Number, default: null },
  width: { type: [Number, String], default: undefined },
  height: { type: [Number, String], default: undefined },
  maxHeight: { type: [Number, String], default: 250 },
  aspectRatio: { type: [Number, String], default: 16 / 9 },
  cover: { type: Boolean, default: false }
})

const imageStore = useImageStore()
const { download } = useImageDownload()

const isViewerOpen = ref(false)

const coverImageData = computed(() => {
  if (!props.coverImageId) return null
  return imageStore.imageMap.get(props.coverImageId) ?? null
})

const sortedImageIds = computed(() => {
  if (!props.coverImageId) return props.imageIds
  return [props.coverImageId, ...props.imageIds.filter(id => id !== props.coverImageId)]
})

const viewerImages = computed(() =>
  sortedImageIds.value.map(id => {
    const data = imageStore.imageMap.get(id)
    return { url: data?.url ?? null, name: data?.name ?? null }
  })
)

onMounted(() => {
  if (props.coverImageId) download(props.coverImageId)
})

const openViewer = () => {
  props.imageIds.forEach(id => {
    if (id !== props.coverImageId) download(id)
  })
  isViewerOpen.value = true
}
</script>

<template lang="pug">
div(@click='openViewer' style='cursor: pointer')
  v-img(
    :src='coverImageData?.url'
    :width='width'
    :height='height'
    :max-height='maxHeight'
    :aspect-ratio='aspectRatio'
    :cover='cover'
    )
    template(v-slot:placeholder)
      v-skeleton-loader(type='image')

ProductImageViewer(
  v-model='isViewerOpen'
  :images='viewerImages'
  :start-index='0'
  :title='$t("productCoverImage.title")'
  mode='album'
  )
</template>
