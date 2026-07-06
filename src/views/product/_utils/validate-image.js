// 檢查是否為 File (同時判斷「非空值」)
export const isFile = val => val instanceof File

// 驗證圖片格式
export const checkIsImage = file => isFile(file) && file.type.startsWith('image/')

// 驗證圖片大小
export const checkSize = (file, maxMB = 2) => isFile(file) && file.size <= maxMB * 1024 * 1024
