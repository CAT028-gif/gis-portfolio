<script setup>
import { useMapStore } from '../stores/mapStore.js'

const store = useMapStore()

// -- 从 store 获取图层数据 --
const layers = store.layers

function exportGeoJSON() {
  if (!store.geojsonData) return
  const json = JSON.stringify(store.geojsonData, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'export.geojson'
  a.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div class="dp">
    <h1 class="dp-title">数据管理</h1>
    <p class="dp-sub">管理已加载的图层与要素数据</p>

    <div v-if="layers.length === 0" class="dp-empty">
      <div class="dp-empty-icon">&#x1F4C1;</div>
      <p>暂无数据</p>
      <p class="dp-hint">请先在<a href="#/">地图页</a>加载 GeoJSON 数据</p>
    </div>

    <div v-else>
      <div class="dp-stats">
        <div class="dp-stat">
          <span class="dp-stat-num">{{ store.totalCount }}</span>
          <span class="dp-stat-label">图层总数</span>
        </div>
        <div class="dp-stat">
          <span class="dp-stat-num">{{ store.visibleCount }}</span>
          <span class="dp-stat-label">可见图层</span>
        </div>
      </div>

      <table class="dp-table">
        <thead>
          <tr>
            <th>名称</th>
            <th>要素数</th>
            <th>几何类型</th>
            <th>坐标点</th>
            <th>可见</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="layer in layers" :key="layer.id">
            <td class="dp-name">{{ layer.name }}</td>
            <td>{{ layer.count }}</td>
            <td>
              <span
                v-for="(v, k) in layer.geometryTypes"
                :key="k"
                class="dp-tag"
              >{{ k }}</span>
            </td>
            <td>{{ layer.coordCount?.toLocaleString() }}</td>
            <td>
              <span :class="['dp-badge', layer.visible ? 'dp-badge-on' : 'dp-badge-off']">
                {{ layer.visible ? '显示' : '隐藏' }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>

      <button class="dp-export" @click="exportGeoJSON">导出 GeoJSON</button>
    </div>
  </div>
</template>

<style scoped>
.dp {
  max-width: 800px;
  margin: 0 auto;
  padding: 40px 20px;
  min-height: 100vh;
  background: var(--color-bg);
}

.dp-title {
  font-size: 28px;
  font-weight: 700;
  color: var(--color-text);
  margin-bottom: 4px;
}

.dp-sub {
  font-size: 14px;
  color: var(--color-text-muted);
  margin-bottom: 24px;
}

.dp-empty {
  text-align: center;
  padding: 60px 0;
  color: var(--color-text-muted);
}

.dp-empty-icon {
  font-size: 48px;
  margin-bottom: 12px;
}

.dp-hint {
  margin-top: 8px;
  font-size: 13px;
}

.dp-hint a {
  color: var(--color-accent);
  text-decoration: none;
}

.dp-hint a:hover {
  text-decoration: underline;
}

/* 统计卡片 */
.dp-stats {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

.dp-stat {
  flex: 1;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 16px;
  text-align: center;
}

.dp-stat-num {
  display: block;
  font-size: 28px;
  font-weight: 700;
  color: var(--color-accent);
}

.dp-stat-label {
  display: block;
  font-size: 12px;
  color: var(--color-text-muted);
  margin-top: 2px;
}

/* 表格 */
.dp-table {
  width: 100%;
  border-collapse: collapse;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
}

.dp-table th {
  text-align: left;
  padding: 10px 12px;
  background: var(--color-accent-bg);
  color: var(--color-accent);
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.dp-table td {
  padding: 8px 12px;
  border-top: 1px solid var(--color-border-light);
  font-size: 13px;
  color: var(--color-text-secondary);
}

.dp-name {
  font-weight: 600;
  color: var(--color-text);
}

.dp-tag {
  display: inline-block;
  padding: 1px 6px;
  margin-right: 3px;
  border-radius: 3px;
  background: var(--color-accent-bg);
  color: var(--color-accent);
  font-size: 10px;
}

.dp-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 3px;
  font-size: 10px;
  font-weight: 600;
}

.dp-badge-on {
  background: rgba(39, 174, 96, 0.15);
  color: #27ae60;
}

.dp-badge-off {
  background: rgba(108, 117, 125, 0.15);
  color: #6c757d;
}

.dp-export {
  margin-top: 16px;
  padding: 8px 20px;
  border: none;
  border-radius: 6px;
  background: var(--color-accent);
  color: #fff;
  font-size: 13px;
  cursor: pointer;
  transition: opacity 0.2s;
}

.dp-export:hover {
  opacity: 0.85;
}
</style>