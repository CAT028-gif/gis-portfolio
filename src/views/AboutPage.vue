<script setup>
import { ref } from 'vue'

const version = '1.0.0'
const techs = [
  { name: 'Vue 3', desc: 'Composition API + <script setup>' },
  { name: 'Pinia', desc: '全局地图与图层状态管理' },
  { name: 'Vue Router', desc: 'Hash 模式多页面路由' },
  { name: 'Leaflet', desc: '开源 GIS 地图渲染引擎' },
  { name: 'Vite', desc: '极速开发构建工具' },
]

const features = [
  { icon: '&#x1F5FA;', text: '多瓦片源切换（高德/OSM/暗色/地形/简约）' },
  { icon: '&#x1F4C2;', text: 'GeoJSON 文件加载 / URL 导入' },
  { icon: '&#x1F50D;', text: '地名搜索 + 自动定位' },
  { icon: '&#x1F4CF;', text: '距离 / 面积测量' },
  { icon: '&#x1F4CA;', text: '要素属性表 + 图层过滤' },
  { icon: '&#x1F3A8;', text: '深色 / 浅色主题切换' },
]
</script>

<template>
  <div class="ap">
    <h1 class="ap-title">关于 GIS Map Viewer</h1>
    <p class="ap-sub">基于现代前端技术栈的轻量级 WebGIS 地图查看器</p>

    <div class="ap-card">
      <h2>版本信息</h2>
      <p>当前版本：<strong>v{{ version }}</strong></p>
      <p>构建日期：2026-06</p>
    </div>

    <div class="ap-card">
      <h2>技术栈</h2>
      <div class="ap-tech-grid">
        <div v-for="t in techs" :key="t.name" class="ap-tech">
          <strong>{{ t.name }}</strong>
          <span>{{ t.desc }}</span>
        </div>
      </div>
    </div>

    <div class="ap-card">
      <h2>功能清单</h2>
      <ul class="ap-features">
        <li v-for="f in features" :key="f.text">
          <span v-html="f.icon" /> {{ f.text }}
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.ap {
  max-width: 700px;
  margin: 0 auto;
  padding: 40px 20px;
  min-height: 100vh;
  background: var(--color-bg);
}

.ap-title {
  font-size: 28px;
  font-weight: 700;
  color: var(--color-text);
  margin-bottom: 4px;
}

.ap-sub {
  font-size: 14px;
  color: var(--color-text-muted);
  margin-bottom: 28px;
}

.ap-card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  padding: 20px;
  margin-bottom: 16px;
}

.ap-card h2 {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-accent);
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--color-border-light);
}

.ap-card p {
  font-size: 13px;
  color: var(--color-text-secondary);
  line-height: 1.7;
}

/* 技术栈网格 */
.ap-tech-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.ap-tech {
  padding: 10px;
  border: 1px solid var(--color-border-light);
  border-radius: 6px;
  transition: border-color 0.2s;
}

.ap-tech:hover {
  border-color: var(--color-accent);
}

.ap-tech strong {
  display: block;
  font-size: 13px;
  color: var(--color-text);
  margin-bottom: 2px;
}

.ap-tech span {
  font-size: 11px;
  color: var(--color-text-muted);
}

/* 功能列表 */
.ap-features {
  list-style: none;
  padding: 0;
}

.ap-features li {
  padding: 6px 0;
  font-size: 13px;
  color: var(--color-text-secondary);
  display: flex;
  align-items: center;
  gap: 8px;
}

.ap-features li span {
  font-size: 16px;
}

@media (max-width: 576px) {
  .ap-tech-grid {
    grid-template-columns: 1fr;
  }
}
</style>