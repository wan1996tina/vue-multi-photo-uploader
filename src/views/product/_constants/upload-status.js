export const UPLOAD_STATUS = Object.freeze({
  // 拒絕上傳 (例: 格式驗證失敗)
  REJECTED: 'rejected',
  // 等待上傳
  PENDING: 'pending',
  // 上傳中
  UPLOADING: 'uploading',
  // 上傳完成
  SUCCESS: 'success',
  // 上傳失敗
  ERROR: 'error'
})

/**
 * @typedef {typeof UPLOAD_STATUS[keyof typeof UPLOAD_STATUS]} UploadStatus
 */

export const UPLOAD_STATUS_COLOR = Object.freeze({
  [UPLOAD_STATUS.PENDING]: 'grey',
  [UPLOAD_STATUS.UPLOADING]: '#F9C000',
  [UPLOAD_STATUS.SUCCESS]: 'success',
  [UPLOAD_STATUS.ERROR]: 'error'
})

export const UPLOAD_STATUS_TEXT = Object.freeze({
  [UPLOAD_STATUS.PENDING]: 'productFormImageManage.status_pending',
  [UPLOAD_STATUS.UPLOADING]: 'productFormImageManage.status_uploading',
  [UPLOAD_STATUS.SUCCESS]: 'productFormImageManage.status_success',
  [UPLOAD_STATUS.ERROR]: 'productFormImageManage.status_error'
})
