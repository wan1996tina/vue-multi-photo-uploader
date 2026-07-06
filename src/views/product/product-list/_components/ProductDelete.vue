<script setup>
import { inject } from 'vue'
import { deleteProduct } from '@/apis/product/product-list'
import { useI18n } from 'vue-i18n'

const $msg = inject('msg')
const loading = inject('loading')

const props = defineProps({
  isShowDialog: {
    type: Boolean,
    default: false
  },
  product: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['close', 'update-list'])

const { t } = useI18n()

const closeDialog = () => {
  emit('close')
}

const confirmDelete = async () => {
  loading.show()
  try {
    await deleteProduct(props.product.id)
    $msg.success(t('form.msg_delete_success'))
    emit('update-list')
    closeDialog()
  } catch (err) {
    console.error(err)
  } finally {
    loading.hide()
  }
}
</script>

<template lang="pug">
v-dialog(:model-value='isShowDialog' max-width='500')
  v-card.rounded-lg
    v-card-title.font-20 {{ t('productList.confirm_delete_title', { name: props.product.product_name }) }}

    v-card-text.px-4
      v-alert.mt-2(variant='tonal' color='error')
        .font-14 {{ t('productList.confirm_delete_msg') }}

    v-card-actions.justify-end
      v-btn(
        @click='closeDialog'
        variant='outlined'
        color='grey'
        ) {{ t('button.cancel') }}

      v-btn(
        @click='confirmDelete'
        variant='flat'
        color='error'
        ) {{ t('button.delete') }}
</template>
