<script setup>
import { ref, computed, inject, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { getUpdateProductOptions, getSingleProduct, updateProduct } from '@/apis/product/product-list'

import ImageManage from '@/views/product/_components/ProductFormImageManage.vue'

const props = defineProps({
  isShowDialog: { type: Boolean, default: false },
  product: { type: Object, required: true }
})
const emit = defineEmits(['close', 'update-list'])

const loading = inject('loading')
const $msg = inject('msg')
const { t } = useI18n()

const formRef = ref(null)
const imageManageRef = ref(null)

const defaultForm = {
  productName: null,
  productCode: null,
  categoryId: null,
  brand: null,
  model: null,
  manufactureDate: null,
  warrantyYears: null,
  price: null,
  stock: null,
  listedDate: null,
  description: null,

  imageIds: [],
  coverImageId: null
}
const form = ref({ ...defaultForm })
const isLoadingData = ref(false)
const categoryOptions = ref([])
const isShowImageManagementDialog = ref(false)
const rules = computed(() => ({
  productName: [v => !!v || t('editProduct.rule_product_name')],
  productCode: [v => !!v || t('editProduct.rule_product_code')],
  categoryId: [v => !!v || t('editProduct.rule_category_id')],
  warrantyYears: [
    v => (v !== null && v !== '') || t('editProduct.rule_warranty_years'),
    v => Number(v) > 0 || t('editProduct.rule_warranty_years_positive')
  ]
}))

const getSelectOptions = async () => {
  try {
    const { data } = await getUpdateProductOptions()

    categoryOptions.value = data.category_list.map(item => ({
      id: item.id,
      name: item.category
    }))
  } catch (err) {
    console.error(err)
  }
}

const getSingleProductDetail = async () => {
  try {
    const params = {
      product_id: props.product.id
    }
    const { data } = await getSingleProduct(params)

    form.value = {
      productName: data.product_name,
      productCode: data.product_code,
      categoryId: data.category_id,
      brand: data.brand,
      model: data.model,
      manufactureDate: data.manufacture_date,
      warrantyYears: data.warranty_years,
      price: data.price,
      stock: data.stock,
      listedDate: data.listed_date,
      description: data.description,
      imageIds: Object.keys(data.images),
      coverImageId: Object.entries(data.images).find(([_, isCover]) => isCover)?.[0] || null
    }
  } catch (err) {
    console.error(err)
  }
}

const submit = async () => {
  const { valid } = await formRef.value.validate()
  if (!valid) {
    $msg.error(t('form.msg_invalid'))
    return
  }

  loading.show()

  try {
    const body = {
      product_name: form.value.productName,
      product_code: form.value.productCode,
      category_id: form.value.categoryId,
      brand: form.value.brand,
      model: form.value.model,
      manufacture_date: form.value.manufactureDate,
      warranty_years: Number(form.value.warrantyYears) || null,
      price: Number(form.value.price) || null,
      stock: Number(form.value.stock) || null,
      listed_date: form.value.listedDate,
      description: form.value.description,
      picture_ids: imageManageRef.value.getSubmitData()
    }

    const params = {
      product_id: props.product.id
    }
    await updateProduct(params, body)

    $msg.success(t('form.msg_edit_success'))
    emit('update-list')
    closeDialog()
  } catch (err) {
    console.error(err)
  } finally {
    loading.hide()
  }
}

const resetProductForm = () => {
  Object.assign(form.value, defaultForm)
}

const closeDialog = () => {
  emit('close')
  resetProductForm()
}

watch(
  () => props.isShowDialog,
  async val => {
    if (val) {
      isLoadingData.value = true
      await Promise.all([getSelectOptions(), getSingleProductDetail()])
      isLoadingData.value = false
    }
  }
)
</script>

<template lang="pug">
v-dialog(
  :model-value='isShowDialog'
  width='880'
  scrollable
  )
  v-card.rounded-lg
    v-card-title
      .font-20 {{ t('editProduct.title') }}

    v-card-text.px-4
      v-form(ref='formRef' validate-on='blur')
        v-row.align-end.mb-2
          v-col(cols='12' md='6')
            .font-14.mb-1 {{ t('editProduct.form_product_name') }}
              span.text-error &nbsp;*
            v-text-field(
              v-model='form.productName'
              :rules='rules.productName'
              :label='t("editProduct.label_product_name")'
              )

          v-col(cols='12' md='6')
            .font-14.mb-1 {{ t('editProduct.form_product_code') }}
              span.text-error &nbsp;*
            v-text-field(
              v-model='form.productCode'
              :rules='rules.productCode'
              :label='t("editProduct.label_product_code")'
              )

          v-col(cols='12' md='6')
            .font-14.mb-1 {{ t('editProduct.form_category_id') }}
              span.text-error &nbsp;*
            v-select(
              v-model='form.categoryId'
              :items='categoryOptions'
              :rules='rules.categoryId'
              :label='t("editProduct.label_category_id")'
              :loading='isLoadingData'
              item-title='name'
              item-value='id'
              clearable
              )

          v-col(cols='12' md='6')
            .font-14.mb-1 {{ t('editProduct.form_brand') }}
            v-text-field(v-model='form.brand' :label='t("editProduct.label_brand")')

          v-col(cols='12' md='6')
            .font-14.mb-1 {{ t('editProduct.form_model') }}
            v-text-field(v-model='form.model' :label='t("editProduct.label_model")')

          v-col(cols='12' md='6')
            .font-14.mb-1 {{ t('editProduct.form_manufacture_date') }}
            base-datepicker(
              v-model='form.manufactureDate'
              :max-date='new Date()'
              :enable-time-picker='false'
              :placeholder='t("editProduct.label_manufacture_date")'
              format='yyyy-MM-dd'
              model-type='yyyy-MM-dd 00:00:00'
              auto-apply
              )

          v-col(cols='12' md='6')
            .font-14.mb-1 {{ t('editProduct.form_warranty_years') }}
              span.text-error &nbsp;*
            v-text-field(
              v-model='form.warrantyYears'
              :rules='rules.warrantyYears'
              :label='t("editProduct.label_warranty_years")'
              type='number'
              )

          v-col(cols='12' md='6')
            .font-14.mb-1 {{ t('editProduct.form_price') }}
            v-text-field(
              v-model='form.price'
              :label='t("editProduct.label_price")'
              type='number'
              )

          v-col(cols='12' md='6')
            .font-14.mb-1 {{ t('editProduct.form_stock') }}
            v-text-field(v-model='form.stock' :label='t("editProduct.label_stock")' type='number')

          v-col(cols='12' md='6')
            .font-14.mb-1 {{ t('editProduct.form_listed_date') }}
            base-datepicker(
              v-model='form.listedDate'
              :max-date='new Date()'
              :enable-time-picker='false'
              :placeholder='t("editProduct.label_listed_date")'
              format='yyyy-MM-dd'
              model-type='yyyy-MM-dd 00:00:00'
              auto-apply
              )

          v-col(cols='12')
            .font-14.mb-1 {{ t('editProduct.form_description') }}
            v-textarea(
              v-model='form.description'
              :label='t("editProduct.label_description")'
              rows='2'
              )

          v-col(cols='12')
            .font-14.mb-1 {{ t('editProduct.form_product_photo') }}

            .d-flex.align-center.ga-4
              v-btn(
                @click='isShowImageManagementDialog = true'
                variant='tonal'
                color='primary'
                )
                v-icon.mr-2 mdi-image
                span {{ t('productFormImageField.button_manage_images') }}

              .font-weight-medium.text-primary {{ t('productFormImageField.image_count', { ...imageManageRef?.summary }) }}

            // 管理照片
            ImageManage(
              ref='imageManageRef'
              v-model:is-show-dialog='isShowImageManagementDialog'
              :exist-image-ids='form.imageIds'
              :origin-cover-image-id='form.coverImageId'
              :is-edit-product='true'
              )

            v-sheet.mt-4.py-4(
              v-if='imageManageRef?.coverImageUrl'
              variant='outlined'
              rounded
              )
              v-img(
                :src='imageManageRef?.coverImageUrl'
                :aspect-ratio='16 / 9'
                max-height='400'
                )

    v-card-actions
      v-spacer

      v-btn(
        @click='closeDialog'
        variant='outlined'
        color='grey'
        ) {{ t('button.cancel') }}

      v-btn(
        @click='submit'
        variant='flat'
        color='success'
        ) {{ t('editProduct.btn_save') }}
</template>
