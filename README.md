# vue-multi-photo-uploader

> 本 repo 節錄自實際專案中的「多圖上傳／管理」模組，用於面試展示程式碼與架構設計。
> 「商品清單」僅為承載此功能的殼子頁面，用來隱藏原專案的業務邏輯與內部 API，**核心重點在照片相關的邏輯處理與架構設計**，商品 CRUD 本身無需關注。
> 由於原專案的 Vuetify / vue-i18n / Pinia / axios 實例與樣式皆屬公司內部程式碼，這裡僅保留與照片功能直接相關的檔案，非可獨立執行的完整專案，請以「閱讀程式碼、理解架構」的角度來看待這個 repo。

## 這個功能在解決什麼問題

商品編輯頁需要讓使用者一次上傳多張圖片，並且：

- 上傳前要驗證格式／大小、並在前端壓縮大圖，減少頻寬與後端負擔
- 多檔上傳要能「限制併發數」、逐張顯示進度、失敗可單獨重試、上傳中可單獨取消
- 已存在的圖片（編輯模式）與剛選取的新圖片要能用同一套 UI 呈現、卻各自有不同的資料來源（前端 blob vs. 後端下載）
- 使用者可以從「新圖片」或「已上傳圖片」中任選一張設為封面
- 圖片需要被檢視（單張預覽 / 相簿瀏覽），且要避免重複下載、避免 memory leak

## 架構總覽

採用 **Vue 3 Composition API + Composable 分層**的方式拆解職責，元件（`.vue`）只負責畫面與事件轉發，商業邏輯全部下沉到 composables，方便單元測試與重複利用。

```
View (元件)
  ProductFormImageManage.vue      ─ 上傳管理彈窗（新增/移除/重試/選封面/送出）
  ProductFormImageCard.vue        ─ 單張圖片卡片（顯示進度、狀態、操作按鈕）
  ProductImageViewer.vue          ─ 圖片檢視器（single / album 模式）
  ProductCoverImage.vue           ─ 列表頁封面圖（點擊開相簿）
        │ 呼叫
        ▼
Composable - 編排層 (orchestration)
  use-image-management.js         ─ 整合新圖/舊圖/封面/驗證，對外暴露單一介面
        │ 組合
        ▼
Composable - 領域邏輯層 (domain)
  use-image-upload-manager.js     ─ 新圖片的完整生命週期：驗證→壓縮→上傳→狀態
  use-product-image-viewer.js     ─ 圖片下載、檢視器的 index / 前後張邏輯
        │ 依賴
        ▼
Composable - 通用機制層 (generic)
  use-task-queue.js               ─ 併發佇列、任務取消（與圖片、商品無關）
        │
        ▼
Utils / Store / API
  resize-image.js                 ─ Canvas 壓縮圖片
  validate-image.js               ─ 格式／大小驗證
  store/image.js (Pinia)          ─ 已下載圖片的記憶體快取（objectURL 管理）
  apis/product/product-list.js    ─ uploadImage / getProductImage
```

依賴方向由上而下單向流動，下層完全不知道上層的存在（例如 `useTaskQueue` 不知道「圖片」的概念，只單純管理任務），因此上傳佇列與下載佇列可以是兩個各自獨立的 queue 實例，卻共用同一套併發控制邏輯。

## 關鍵設計亮點

### 1. 通用任務佇列：併發控制 + 可取消（[use-task-queue.js](src/views/product/_composables/use-task-queue.js)）

上傳與下載都需要「限制同時進行數量」與「可中途取消」，於是抽成一個與圖片無關的通用 queue，透過 `AbortController` 讓每個任務都能被單獨中止：

```js
const createTask = ({ id, taskCreator, useController = true }) => {
  const controller = useController ? createController(id) : null
  return { id, run: () => taskCreator(controller?.signal) }
}

const removeTask = id => {
  controllerMap.get(id)?.abort()   // 取消單一任務（進行中 fetch 直接中斷）
  taskQueue.value = taskQueue.value.filter(task => task.id !== id) // 或從等待佇列移除
}
```

上傳佇列（`maxConcurrency: 3`）與下載佇列各自 `useTaskQueue()` 一份實例，互不干擾；重試（retry）等同於「取消舊任務 + 重新入列」，不需要額外寫一套重試邏輯。

