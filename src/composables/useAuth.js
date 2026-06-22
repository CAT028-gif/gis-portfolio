/**
 * useAuth — 用户认证与权限管理（含 localStorage 持久化）
 *
 * 支持三种角色，权限逐级包含：
 *   admin    — 全部页面（地图 + 数据 + 关于）
 *   editor   — 地图 + 数据（无关于）
 *   visitor  — 仅地图
 *
 * 角色持久化到 localStorage，刷新保持。
 */

import { ref, computed } from 'vue'

const AUTH_KEY = 'gis_map_role'

// 角色 → 可访问的 route name
const ROLE_PERMISSIONS = {
  admin:   ['Portfolio', 'Leaflet', 'MapLibre', 'Data', 'About'],
  editor:  ['Portfolio', 'Leaflet', 'MapLibre', 'Data'],
  visitor: ['Portfolio', 'Leaflet', 'MapLibre'],
}

const ROLES = Object.keys(ROLE_PERMISSIONS)

/** 单例 — 确保全局只有一个 auth 状态 */
const savedRole = localStorage.getItem(AUTH_KEY)
const currentRole = ref(ROLES.includes(savedRole) ? savedRole : 'visitor')

export function useAuth() {
  /** 当前角色 */
  const role = currentRole

  /** 当前角色可访问的路由名列表 */
  const allowedRoutes = computed(() => ROLE_PERMISSIONS[role.value] || [])

  /** 所有可选角色 */
  const allRoles = ROLES

  /**
   * 检查当前角色是否可访问指定路由
   * @param {string} routeName — vue-router 的 route.name
   */
  function canAccess(routeName) {
    return allowedRoutes.value.includes(routeName)
  }

  /**
   * 切换角色
   * @param {string} newRole — 'admin' | 'editor' | 'visitor'
   */
  function setRole(newRole) {
    if (ROLES.includes(newRole)) {
      role.value = newRole
      localStorage.setItem(AUTH_KEY, newRole)
    }
  }

  return { role, allowedRoutes, allRoles, canAccess, setRole }
}