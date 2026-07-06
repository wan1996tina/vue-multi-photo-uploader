import { defineStore } from 'pinia'

export const useImageStore = defineStore('productImage', {
  state: () => ({
    // key: productId, value: objectUrl
    urlMap: new Map(),

    // key: imageId, value: {url, name, blob}
    imageMap: new Map()
  }),
  actions: {
    setImageUrl(id, url) {
      this.urlMap.set(id, url)
    },
    clearAll() {
      if (this.urlMap.size === 0) return

      this.urlMap.forEach(url => URL.revokeObjectURL(url))
      this.urlMap.clear()
    },

    storeImage(id, imageInfo) {
      this.imageMap.set(id, imageInfo)
    },
    clearAllImages() {
      if (this.imageMap.size === 0) return

      this.imageMap.forEach(imageInfo => URL.revokeObjectURL(imageInfo.url))
      this.imageMap.clear()
    }
  }
})