### 2. 新圖片上傳 pipeline：驗證 → 壓縮 → 上傳（[use-image-upload-manager.js](src/views/product/_composables/use-image-upload-manager.js)）

`addFiles` 對每個檔案跑一致的流程，任一步驟失敗都不會影響其他檔案：

```js
for (const file of files) {
  const { isValid, error } = validate(file)         // 1. 格式/大小驗證
  const imageItem = createImageItem({ ... })
  addImage(imageItem)

  if (!isValid) { updateImage(imageItem.uuid, { status: UPLOAD_STATUS.REJECTED }); continue }

  const compressedFile = await resizeImage({ file, maxFileSize, maxDimension: 1024 }) // 2. 壓縮
  updateImage(imageItem.uuid, { compressedFile })
  upload(imageItem)                                  // 3. 丟進上傳佇列
}
```

壓縮邏輯（[resize-image.js](src/views/product/_utils/resize-image.js)）用 Canvas 依照最長邊等比縮放，且只在「超過大小或尺寸限制」時才處理，避免對小圖做無意義的重繪：

```js
const ratio = Math.min(maxDimension / img.width, maxDimension / img.height, 1) // 上限為 1，避免放大
```

每張圖片是一個獨立的 `{ uuid, file, compressedFile, status, progress, ... }` 狀態物件，UI 依 `UPLOAD_STATUS`（`pending / uploading / success / error / rejected`）狀態機驅動顯示（進度條、重試按鈕、錯誤訊息），狀態與顏色、文案的對應集中在 [upload-status.js](src/views/product/_constants/upload-status.js) 常數表，元件不需要寫一堆 `v-if` 判斷。

### 3. 新圖片／已存在圖片：同一介面、不同資料來源

編輯商品時畫面上同時存在「使用者剛選的新檔案」與「後端已存在的圖片」，兩者生命週期完全不同（前者是本機 File/Blob，後者要向後端下載），因此拆成 `useNewImageUpload` 與 `useExistImageList` 兩個獨立 composable，再由 `useImageManagement`（[use-image-management.js](src/views/product/_composables/use-image-management.js)）整合成單一對外介面，UI 元件不需要關心底層差異：

```js
const removeExistImage = image => {
  removeExistImageRaw(image, () => {              // 內部會先跳確認彈窗才真的刪除
    if (image.id !== coverImage.value.id) return
    coverImage.value = { id: null, isNewImage: false }  // 刪到封面圖時自動清空
  })
}
```

送出時再用同一個 `id` 命名空間合併兩份清單（`[...newImageList, ...existImageList]`），組出後端要的 payload。

### 4. 封面圖選取邏輯

封面圖可能來自新圖片或既有圖片，用 `{ id, isNewImage }` 標記來源以便正確找出對應的預覽網址：

```js
const setCoverImage = (imageId, isNewImage = false) => {
  if (imageId === coverImage.value.id) { coverImage.value.id = null; return } // 再點一次 = 取消
  coverImage.value = { id: imageId, isNewImage }
}
```

同時處理邊界情況：移除圖片、清空全部圖片時，若剛好移除的是封面圖，連動重置 `coverImage`，避免殘留一個指向不存在圖片的 id。

### 5. 圖片下載快取與記憶體管理（[use-product-image-viewer.js](src/views/product/_composables/use-product-image-viewer.js) + [store/image.js](src/store/image.js)）

已上傳圖片只有 id，需要另外呼叫 API 下載成 blob 才能顯示，因此用 Pinia store 做一層「以 id 為 key」的快取：

```js
const download = imageId => {
  if (store.imageMap.has(imageId)) return   // 已下載過就不重複打 API
  _addDownloadTask(createDownloadTask(imageId))
}
```

`URL.createObjectURL` 產生的網址若不釋放會造成 memory leak，因此在 store 中統一管理釋放時機（`clearAllImages` / `clearAll` 會逐一 `revokeObjectURL`），並在元件 `onUnmounted` 時清掉本機新增圖片的 previewUrl，讓物件網址的生命週期與資料的生命週期綁在一起，而不是散落在各元件裡各自處理。

檔名解析（`getImageNameFromResponse`）也做了容錯：優先解析 `Content-Disposition` 的 RFC 5987 中文編碼格式，其次退回一般 `filename=`，最後用 MIME type 兜底產生檔名，避免後端回應格式不一致時整個功能掛掉。

