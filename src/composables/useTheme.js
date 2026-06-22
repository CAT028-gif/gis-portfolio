import { ref, watch } from 'vue'

const THEME_KEY = 'gis_map_theme'

/**
 * useTheme — 主题切换组合式函数（含 localStorage 持久化）
 *
 * 封装浅色/深色主题切换，通过 document.documentElement.setAttribute('data-theme', ...) 驱动 CSS 变量。
 * 主题选项自动持久化到 localStorage，刷新页面后保持用户选择。
 *
 * @returns {Object} { theme, toggleTheme }
 */
export function useTheme() {
  const saved = localStorage.getItem(THEME_KEY)
  const initial = saved || document.documentElement.getAttribute('data-theme') || 'light'

  const theme = ref(initial)

  // 初始化时同步 DOM
  document.documentElement.setAttribute('data-theme', theme.value)

  // 监听变化 → 同步 DOM + localStorage
  watch(theme, (val) => {
    document.documentElement.setAttribute('data-theme', val)
    localStorage.setItem(THEME_KEY, val)
  })

  function toggleTheme() {
    theme.value = theme.value === 'light' ? 'dark' : 'light'
  }

  return { theme, toggleTheme }
}