<script setup>
import { ref, computed, inject, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { getCreateProductOptions, createProduct } from '@/apis/product/product-list'

import ImageManage from '@/views/product/_components/ProductFormImageManage.vue'

const props = defineProps({
  isShowDialog: { type: Boolean, default: false }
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
const isLoadingOptions = ref(false)
const categoryOptions = ref([])
const isShowImageManagementDialog = ref(false)
const rules = computed(() => ({
  productName: [v => !!v || t('createProduct.rule_product_name')],
  productCode: [v => !!v || t('createProduct.rule_product_code')],
  categoryId: [v => !!v || t('createProduct.rule_category_id')],
  warrantyYears: [
    v => (v !== null && v !== '') || t('createProduct.rule_warranty_years'),
    v => Number(v) > 0 || t('createProduct.rule_warranty_years_positive')
  ]
}))

const getSelectOptions = async () => {
  isLoadingOptions.value = true
  try {
    const { data } = await getCreateProductOptions()

    categoryOptions.value = data.category_list.map(item => ({
      id: item.id,
      name: item.category
    }))
  } catch (err) {
    console.error(err)
  } finally {
    isLoadingOptions.value = false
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
      warranty_years: form.value.warrantyYears !== null && form.value.warrantyYears !== '' ? Number(form.value.warrantyYears) : null,
      price: form.value.price !== null && form.value.price !== '' ? Number(form.value.price) : null,
      stock: form.value.stock !== null && form.value.stock !== '' ? Number(form.value.stock) : null,
      listed_date: form.value.listedDate,
      description: form.value.description,
      picture_ids: imageManageRef.value.getSubmitData()
    }

    await createProduct(body)

    $msg.success(t('form.msg_add_success'))
    emit('update-list')
    closeDialog()
  } catch (err) {
    console.error(err)
  } finally {
    loading.hide()
  }
}

const closeDialog = () => {
  emit('close')
  Object.assign(form.value, defaultForm)
}

watch(
  () => props.isShowDialog,
  async val => {
    if (val) {
      getSelectOptions()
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
      .font-20 {{ t('createProduct.title') }}

    v-card-text.px-4
      v-form(ref='formRef' validate-on='blur')
        v-row.align-end.mb-2
          v-col(cols='12' md='6')
            .font-14.mb-1 {{ t('createProduct.form_product_name') }}
              span.text-error &nbsp;*
            v-text-field(
              v-model='form.productName'
              :rules='rules.productName'
              :label='t("createProduct.label_product_name")'
              )

          v-col(cols='12' md='6')
            .font-14.mb-1 {{ t('createProduct.form_product_code') }}
              span.text-error &nbsp;*
            v-text-field(
              v-model='form.productCode'
              :rules='rules.productCode'
              :label='t("createProduct.label_product_code")'
              )

          v-col(cols='12' md='6')
            .font-14.mb-1 {{ t('createProduct.form_category_id') }}
              span.text-error &nbsp;*
            v-select(
              v-model='form.categoryId'
              :items='categoryOptions'
              :rules='rules.categoryId'
              :label='t("createProduct.label_category_id")'
              :loading='isLoadingOptions'
              item-title='name'
              item-value='id'
              clearable
              )

          v-col(cols='12' md='6')
            .font-14.mb-1 {{ t('createProduct.form_brand') }}
            v-text-field(v-model='form.brand' :label='t("createProduct.label_brand")')

          v-col(cols='12' md='6')
            .font-14.mb-1 {{ t('createProduct.form_model') }}
            v-text-field(v-model='form.model' :label='t("createProduct.label_model")')

          v-col(cols='12' md='6')
            .font-14.mb-1 {{ t('createProduct.form_manufacture_date') }}
            base-datepicker(
              v-model='form.manufactureDate'
              :max-date='new Date()'
              :enable-time-picker='false'
              :placeholder='t("createProduct.label_manufacture_date")'
              format='yyyy-MM-dd'
              model-type='yyyy-MM-dd 00:00:00'
              auto-apply
              )

          v-col(cols='12' md='6')
            .font-14.mb-1 {{ t('createProduct.form_warranty_years') }}
              span.text-error &nbsp;*
            v-text-field(
              v-model='form.warrantyYears'
              :rules='rules.warrantyYears'
              :label='t("createProduct.label_warranty_years")'
              type='number'
              )

          v-col(cols='12' md='6')
            .font-14.mb-1 {{ t('createProduct.form_price') }}
            v-text-field(
              v-model='form.price'
              :label='t("createProduct.label_price")'
              type='number'
              )

          v-col(cols='12' md='6')
            .font-14.mb-1 {{ t('createProduct.form_stock') }}
            v-text-field(
              v-model='form.stock'
              :label='t("createProduct.label_stock")'
              type='number'
              )

          v-col(cols='12' md='6')
            .font-14.mb-1 {{ t('createProduct.form_listed_date') }}
            base-datepicker(
              v-model='form.listedDate'
              :max-date='new Date()'
              :enable-time-picker='false'
              :placeholder='t("createProduct.label_listed_date")'
              format='yyyy-MM-dd'
              model-type='yyyy-MM-dd 00:00:00'
              auto-apply
              )

          v-col(cols='12')
            .font-14.mb-1 {{ t('createProduct.form_description') }}
            v-textarea(
              v-model='form.description'
              :label='t("createProduct.label_description")'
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
                span {{ $t('productFormImageField.button_manage_images') }}

              .font-weight-medium.text-primary {{ $t('productFormImageField.image_count', { ...imageManageRef?.summary }) }}

            // 管理照片
            ImageManage(
              ref='imageManageRef'
              v-model:is-show-dialog='isShowImageManagementDialog'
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
        color='primary'
        ) {{ t('button.add') }}
</template>
