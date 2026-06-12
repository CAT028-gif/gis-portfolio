import { ref } from 'vue'

/**
 * useTheme — 主题切换组合式函数
 *
 * 封装浅色/深色主题切换，通过 document.documentElement.setAttribute('data-theme', ...) 驱动 CSS 变量。
 *
 * @returns {Object} { theme, toggleTheme }
 */
export function useTheme() {
  const theme = ref('light')

  function toggleTheme() {
    theme.value = theme.value === 'light' ? 'dark' : 'light'
    document.documentElement.setAttribute('data-theme', theme.value)
  }

  return { theme, toggleTheme }
}