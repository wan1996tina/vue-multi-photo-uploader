import { ref } from 'vue'

/**
 * useTaskQueue
 * 職責： 管理任務佇列、取消任務、限制併發數量、清空任務
 * 與圖片、商品無關的通用機制，上傳與下載流程各自建立獨立的佇列實例使用
 */
export const useTaskQueue = ({ maxConcurrency = 3 }) => {
  const taskQueue = ref([])
  const controllerMap = new Map()
  let runningTaskIds = []

  const runTasks = () => {
    while (taskQueue.value.length > 0) {
      if (runningTaskIds.length >= maxConcurrency) break

      const task = taskQueue.value.shift()
      const controller = controllerMap.get(task.id)

      // 執行前檢查是否被取消
      if (controller?.signal?.aborted) {
        controllerMap.delete(task.id)
        continue
      }

      runningTaskIds.push(task.id)

      task.run().finally(() => {
        runningTaskIds = runningTaskIds.filter(id => id !== task.id)
        controllerMap.delete(task.id)
        runTasks()
      })
    }
  }

  const createController = id => {
    const controller = new AbortController()
    controllerMap.set(id, controller)
    return controller
  }

  const createTask = ({ id, taskCreator, useController = true }) => {
    const controller = useController ? createController(id) : null

    return {
      id,
      run: () => taskCreator(controller?.signal)
    }
  }

  const addTaskToQueue = task => {
    taskQueue.value.push(task)
    runTasks()
  }

  const removeTask = id => {
    if (controllerMap.has(id)) {
      const controller = controllerMap.get(id)
      controller.abort()
      controllerMap.delete(id)
    }
    // 從運行中的任務中移除
    runningTaskIds = runningTaskIds.filter(runningId => runningId !== id)

    // 從佇列中移除
    taskQueue.value = taskQueue.value.filter(task => task.id !== id)
  }

  const clearAllTasks = () => {
    if (controllerMap.size > 0) {
      controllerMap.forEach(controller => controller.abort())
      controllerMap.clear()
    }

    taskQueue.value = []
    runningTaskIds = []
  }

  return {
    createTask,
    addTaskToQueue,
    removeTask,
    clearAllTasks
  }
}