### 6. 圖片檢視器：統一 single / album 兩種情境

`ProductImageViewer.vue` 用同一份元件與 `useProductImageViewer` composable 支援「單張預覽」與「相簿瀏覽（含左右鍵切換、縮圖列）」兩種模式，關鍵是把各種來源不一致的圖片資料（`url` / `previewUrl` / `src`、`name` / `fileName` / `fullName`）統一正規化：

```js
const normalizedImages = computed(() =>
  list.map(item => {
    if (typeof item === 'string') return { url: item, name: '' }
    const url = item.url ?? item.previewUrl ?? item.src ?? ''
    const name = item.name ?? item.fileName ?? item.fullName ?? ''
    return { ...item, url, name }
  }).filter(Boolean)
)
```

這樣無論呼叫端傳的是「上傳中的本機圖片」還是「下載完成的後端圖片」，檢視器都不需要額外的轉接邏輯，並支援鍵盤左右鍵、Esc 關閉。

## 資料流程圖

**上傳流程**

```
使用者選檔
  → validate（格式/大小）─ 不合格 → 標記 REJECTED，其餘檔案不受影響
  → resizeImage（Canvas 壓縮，超過限制才處理）
  → 加入上傳 TaskQueue（maxConcurrency: 3，每個任務綁一個 AbortController）
  → axios 上傳 + onUploadProgress 回報進度 → 更新該筆 item 的 progress/status
  → 成功：status=SUCCESS，取得後端 id（可設為封面）
  → 失敗：status=ERROR，UI 提供單張「重試」（= 移除舊任務並重新排入佇列）
```

**檢視／下載流程**

```
既有圖片只有 id
  → useImageDownload.download(id)
  → 若 store 已有快取 → 直接使用，不重複打 API
  → 否則丟進下載 TaskQueue → 下載 blob → createObjectURL → 存入 Pinia store
  → 元件透過 store.imageMap 取得 url 顯示；卸載或清空時統一 revokeObjectURL
```

## 目錄結構（僅列出照片相關檔案）

```
src/
├── store/
│   └── image.js                          # 圖片下載快取（Pinia）
├── apis/product/
│   └── product-list.js                   # uploadImage / getProductImage
└── views/product/
    ├── _components/
    │   ├── ProductFormImageManage.vue     # 上傳管理彈窗
    │   ├── ProductFormImageCard.vue       # 單張圖片卡片
    │   ├── ProductImageViewer.vue         # 檢視器（single/album）
    │   └── ProductCoverImage.vue          # 列表頁封面圖
    ├── _composables/
    │   ├── use-image-management.js        # 編排層：整合新圖/舊圖/封面
    │   ├── use-image-upload-manager.js     # 新圖片：驗證/壓縮/上傳
    │   ├── use-product-image-viewer.js     # 下載 + 檢視器邏輯
    │   └── use-task-queue.js               # 通用併發佇列
    ├── _constants/
    │   └── upload-status.js                # 上傳狀態機常數
    └── _utils/
        ├── resize-image.js                 # Canvas 壓縮
        └── validate-image.js               # 格式/大小驗證
```

## 技術選型

- **Vue 3 Composition API**：以 composable 取代 mixin，職責單一、方便組合與測試，UI 元件只做渲染與事件轉發。
- **Canvas API 前端壓縮**：上傳前在瀏覽器端把超尺寸圖片重繪縮小，減少上傳流量與後端處理負擔，而非上傳原圖再由後端處理。
- **AbortController + 自製任務佇列**：不引入額外套件，用原生 API 做併發限制與可取消上傳/下載，上傳與下載共用同一套機制。
- **Pinia**：作為圖片 blob 的記憶體快取層，避免同一張圖被重複下載，並集中管理 `ObjectURL` 的釋放時機。

## 可以再改善的地方（如果有更多時間）

- `getBlockingIssue` 目前是逐一 reduce 統計，若圖片數量很大可以改成即時累計而非每次重新掃描。
- 上傳失敗的錯誤訊息目前只存 `error?.message`，可以再依 HTTP status 做更細緻的分類提示。
- 目前 store 是全域單一 Map，若同頁面需要管理多個商品的圖片，可以考慮以 productId 做隔離，避免快取無限增長。
