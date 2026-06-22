<script setup>
import { RouterView, useRouter, useRoute } from 'vue-router'
import { computed, ref, watch } from 'vue'
import { useAuth } from './composables/useAuth.js'

const router = useRouter()
const route = useRoute()
const auth = useAuth()

const navItems = [
  { path: '/', name: 'Portfolio', label: '作品集', icon: '&#x1F5C4;' },
  { path: '/leaflet', name: 'Leaflet', label: 'Leaflet', icon: '&#x1F5FA;' },
  { path: '/maplibre', name: 'MapLibre', label: 'MapLibre', icon: '&#x1F30D;' },
  { path: '/data', name: 'Data', label: '数据', icon: '&#x1F4CA;' },
  { path: '/about', name: 'About', label: '关于', icon: '&#x2139;' },
]

const activeRoute = computed(() => route.name)

/** 无权限提示 */
const deniedMsg = ref('')

// 监听 ?denied=XXX 查询参数
watch(
  () => route.query.denied,
  (name) => {
    if (name) {
      const item = navItems.find((n) => n.name === name)
      deniedMsg.value = `权限不足：当前角色 "${auth.role.value}" 无法访问 "${item?.label || name}"，已重定向到首页`
      // 3 秒后自动消失
      setTimeout(() => { deniedMsg.value = '' }, 4000)
    }
  },
  { immediate: true },
)

function navigate(path) {
  if (auth.canAccess(navItems.find((n) => n.path === path)?.name)) {
    router.push(path)
  }
}

function onRoleChange(e) {
  auth.setRole(e.target.value)
}
</script>

<template>
  <div class="app-root">
    <!-- 导航栏 -->
    <nav class="app-nav">
      <span class="app-brand">&#x1F5FA; GIS Map Viewer</span>
      <div class="app-nav-links">
        <button
          v-for="item in navItems"
          :key="item.path"
          :class="['app-nav-btn', {
            active: activeRoute === item.name,
            disabled: !auth.canAccess(item.name),
          }]"
          :disabled="!auth.canAccess(item.name)"
          :title="auth.canAccess(item.name) ? item.label : `需要更高权限才能访问「${item.label}」`"
          @click="navigate(item.path)"
        >
          <span v-html="item.icon" />
          {{ item.label }}
          <span v-if="!auth.canAccess(item.name)" class="lock-icon">&#x1F512;</span>
        </button>
      </div>
      <div class="app-nav-right">
        <label class="role-switcher">
          角色：
          <select :value="auth.role.value" @change="onRoleChange">
            <option v-for="r in auth.allRoles" :key="r" :value="r">{{ r }}</option>
          </select>
        </label>
      </div>
    </nav>

    <!-- 权限不足提示条 -->
    <Transition name="denied-fade">
      <div v-if="deniedMsg" class="denied-banner">{{ deniedMsg }}</div>
    </Transition>

    <!-- 路由出口 -->
    <main class="app-main">
      <RouterView v-slot="{ Component }">
        <KeepAlive>
          <component :is="Component" />
        </KeepAlive>
      </RouterView>
    </main>
  </div>
</template>

<style>
/* -- 全局 reset & CSS 变量（跨页面共享） -- */
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body, #app { height: 100%; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }

:root {
  --color-bg:             #ffffff;
  --color-surface:        rgba(255, 255, 255, 0.93);
  --color-surface-hover:  rgba(255, 255, 255, 0.98);
  --color-overlay:        rgba(255, 255, 255, 0.92);
  --color-text:           #212529;
  --color-text-secondary: #495057;
  --color-text-muted:     #6c757d;
  --color-border:         #dee2e6;
  --color-border-light:   #ced4da;
  --color-accent:         #e94560;
  --color-accent-bg:      #0f3460;
  --color-topbar-bg:      rgba(255, 255, 255, 0.93);
  --color-topbar-text:    #212529;
  --color-topbar-btn:     #6c757d;
  --color-statusbar-bg:   rgba(255, 255, 255, 0.85);
  --color-statusbar-text: #6c757d;
  --color-sidebar-title:  #495057;
  --color-sidebar-bg:     rgba(255, 255, 255, 0.93);
  --color-tile-btn-bg:    #fff;
  --color-tile-btn-text:  #495057;
  --color-tile-btn-border:#ced4da;
  --color-tile-btn-hover: #e9ecef;
  --color-zoom-bg:        rgba(255, 255, 255, 0.92);
  --color-zoom-text:      #495057;
  --color-zoom-hover:     rgba(15, 52, 96, 0.08);
  --color-toolbar-btn:    #6c757d;
  --color-divider:        rgba(0,0,0,0.12);
  --color-legend-text:    #495057;
  --color-input-bg:       #fff;
  --color-input-border:   #ced4da;
  --color-input-text:     #212529;
  --shadow-sm:            0 2px 8px rgba(0,0,0,0.08);
  --shadow-md:            0 2px 14px rgba(0,0,0,0.12);
  --shadow-lg:            0 4px 20px rgba(0,0,0,0.18);
  --shadow-xl:            0 4px 28px rgba(0,0,0,0.25);
}

