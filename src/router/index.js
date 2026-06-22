/**
 * 路由配置 — 懒加载 + 权限控制
 *
 * 懒加载：view 组件使用动态 import()，Vite 自动分包，按需加载
 * 权限控制：beforeEach 守卫根据用户角色决定是否放行
 */

import { createRouter, createWebHashHistory } from 'vue-router'

// ============================================================
// 懒加载 — 动态 import()，Vite 自动代码分割
// ============================================================
const MapPage   = () => import(/* webpackChunkName: "map" */   '../views/MapPage.vue')
const MapLibrePage = () => import(/* webpackChunkName: "maplibre" */ '../views/MapLibrePage.vue')
const DataPage  = () => import(/* webpackChunkName: "data" */  '../views/DataPage.vue')
const AboutPage = () => import(/* webpackChunkName: "about" */ '../views/AboutPage.vue')
const PortfolioPage = () => import(/* webpackChunkName: "portfolio" */ '../views/PortfolioPage.vue')

// ============================================================
// 路由表
// ============================================================
const routes = [
  {
    path: '/',
    name: 'Portfolio',
    component: PortfolioPage,
    meta: {
      title: 'GIS 作品集',
      icon: '&#x1F5C4;',
      roles: ['admin', 'editor', 'visitor'], // 所有角色可访问
    },
  },
  {
    path: '/leaflet',
    name: 'Leaflet',
    component: MapPage,
    meta: {
      title: 'Leaflet 地图',
      icon: '&#x1F5FA;',
      roles: ['admin', 'editor', 'visitor'], // 所有角色可访问
    },
  },
  {
    path: '/maplibre',
    name: 'MapLibre',
    component: MapLibrePage,
    meta: {
      title: 'MapLibre',
      icon: '&#x1F30D;',
      roles: ['admin', 'editor', 'visitor'],
    },
  },
  {
    path: '/data',
    name: 'Data',
    component: DataPage,
    meta: {
      title: '数据',
      icon: '&#x1F4CA;',
      roles: ['admin', 'editor'], // admin + editor 可访问
    },
  },
  {
    path: '/about',
    name: 'About',
    component: AboutPage,
    meta: {
      title: '关于',
      icon: '&#x2139;',
      roles: ['admin'], // 仅 admin 可访问
    },
  },
  // 404 兜底
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
]

// ============================================================
// 路由实例
// ============================================================
const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

// ============================================================
// 全局前置守卫 — 权限控制
// ============================================================
const AUTH_KEY = 'gis_map_role'

router.beforeEach((to, from, next) => {
  // 读取持久化的角色（保持与 useAuth 同步）
  const role = localStorage.getItem(AUTH_KEY) || 'visitor'

  // 动态设置页面标题
  document.title = to.meta.title ? `${to.meta.title} | GIS Map Viewer` : 'GIS Map Viewer'

  // 检查路由所需权限
  const requiredRoles = to.meta.roles
  if (requiredRoles && requiredRoles.length > 0) {
    if (requiredRoles.includes(role)) {
      next() // 有权限 → 放行
    } else {
      // 无权限 → 重定向到首页，并提示
      console.warn(`[router] 权限不足: 角色 "${role}" 无法访问 "${to.name}"`)
      next({ name: 'Map', query: { denied: to.name } })
    }
  } else {
    next() // 无权限限制 → 放行
  }
})

export default router