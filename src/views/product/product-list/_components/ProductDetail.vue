<script setup>
import { ref, inject, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { getSingleProduct } from '@/apis/product/product-list'
import { PRODUCT_STATUS_TITLE, PRODUCT_STATUS_COLOR } from '../../_constants/product-status'

import ProductCoverImage from '@/views/product/_components/ProductCoverImage.vue'

const props = defineProps({
  isShowDialog: { type: Boolean, default: false },
  product: { type: Object, required: true }
})
const emit = defineEmits(['close'])

const { t } = useI18n()
const loading = inject('loading')

const defaultForm = {
  productName: null,
  productCode: null,
  category: null,
  brand: null,
  model: null,
  manufactureDate: null,
  warrantyYears: null,
  price: null,
  stock: null,
  listedDate: null,
  description: null,

  status: null,
  imageIds: [],
  coverImageId: null
}

const form = ref({ ...defaultForm })

const getProductDetail = async () => {
  loading.show()
  try {
    const params = {
      product_id: props.product.id
    }
    const { data } = await getSingleProduct(params)
    form.value.productName = data.product_name
    form.value.productCode = data.product_code
    form.value.category = data.category
    form.value.brand = data.brand
    form.value.model = data.model
    form.value.manufactureDate = data.manufacture_date
    form.value.warrantyYears = data.warranty_years
    form.value.price = data.price
    form.value.stock = data.stock
    form.value.listedDate = data.listed_date
    form.value.description = data.description
    form.value.status = data.status

    const images = data.images ?? {}
    form.value.imageIds = Object.keys(images).map(Number)
    form.value.coverImageId =
      Number(Object.entries(images).find(([, isCover]) => isCover)?.[0]) || null
  } catch (err) {
    console.error(err)
  } finally {
    loading.hide()
  }
}

const closeDialog = () => {
  emit('close')
}

watch(
  () => props.isShowDialog,
  show => {
    if (show) getProductDetail()
  }
)
</script>

<template lang="pug">
v-dialog(
  :model-value='isShowDialog'
  width='1000px'
  scrollable
  )
  v-card.rounded-lg
    v-card-title.py-0
      v-toolbar(
        elevation='0'
        color='transparent'
        density='compact'
        )
        v-toolbar-title.font-20 {{ t('productInfo.title') }}
        v-spacer

        v-btn.mr-0(
          @click='closeDialog'
          variant='flat'
          icon=''
          height='52'
          )
          v-icon mdi-close

    v-card-text.px-4
      v-row
        v-col(cols='12' md='8')
          v-row
            v-col(cols='12' xl='6')
              .mb-1 {{ t('productInfo.form_product_name') }}
              v-text-field(v-model='form.productName' readonly)

            v-col(cols='12' xl='6')
              .mb-1 {{ t('productInfo.form_product_code') }}
              v-text-field(v-model='form.productCode' readonly)

            v-col(cols='12' xl='6')
              .mb-1 {{ t('productInfo.form_category') }}
              v-text-field(v-model='form.category' readonly)

            v-col(cols='12' xl='6')
              .mb-1 {{ t('productInfo.form_brand') }}
              v-text-field(v-model='form.brand' readonly)

            v-col(cols='12' xl='6')
              .mb-1 {{ t('productInfo.form_model') }}
              v-text-field(v-model='form.model' readonly)

            v-col(cols='12' xl='6')
              .mb-1 {{ t('productInfo.form_manufacture_date') }}
              v-text-field(v-model='form.manufactureDate' readonly)

            v-col(cols='12' xl='6')
              .mb-1 {{ t('productInfo.form_warranty_years') }}
              v-text-field(v-model='form.warrantyYears' readonly)

            v-col(cols='12' xl='6')
              .mb-1 {{ t('productInfo.form_price') }}
              v-text-field(v-model='form.price' readonly)

            v-col(cols='12' xl='6')
              .mb-1 {{ t('productInfo.form_stock') }}
              v-text-field(v-model='form.stock' readonly)

            v-col(cols='12' xl='6')
              .mb-1 {{ t('productInfo.form_listed_date') }}
              v-text-field(v-model='form.listedDate' readonly)

        v-col(cols='12' md='4')
          v-row
            v-col.d-flex.flex-column.justify-center(cols='12')
              .mb-1 {{ t('productInfo.form_status') }}
              div(style='min-height: 40px')
                span(v-if='form.status' :class='`badge-${PRODUCT_STATUS_COLOR[form.status]}`') {{ t(PRODUCT_STATUS_TITLE[form.status]) }}

            v-col(cols='12')
              .mb-1 {{ t('productInfo.form_description') }}
              v-textarea(
                v-model='form.description'
                rows='2'
                readonly
                )

            v-col(cols='12')
              .mb-1 {{ t('productInfo.form_product_photo') }}
              ProductCoverImage(
                v-if='form.imageIds.length'
                :image-ids='form.imageIds'
                :cover-image-id='form.coverImageId'
                )
              div(v-else)
                v-alert {{ t('productInfo.alert_no_photo') }}
</template>