[data-theme="dark"] {
  --color-bg:             #1a1a2e;
  --color-surface:        rgba(22, 33, 62, 0.93);
  --color-surface-hover:  rgba(22, 33, 62, 0.98);
  --color-overlay:        rgba(22, 33, 62, 0.92);
  --color-text:           #e0e0e0;
  --color-text-secondary: #aaa;
  --color-text-muted:     #888;
  --color-border:         #2a2a4a;
  --color-border-light:   #3a3a5a;
  --color-accent:         #e94560;
  --color-accent-bg:      #0f3460;
  --color-topbar-bg:      rgba(26, 26, 46, 0.92);
  --color-topbar-text:    #e0e0e0;
  --color-topbar-btn:     #999;
  --color-statusbar-bg:   rgba(26, 26, 46, 0.85);
  --color-statusbar-text: #aaa;
  --color-sidebar-title:  #aaa;
  --color-sidebar-bg:     rgba(22, 33, 62, 0.93);
  --color-tile-btn-bg:    #16213e;
  --color-tile-btn-text:  #aaa;
  --color-tile-btn-border:#3a3a5a;
  --color-tile-btn-hover: #1a1a3e;
  --color-zoom-bg:        rgba(22, 33, 62, 0.92);
  --color-zoom-text:      #aaa;
  --color-zoom-hover:     rgba(233, 69, 96, 0.12);
  --color-toolbar-btn:    #999;
  --color-divider:        rgba(255,255,255,0.12);
  --color-legend-text:    #aaa;
  --color-input-bg:       #16213e;
  --color-input-border:   #3a3a5a;
  --color-input-text:     #e0e0e0;
  --shadow-sm:            0 2px 8px rgba(0,0,0,0.25);
  --shadow-md:            0 2px 14px rgba(0,0,0,0.35);
  --shadow-lg:            0 4px 20px rgba(0,0,0,0.45);
  --shadow-xl:            0 4px 28px rgba(0,0,0,0.55);
}

.measure-marker {
  background: transparent !important;
  border: none !important;
}
.measure-marker span {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  background: var(--color-accent);
  color: #fff;
  border-radius: 50%;
  font-size: 11px;
  font-weight: 700;
  box-shadow: 0 2px 6px rgba(0,0,0,0.3);
}
</style>

<style scoped>
.app-root {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
}

/* 导航栏 */
.app-nav {
  display: flex;
  align-items: center;
  height: 48px;
  padding: 0 16px;
  background: var(--color-topbar-bg);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--color-border);
  z-index: 1100;
  flex-shrink: 0;
}

.app-brand {
  font-size: 15px;
  font-weight: 700;
  color: var(--color-text);
  margin-right: 24px;
  white-space: nowrap;
}

.app-nav-links {
  display: flex;
  gap: 4px;
}

.app-nav-btn {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 6px 14px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--color-text-muted);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.app-nav-btn:hover {
  background: var(--color-divider);
  color: var(--color-text);
}

.app-nav-btn.active {
  background: var(--color-accent-bg);
  color: var(--color-accent);
  font-weight: 600;
}

.app-nav-btn span {
  font-size: 15px;
}

/* 禁用状态 */
.app-nav-btn.disabled,
.app-nav-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.app-nav-btn.disabled:hover,
.app-nav-btn:disabled:hover {
  background: transparent;
  color: var(--color-text-muted);
}

.lock-icon {
  font-size: 11px;
  margin-left: 2px;
}

/* 角色切换器 */
.app-nav-right {
  margin-left: auto;
  display: flex;
  align-items: center;
}

.role-switcher {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--color-text-muted);
}

.role-switcher select {
  padding: 3px 8px;
  border: 1px solid var(--color-border-light);
  border-radius: 4px;
  background: var(--color-input-bg);
  color: var(--color-input-text);
  font-size: 12px;
  cursor: pointer;
}

/* 权限不足提示条 */
.denied-banner {
  background: #fff3cd;
  color: #856404;
  border-bottom: 1px solid #ffc107;
  padding: 8px 16px;
  font-size: 13px;
  text-align: center;
  flex-shrink: 0;
}

[data-theme="dark"] .denied-banner {
  background: #332b00;
  color: #ffc107;
  border-bottom-color: #664d03;
}

/* 提示条过渡动画 */
.denied-fade-enter-active,
.denied-fade-leave-active {
  transition: all 0.3s ease;
}
.denied-fade-enter-from,
.denied-fade-leave-to {
  opacity: 0;
  transform: translateY(-100%);
}

/* 路由内容区 */
.app-main {
  flex: 1;
  overflow: hidden;
}

/* 响应式 */
@media (max-width: 576px) {
  .app-nav {
    padding: 0 10px;
    height: 42px;
  }
  .app-brand {
    font-size: 13px;
    margin-right: 12px;
  }
  .app-nav-btn {
    padding: 5px 10px;
    font-size: 12px;
  }
}
</style>