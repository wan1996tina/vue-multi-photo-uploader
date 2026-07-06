<script setup>
import { onBeforeMount, computed, inject, ref, reactive } from 'vue'
import { usePermissionStore } from '@/store/permission.js'
import { useI18n } from 'vue-i18n'
import { formatDate } from '@/utils/format'
import { mkConfig, generateCsv, download } from 'export-to-csv'
import { getProductsListAndFilterOptions } from '@/apis/product/product-list'
import { PRODUCT_STATUS, PRODUCT_STATUS_TITLE, PRODUCT_STATUS_COLOR } from '../_constants/product-status'

import ProductCoverImage from '../_components/ProductCoverImage.vue'
import CreateProductDialog from './_components/ProductAdd.vue'
import EditProductDialog from './_components/ProductEdit.vue'
import DeleteProductDialog from './_components/ProductDelete.vue'
import ProductDetailDialog from './_components/ProductDetail.vue'

const $msg = inject('msg')
const loading = inject('loading')
const permissionStore = usePermissionStore()
const { t } = useI18n()

const canCreateProducts = computed(() => permissionStore.permission('create_products'))
const canUpdateProducts = computed(() => permissionStore.permission('update_products'))
const canDeleteProducts = computed(() => permissionStore.permission('delete_products'))

const productsList = ref([])
const originList = ref([])
const form = reactive({
  category: [],
  status: [],
  start_date: null,
  end_date: null
})
const search = ref(null)
const categoryOptions = ref([])
const statusOptions = computed(() => [
  { value: PRODUCT_STATUS.ON_SHELF, title: t(PRODUCT_STATUS_TITLE[PRODUCT_STATUS.ON_SHELF]) },
  { value: PRODUCT_STATUS.OFF_SHELF, title: t(PRODUCT_STATUS_TITLE[PRODUCT_STATUS.OFF_SHELF]) },
  {
    value: PRODUCT_STATUS.OUT_OF_STOCK,
    title: t(PRODUCT_STATUS_TITLE[PRODUCT_STATUS.OUT_OF_STOCK])
  },
  {
    value: PRODUCT_STATUS.DISCONTINUED,
    title: t(PRODUCT_STATUS_TITLE[PRODUCT_STATUS.DISCONTINUED])
  }
])

const headers = computed(() => [
  { key: 'cover', title: t('productList.table_cover'), sortable: false },
  { key: 'product_name', title: t('productList.table_product_name') },
  { key: 'product_code', title: t('productList.table_product_code') },
  { key: 'category', title: t('productList.table_category') },
  { key: 'price', title: t('productList.table_price') },
  { key: 'stock', title: t('productList.table_stock') },
  { key: 'status', title: t('productList.table_status') },
  { key: 'listed_date', title: t('productList.table_listed_date') },
  { key: 'action', title: t('productList.table_action'), sortable: false }
])

const isShowCreateDialog = ref(false)
const isShowDetailDialog = ref(false)
const isShowEditDialog = ref(false)
const isShowDeleteDialog = ref(false)
const selectedProduct = ref(null)

const loadProductsListAndFilterOptions = async () => {
  loading.show()
  try {
    const { data } = await getProductsListAndFilterOptions()
    // 商品列表
    productsList.value = data.products
    originList.value = data.products

    // 分類選項
    categoryOptions.value = data.category_list.map(item => ({
      value: item.category,
      title: item.category
    }))

    // 復原篩選狀態
    filterList()
  } catch (err) {
    console.error(err)
  } finally {
    loading.hide()
  }
}

const productInfo = product => {
  selectedProduct.value = product
  isShowDetailDialog.value = true
}

const createProduct = () => {
  isShowCreateDialog.value = true
}

const editProduct = product => {
  selectedProduct.value = product
  isShowEditDialog.value = true
}

const deleteProduct = product => {
  selectedProduct.value = product
  isShowDeleteDialog.value = true
}

const filterList = () => {
  productsList.value = originList.value.filter(product => {
    // 分類篩選
    if (form.category.length > 0 && !form.category.includes(product.category)) return false

    // 狀態篩選
    if (form.status.length > 0 && !form.status.includes(product.status)) return false

    // 上架日期篩選
    const listedTime = new Date(product.listed_date).getTime()

    if (form.start_date) {
      const startTime = new Date(form.start_date)
      startTime.setHours(0, 0, 0, 0) // 當天 00:00:00
      if (listedTime < startTime.getTime()) return false
    }

    if (form.end_date) {
      const endTime = new Date(form.end_date)
      endTime.setHours(23, 59, 59, 999) // 當天 23:59:59.999
      if (listedTime > endTime.getTime()) return false
    }

    return true
  })
}

const clearFilter = () => {
  Object.assign(form, {
    category: [],
    status: [],
    start_date: null,
    end_date: null
  })
  filterList()
}

