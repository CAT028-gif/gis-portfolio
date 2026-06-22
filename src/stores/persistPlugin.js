/**
 * Pinia 持久化插件 — localStorage
 *
 * 用法：在 store 上定义 persist 配置即可自动持久化
 *
 *   persist: {
 *     key: 'map',              // localStorage key 前缀
 *     pick: ['activeTile'],     // 要持久化的字段（白名单）
 *     omit: ['mapInstance'],    // 排除的字段（黑名单）
 *   }
 */

const STORAGE_PREFIX = 'gis_map_'

export function persistPlugin({ store }) {
  const config = store.persist
  if (!config) return

  const storageKey = STORAGE_PREFIX + (config.key || store.$id)

  // 1. 恢复：从 localStorage 读取并合并到 store
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw) {
      const saved = JSON.parse(raw)
      Object.keys(saved).forEach((key) => {
        if (key in store.$state) {
          store.$state[key] = saved[key]
        }
      })
    }
  } catch (e) {
    console.warn('[persist] 恢复失败:', storageKey, e.message)
  }

  // 2. 保存：监听 store 变化 → 写入 localStorage
  store.$subscribe(
    (_mutation, state) => {
      let data

      if (config.pick) {
        // 白名单模式
        data = {}
        config.pick.forEach((key) => {
          if (key in state) data[key] = state[key]
        })
      } else if (config.omit) {
        // 黑名单模式
        data = { ...state }
        config.omit.forEach((key) => delete data[key])
      } else {
        // 全量
        data = { ...state }
      }

      // 自定义序列化
      if (config.serializer) {
        data = config.serializer(state)
      }

      try {
        localStorage.setItem(storageKey, JSON.stringify(data))
      } catch (e) {
        console.warn('[persist] 保存失败:', storageKey, e.message)
      }
    },
    { detached: true },
  )
}