import axios from '@/utils/request'

// 商品清單 + 篩選選項 (分類、狀態)
export const getProductsListAndFilterOptions = params =>
  axios.get('/products', { params })

// 新增商品下拉選項 (分類)
export const getCreateProductOptions = () => axios.get('/products/options/create')

// 編輯商品下拉選項 (分類)
export const getUpdateProductOptions = () => axios.get('/products/options/update')

// 單筆商品詳細資料
export const getSingleProduct = params => axios.get(`/products/${params.product_id}`)

// 新增商品
export const createProduct = body => axios.post('/products', body)

// 編輯商品
export const updateProduct = (params, body) => axios.put(`/products/${params.product_id}`, body)

// 刪除商品
export const deleteProduct = productId => axios.delete(`/products/${productId}`)

// 上傳商品圖片
export const uploadImage = (formData, config) =>
  axios.post('/products/images', formData, config)

// 下載商品圖片 (回傳 blob)
export const getProductImage = (params, config) =>
  axios.get(`/products/images/${params.product_image_id}`, { ...config, responseType: 'blob' })
