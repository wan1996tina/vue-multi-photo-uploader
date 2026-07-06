export const PRODUCT_STATUS = Object.freeze({
  ON_SHELF: 1,
  OFF_SHELF: 2,
  OUT_OF_STOCK: 3,
  DISCONTINUED: 4
})

export const PRODUCT_STATUS_TITLE = Object.freeze({
  [PRODUCT_STATUS.ON_SHELF]: 'productList.status_on_shelf',
  [PRODUCT_STATUS.OFF_SHELF]: 'productList.status_off_shelf',
  [PRODUCT_STATUS.OUT_OF_STOCK]: 'productList.status_out_of_stock',
  [PRODUCT_STATUS.DISCONTINUED]: 'productList.status_discontinued'
})

export const PRODUCT_STATUS_COLOR = Object.freeze({
  [PRODUCT_STATUS.ON_SHELF]: 'success',
  [PRODUCT_STATUS.OFF_SHELF]: 'grey',
  [PRODUCT_STATUS.OUT_OF_STOCK]: 'warning',
  [PRODUCT_STATUS.DISCONTINUED]: 'error'
})