const exportToCsv = () => {
  const filename = `${t('productList.csv_filename')}_${formatDate(new Date())}`
  const columns = [
    { key: 'id', displayLabel: 'id' },
    { key: 'product_code', displayLabel: t('productList.csv_product_code') + ' (product_code)' },
    { key: 'product_name', displayLabel: t('productList.csv_product_name') + ' (product_name)' },
    { key: 'category', displayLabel: t('productList.csv_category') + ' (category)' },
    { key: 'brand', displayLabel: t('productList.csv_brand') + ' (brand)' },
    { key: 'model', displayLabel: t('productList.csv_model') + ' (model)' },
    { key: 'price', displayLabel: t('productList.csv_price') + ' (price)' },
    { key: 'stock', displayLabel: t('productList.csv_stock') + ' (stock)' },
    { key: 'status', displayLabel: t('productList.csv_status') + ' (status)' },
    { key: 'listed_date', displayLabel: t('productList.csv_listed_date') + ' (listed_date)' },
    { key: 'description', displayLabel: t('productList.csv_description') + ' (description)' }
  ]
  const csvConfig = mkConfig({
    filename: filename,
    columnHeaders: columns
  })

  const csv = generateCsv(csvConfig)(productsList.value)
  download(csvConfig)(csv)
}

onBeforeMount(() => {
  loadProductsListAndFilterOptions()
})
</script>

<template lang="pug">
.font-24.mb-4 {{ t('productList.title') }}

.d-flex.flex-wrap.mb-3
  v-btn.mr-4(
    v-if='canCreateProducts'
    @click='createProduct'
    variant='flat'
    color='primary'
    )
    v-icon.mr-2 mdi-plus
    span {{ t('productList.btn_add_product') }}

  v-btn(
    @click='exportToCsv'
    variant='tonal'
    color='primary'
    )
    v-icon.mr-2 mdi-download
    span {{ t('productList.btn_export_csv') }}

  v-spacer
  v-col.pa-0(
    cols='12'
    sm='4'
    lg='2'
    )
    base-search(v-model='search')

v-form.my-4
  v-row.align-start
    v-col(
      cols='12'
      md='6'
      xl='3'
      )
      .font-14.mb-1 {{ t('productList.form_category') }}
      v-base-select(
        v-model='form.category'
        :items='categoryOptions'
        :label='t("productList.label_category")'
        multiple
        clearable
        )
        template(#selection='{ item, index }')
          span(v-if='index === 0') {{ item.title }}
          span(v-if='index === 1') (+ {{ form.category.length - 1 }})

    v-col(
      cols='12'
      md='6'
      xl='3'
      )
      .font-14.mb-1 {{ t('productList.form_status') }}
      v-base-select(
        v-model='form.status'
        :items='statusOptions'
        :label='t("productList.label_status")'
        multiple
        clearable
        )
        template(#selection='{ item, index }')
          span(v-if='index === 0') {{ item.title }}
          span(v-if='index === 1') (+ {{ form.status.length - 1 }})

    v-col(
      cols='12'
      md='6'
      xl='4'
      )
      .font-14.mb-1 {{ t('productList.form_date') }}
      .d-flex.align-center.ga-2
        base-datepicker(
          v-model='form.start_date'
          :max-date='new Date()'
          :enable-time-picker='false'
          :placeholder='t("productList.label_date")'
          format='yyyy-MM-dd'
          model-type='format'
          auto-apply
          clearable
          )
        span ~
        base-datepicker(
          v-model='form.end_date'
          :max-date='new Date()'
          :enable-time-picker='false'
          :placeholder='t("productList.label_date")'
          format='yyyy-MM-dd'
          model-type='format'
          auto-apply
          clearable
          )

    v-col.mt-6
      v-btn.mr-4(
        @click='filterList'
        variant='flat'
        color='primary'
        ) {{ t('button.filter') }}

      v-btn(
        @click='clearFilter'
        variant='outlined'
        color='grey'
        ) {{ t('productList.btn_clear') }}

v-data-table(
  :items='productsList'
  :headers='headers'
  :search='search'
  item-value='id'
  )
  template(#item.cover='{ item }')
    ProductCoverImage(
      :image-ids='item.image_ids'
      :cover-image-id='item.cover_image_id'
      width='64'
      height='64'
      cover
      )

  template(#item.price='{ value }')
    span {{ value != null ? `$${value}` : '--' }}

  template(#item.status='{ value }')
    span(:class='`badge-${PRODUCT_STATUS_COLOR[value]}`') {{ t(PRODUCT_STATUS_TITLE[value]) }}

  template(#item.listed_date='{ value }')
    span {{ value || '--' }}

  template(#item.action='{ item }')
    v-btn(
      @click='productInfo(item)'
      variant='text'
      color='primary'
      ) {{ t('productList.btn_info') }}

    v-btn(
      v-if='canUpdateProducts'
      @click='editProduct(item)'
      variant='text'
      color='success'
      ) {{ t('button.edit') }}

    v-btn(
      v-if='canDeleteProducts'
      @click='deleteProduct(item)'
      variant='text'
      color='error'
      ) {{ t('button.delete') }}

//- 新增商品
create-product-dialog(
  @close='isShowCreateDialog = false'
  @update-list='loadProductsListAndFilterOptions'
  :is-show-dialog='isShowCreateDialog'
  )
//- 商品詳細內容
product-detail-dialog(
  @close='isShowDetailDialog = false'
  :is-show-dialog='isShowDetailDialog'
  :product='selectedProduct'
  )
//- 編輯商品
edit-product-dialog(
  @close='isShowEditDialog = false'
  @update-list='loadProductsListAndFilterOptions'
  :is-show-dialog='isShowEditDialog'
  :product='selectedProduct'
  )
//- 刪除商品
delete-product-dialog(
  @close='isShowDeleteDialog = false'
  @update-list='loadProductsListAndFilterOptions'
  :is-show-dialog='isShowDeleteDialog'
  :product='selectedProduct'
  )
</template>
