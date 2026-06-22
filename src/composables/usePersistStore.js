/**
 * usePersistStore — Pinia 状态持久化（localStorage）
 *
 * 提供 store 状态的序列化/反序列化工具，支持：
 *   - 自动保存：store.$subscribe 监听变化 → 写入 localStorage
 *   - 手动恢复：从 localStorage 读取并还原状态
 *   - 自定义序列化器：处理不可 JSON 化的对象（如 Layer 实例）
 */

const STORAGE_PREFIX = 'gis_map_'

// ============================================================
// -- 核心工具 --
// ============================================================

/** 构建 localStorage key */
function storageKey(name) {
  return STORAGE_PREFIX + name
}

/** 保存到 localStorage */
export function saveState(key, data) {
  try {
    const json = JSON.stringify(data)
    localStorage.setItem(storageKey(key), json)
  } catch (e) {
    console.warn('[persist] 保存失败:', key, e.message)
  }
}

/** 从 localStorage 读取 */
export function loadState(key) {
  try {
    const raw = localStorage.getItem(storageKey(key))
    return raw ? JSON.parse(raw) : null
  } catch (e) {
    console.warn('[persist] 读取失败:', key, e.message)
    return null
  }
}

/** 清除指定 key 的持久化数据 */
export function clearState(key) {
  localStorage.removeItem(storageKey(key))
}

/** 清除所有持久化数据 */
export function clearAllStates() {
  const keys = Object.keys(localStorage).filter((k) =>
    k.startsWith(STORAGE_PREFIX),
  )
  keys.forEach((k) => localStorage.removeItem(k))
}

// ============================================================
// -- Store 自动持久化 --
// ============================================================

/**
 * 订阅 store 变化并自动写入 localStorage
 *
 * @param {import('pinia').Store} store  — Pinia store 实例
 * @param {Object} options
 * @param {string} options.key            — localStorage 存储 key
 * @param {Function} [options.serializer] — 自定义序列化函数，(state) => serializable
 * @param {Function} [options.restorer]   — 自定义恢复函数，(saved, store) => void
 */
export function persistStore(store, options = {}) {
  const { key, serializer, restorer } = options

  // 自动保存：监听 store 变化
  store.$subscribe(
    (_mutation, state) => {
      const data = serializer ? serializer(state) : { ...state }
      saveState(key, data)
    },
    { detached: true },
  )

  // 还原：从 localStorage 读取并恢复
  const saved = loadState(key)
  if (saved) {
    if (restorer) {
      restorer(saved, store)
    } else {
      // 默认：浅合并
      Object.keys(saved).forEach((k) => {
        if (k in store) store[k] = saved[k]
      })
    }
  }
}