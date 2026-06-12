<script setup>
import { ref, computed, onMounted } from 'vue'
import L from 'leaflet'
import LeafletMap from './components/LeafletMap.vue'
import SearchBar from './components/SearchBar.vue'
import GeoPanel from './components/GeoPanel.vue'
import GeoJSONLoader from './components/GeoJSONLoader.vue'
import FeatureTable from './components/FeatureTable.vue'
import LayerPanel from './components/LayerPanel.vue'
import CoordDisplay from './components/CoordDisplay.vue'
import { LayerManager } from './models/Layer.js'
import { Layer } from './models/Layer.js'
import { distance, formatCoord } from './utils/geo.js'
import demoData from './data/demo-geojson.js'

// -- 城市数据源 --
const cities = [
  { name: '北京', lat: 39.9042, lng: 116.4074, zoom: 13 },
  { name: '上海', lat: 31.2304, lng: 121.4737, zoom: 14 },
  { name: '成都', lat: 30.5728, lng: 104.0668, zoom: 14 },
]

// -- 瓦片源选项 --
const tileOptions = [
  { key: 'gaode', label: '高德' },
  { key: 'osm', label: '标准' },
  { key: 'dark', label: '暗色' },
  { key: 'topo', label: '地形' },
  { key: 'gray', label: '简约' },
]

const mapRef = ref(null)
const leafletMap = ref(null)  // 真实的 Leaflet L.map 实例，由 @ready 获取
const clickInfo = ref('')
const currentPos = ref([cities[0].lat, cities[0].lng])
const activeCity = ref(cities[0].name)
const activeTile = ref('gaode')
const theme = ref('light')
const sidebarOpen = ref(false)
const geojsonData = ref(null)
const layerManager = new LayerManager([], onLayerChanged)
const reactiveLayers = ref([])   // 响应式图层列表，驱动 UI 更新

// -- computed：统计可见图层数 --
const visibleCount = computed(() => reactiveLayers.value.filter((l) => l.visible).length)
const totalCount = computed(() => reactiveLayers.value.length)

// -- 测量模式 --
const measureMode = ref('none')          // 'none' | 'distance' | 'area'
const measurePoints = ref([])            // [[lat,lng], ...]
const measureMarkers = ref([])           // Leaflet marker 引用

function setMeasureMode(mode) {
  if (measureMode.value === mode) {
    measureMode.value = 'none'
    clearMeasure()
  } else {
    measureMode.value = mode
    clearMeasure()
  }
}

function addMeasurePoint(lat, lng) {
  measurePoints.value.push([lat, lng])
  const m = mapRef.value?.addMarker(lat, lng, {
    icon: L.divIcon({
      className: 'measure-marker',
      html: `<span>${measurePoints.value.length}</span>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    }),
  })
  if (m) {
    measureMarkers.value.push(m)
    m.bindPopup(`<b>P${measurePoints.value.length}</b><br/>${formatCoord([lat, lng])}`)
  }
}

function clearMeasure() {
  measureMarkers.value.forEach((m) => m.remove?.())
  measureMarkers.value = []
  measurePoints.value = []
}

function removeMeasurePoint(idx) {
  measureMarkers.value[idx]?.remove?.()
  measureMarkers.value.splice(idx, 1)
  measurePoints.value.splice(idx, 1)
  // 重新编号
  measureMarkers.value.forEach((m, i) => {
    m.setIcon(L.divIcon({
      className: 'measure-marker',
      html: `<span>${i + 1}</span>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    }))
  })
}

function toggleSidebar() {
  sidebarOpen.value = !sidebarOpen.value
}

function switchCity(city) {
  currentPos.value = [city.lat, city.lng]
  activeCity.value = city.name
  mapRef.value?.setCenter(city.lat, city.lng, city.zoom)
}

function switchTile(key) {
  activeTile.value = key
  mapRef.value?.setTileSource(key)
}

function onReady(map) {
  leafletMap.value = map   // 直接持有 L.map 实例，CoordDisplay 不再通过 Proxy 访问
  mapRef.value?.addMarker(39.9042, 116.4074).bindPopup('<b>北京</b><br/>首都').openPopup()
  mapRef.value?.addMarker(39.915, 116.404).bindPopup('故宫')
  mapRef.value?.addCircle(39.92, 116.39, 800, {
    color: '#e74c3c',
    fillColor: '#e74c3c',
    fillOpacity: 0.3,
  }).bindPopup('示例圆形区域')
}

function onClick(e) {
  clickInfo.value = `点击坐标: ${e.latlng.lat.toFixed(6)}, ${e.latlng.lng.toFixed(6)}`
  if (measureMode.value !== 'none') {
    addMeasurePoint(e.latlng.lat, e.latlng.lng)
  }
}

function locateMe() {
  mapRef.value?.locateMe()
}

function onSearchResult({ lat, lng, name }) {
  mapRef.value?.setCenter(lat, lng, 15)
  mapRef.value?.addMarker(lat, lng).bindPopup(`<b>${name}</b>`).openPopup()
  activeCity.value = ''
  clickInfo.value = `搜索结果: ${lat.toFixed(6)}, ${lng.toFixed(6)}`
}

function onGeoJSONLoaded(data) {
  geojsonData.value = data
  // 创建 Layer 并加入管理器
  const name = data?.type === 'FeatureCollection'
    ? `图层 ${layerManager.count + 1}`
    : '单要素图层'
  const layer = layerManager.add(data, name)
  mapRef.value?.loadGeoJSON(data)
}

function onLayerChanged() {
  // 同步响应式列表，触发 Vue 重渲染
  reactiveLayers.value = layerManager.layers
  syncLayersToMap()
}

function onLayerVisibilityChange(layer) {
  syncLayersToMap()
}

function onLayerZoomTo({ lng, lat }) {
  mapRef.value?.setCenter(lat, lng, 10)
}

function syncLayersToMap() {
  // 清除旧图层，重新渲染所有可见图层
  mapRef.value?.clearGeoJSON()
  layerManager.visibleLayers.forEach((layer) => {
    mapRef.value?.loadGeoJSON(layer.data)
  })
}

function zoomIn() {
  const map = mapRef.value?.getMap()
  if (map) map.setZoom(map.getZoom() + 1)
}

function zoomOut() {
  const map = mapRef.value?.getMap()
  if (map) map.setZoom(map.getZoom() - 1)
}

function resetNorth() {
  const map = mapRef.value?.getMap()
  if (map) {
    map.setView(map.getCenter(), map.getZoom(), { animate: true })
  }
}

function toggleFullscreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen()
  } else {
    document.documentElement.requestFullscreen()
  }
}

function toggleTheme() {
  theme.value = theme.value === 'light' ? 'dark' : 'light'
  document.documentElement.setAttribute('data-theme', theme.value)
}

// -- 初始化：预加载演示数据，图层管理立即可用 --
onMounted(() => {
  setTimeout(() => {
    onGeoJSONLoaded(demoData)
    reactiveLayers.value = layerManager.layers
  }, 500)
})
</script>

<template>
  <div class="app">
    <!-- ====== 地图区：铺满全屏 ====== -->
    <main class="map-container">
      <LeafletMap
        ref="mapRef"
        :center="currentPos"
        :zoom="13"
        :show-scale="true"
        :tile-source="activeTile"
        @ready="onReady"
        @click="onClick"
      />
    </main>

    <!-- ====== 顶栏：浮动叠加 ====== -->
    <header class="topbar">
      <span class="topbar-icon">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10A15.3 15.3 0 0 1 12 2z"/>
        </svg>
      </span>
      <h1 class="topbar-title">GIS Map Viewer</h1>
      <div class="topbar-divider" />
      <button class="hamburger" @click="toggleSidebar" title="切换面板">
        <span></span><span></span><span></span>
      </button>
      <nav class="topbar-nav">
        <button v-for="city in cities" :key="city.name"
          :class="{ active: activeCity === city.name }"
          @click="switchCity(city)"
        >
          <span class="btn-icon-dot" />
          {{ city.name }}
        </button>
      </nav>
      <div class="topbar-spacer" />
      <div class="toolbar-actions">
        <button class="tb-btn theme-toggle" @click="toggleTheme" :title="theme === 'light' ? '切换深色主题' : '切换浅色主题'">
          <span class="theme-icon-moon">&#x263E;</span>
          <span class="theme-icon-sun">&#x2600;</span>
        </button>
        <button class="tb-btn" @click="locateMe" title="定位当前位置">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>
          </svg>
        </button>
        <button class="tb-btn" @click="toggleFullscreen" title="全屏">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>
          </svg>
        </button>
      </div>
    </header>

    <!-- ====== 侧边栏：浮动叠加 ====== -->
    <aside :class="['sidebar', { open: sidebarOpen }]">
      <section class="panel">
        <h2 class="panel-title">地名搜索</h2>
        <SearchBar @select="onSearchResult" />
      </section>

      <section class="panel">
        <h2 class="panel-title">GeoJSON 加载</h2>
        <GeoJSONLoader @loaded="onGeoJSONLoaded" />
      </section>

      <section class="panel" v-if="geojsonData">
        <h2 class="panel-title">要素集合处理</h2>
        <FeatureTable :data="geojsonData" />
      </section>

      <section class="panel">
        <h2 class="panel-title">
          图层管理
          <span class="panel-badge" v-if="totalCount">
            {{ visibleCount }}/{{ totalCount }}
          </span>
        </h2>
        <LayerPanel
          :manager="layerManager"
          :layers="reactiveLayers"
          @visibility-change="onLayerVisibilityChange"
          @layer-changed="onLayerChanged"
          @zoom-to="onLayerZoomTo"
        />
      </section>

      <section class="panel">
        <h2 class="panel-title">GIS 测量</h2>
        <div class="measure-toggle">
          <button
            :class="['measure-btn', { active: measureMode === 'distance' }]"
            @click="setMeasureMode('distance')"
          >
            距离
          </button>
          <button
            :class="['measure-btn', { active: measureMode === 'area' }]"
            @click="setMeasureMode('area')"
          >
            面积
          </button>
        </div>
        <GeoPanel
          v-if="measureMode !== 'none'"
          :mode="measureMode"
          :points="measurePoints"
          @clear="clearMeasure"
          @remove-point="removeMeasurePoint"
        />
        <div v-else class="geo-empty-hint">点击上方按钮开始测量</div>
      </section>

      <section class="panel">
        <h2 class="panel-title">图层切换</h2>
        <div class="tile-list">
          <button
            v-for="t in tileOptions"
            :key="t.key"
            :class="['tile-btn', { active: activeTile === t.key }]"
            @click="switchTile(t.key)"
          >
            {{ t.label }}
          </button>
        </div>
      </section>

      <section class="panel">
        <h2 class="panel-title">图例</h2>
        <div class="legend">
          <div class="legend-item">
            <span class="legend-symbol" style="background:#e74c3c"></span>
            <span>示例区域</span>
          </div>
          <div class="legend-item">
            <span class="legend-symbol" style="background:#2980b9"></span>
            <span>标记点</span>
          </div>
        </div>
      </section>
    </aside>

    <!-- ====== 状态栏：浮动叠加 ====== -->
    <footer class="statusbar">
      <CoordDisplay :mapRef="mapRef" />
      <span class="status-divider" />
      <span class="status-layer" v-if="totalCount">
        图层 {{ visibleCount }}/{{ totalCount }}
      </span>
      <span class="status-copyright">
        &copy; 2026 GIS Map Viewer | Tile data &copy; OpenStreetMap contributors
      </span>
    </footer>

    <!-- ====== 缩放控件：浮动叠加 ====== -->
    <div class="zoom-control">
      <button class="zoom-btn" @click="zoomIn" title="放大 (Ctrl++)">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5">
          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        <span class="zoom-label">放大</span>
      </button>
      <div class="zoom-divider" />
      <button class="zoom-btn" @click="zoomOut" title="缩小 (Ctrl+-)">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5">
          <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        <span class="zoom-label">缩小</span>
      </button>
      <div class="zoom-divider" />
      <button class="zoom-btn" @click="resetNorth" title="复位正北">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 19V5m-7 7l7-7 7 7"/><circle cx="12" cy="12" r="10"/>
        </svg>
        <span class="zoom-label">复位</span>
      </button>
    </div>
  </div>
</template>

<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body, #app { height: 100%; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }

/* ====== 主题 CSS 变量 ====== */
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

/* ====== 测量标记点 ====== */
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
/* ====== 地图全屏 + 控件叠加布局 ====== */
.app {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: var(--color-bg);
}

/* ====== 地图区：铺满全屏 ====== */
.map-container {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

/* ====== 顶栏：浮动叠加 ====== */
.topbar {
  position: absolute;
  top: 10px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 0;
  padding: 0 6px 0 12px;
  height: 36px;
  background: var(--color-topbar-bg);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  color: var(--color-topbar-text);
  border-radius: 10px;
  box-shadow: var(--shadow-lg);
  z-index: 1000;
  transition: box-shadow 0.3s ease, background 0.3s ease;
}

.topbar:hover {
  box-shadow: var(--shadow-xl);
}

.topbar-icon {
  display: flex;
  align-items: center;
  color: var(--color-accent);
  margin-right: 6px;
  animation: pulse-icon 3s ease-in-out infinite;
}

@keyframes pulse-icon {
  0%, 100% { opacity: 0.7; transform: scale(1); }
  50%      { opacity: 1;   transform: scale(1.08); }
}

.topbar-title {
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.4px;
  white-space: nowrap;
  background: linear-gradient(135deg, var(--color-topbar-text), var(--color-accent));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.topbar-divider {
  width: 1px;
  height: 18px;
  background: var(--color-divider);
  margin: 0 10px;
  flex-shrink: 0;
}

.topbar-nav {
  display: flex;
  gap: 3px;
}

.topbar-nav button {
  position: relative;
  padding: 4px 12px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--color-topbar-btn);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
}

.topbar-nav button::before {
  content: '';
  position: absolute;
  inset: 0;
  background: var(--color-divider);
  border-radius: 6px;
  opacity: 0;
  transition: opacity 0.25s ease;
}

.topbar-nav button:hover::before {
  opacity: 1;
}

.topbar-nav button:hover {
  color: var(--color-topbar-text);
  transform: translateY(-1px);
}

.topbar-nav button:active {
  transform: translateY(0) scale(0.97);
}

.topbar-nav button.active {
  background: var(--color-accent-bg);
  color: var(--color-accent);
  box-shadow: 0 0 12px rgba(233, 69, 96, 0.25);
}

.topbar-nav button.active::after {
  content: '';
  position: absolute;
  bottom: 2px;
  left: 50%;
  transform: translateX(-50%);
  width: 16px;
  height: 2px;
  background: var(--color-accent);
  border-radius: 1px;
}

.btn-icon-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  margin-right: 5px;
  vertical-align: middle;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.topbar-nav button:hover .btn-icon-dot {
  transform: scale(1.5);
  box-shadow: 0 0 6px currentColor;
}

.topbar-spacer {
  flex: 1;
}

.toolbar-actions {
  display: flex;
  gap: 2px;
  padding-left: 6px;
  border-left: 1px solid var(--color-divider);
  margin-left: 4px;
}

.tb-btn {
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--color-toolbar-btn);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.tb-btn:hover {
  background: var(--color-divider);
  color: var(--color-topbar-text);
  transform: scale(1.1);
}

.tb-btn:active {
  transform: scale(0.93);
  background: var(--color-divider);
}

.theme-toggle {
  font-size: 18px;
  line-height: 1;
}

.theme-icon-sun { display: none; }
.theme-icon-moon { display: inline; }

[data-theme="dark"] .theme-icon-sun { display: inline; }
[data-theme="dark"] .theme-icon-moon { display: none; }

/* ====== 侧边栏：浮动叠加 ====== */
.sidebar {
  position: absolute;
  top: 56px;
  left: 10px;
  width: 180px;
  background: var(--color-sidebar-bg);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-radius: 10px;
  box-shadow: var(--shadow-md);
  overflow-y: auto;
  padding: 10px;
  z-index: 999;
  max-height: calc(100vh - 80px);
  transition: box-shadow 0.3s ease, background 0.3s ease;
}

.sidebar:hover {
  box-shadow: var(--shadow-lg);
}

.panel {
  margin-bottom: 12px;
}

.panel-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--color-sidebar-title);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 6px;
  padding-bottom: 3px;
  border-bottom: 1px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.panel-badge {
  font-size: 10px;
  font-weight: 500;
  color: var(--color-accent);
  background: var(--color-accent-bg);
  padding: 1px 6px;
  border-radius: 3px;
  text-transform: none;
  letter-spacing: 0;
}

/* 图层切换按钮 */
.tile-list {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
}

.tile-btn {
  position: relative;
  padding: 6px 0;
  border: 1px solid var(--color-tile-btn-border);
  border-radius: 4px;
  background: var(--color-tile-btn-bg);
  color: var(--color-tile-btn-text);
  font-size: 12px;
  cursor: pointer;
  text-align: center;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
}

.tile-btn::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, var(--color-accent-bg), var(--color-accent));
  opacity: 0;
  transition: opacity 0.25s ease;
  z-index: 0;
}

.tile-btn:hover {
  border-color: var(--color-text-muted);
  transform: translateY(-1px);
  box-shadow: var(--shadow-sm);
}

.tile-btn:active {
  transform: translateY(0) scale(0.96);
}

.tile-btn.active {
  background: var(--color-accent-bg);
  color: var(--color-accent);
  border-color: var(--color-accent-bg);
  font-weight: 600;
  box-shadow: 0 0 10px rgba(233,69,96,0.2);
}

.tile-btn.active::before {
  opacity: 0;
}

/* 图例 */
.legend {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--color-legend-text);
}

.legend-symbol {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  flex-shrink: 0;
}

/* ====== 测量模式 ====== */
.measure-toggle {
  display: flex;
  gap: 4px;
  margin-bottom: 6px;
}

.measure-btn {
  flex: 1;
  padding: 4px 0;
  border: 1px solid var(--color-tile-btn-border);
  border-radius: 4px;
  background: var(--color-tile-btn-bg);
  color: var(--color-tile-btn-text);
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.measure-btn:hover {
  background: var(--color-tile-btn-hover);
  border-color: var(--color-text-muted);
}

.measure-btn.active {
  background: var(--color-accent-bg);
  color: var(--color-accent);
  border-color: var(--color-accent-bg);
  font-weight: 600;
}

.geo-empty-hint {
  color: var(--color-text-muted);
  font-size: 11px;
  font-style: italic;
}

/* ====== 状态栏：浮动叠加 ====== */
.statusbar {
  position: absolute;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 4px 14px;
  min-height: 26px;
  background: var(--color-statusbar-bg);
  backdrop-filter: blur(8px);
  border-radius: 6px;
  color: var(--color-statusbar-text);
  font-size: 11px;
  box-shadow: var(--shadow-sm);
  z-index: 1000;
  white-space: nowrap;
  transition: background 0.3s ease;
}

.status-coord {
  font-family: 'Consolas', 'Courier New', monospace;
}

.status-divider {
  width: 1px;
  height: 14px;
  background: var(--color-text-muted);
  opacity: 0.3;
}

.status-layer {
  font-size: 10px;
  color: var(--color-accent);
  font-weight: 500;
}

.status-copyright {
  opacity: 0.5;
}

/* ====== 缩放控件 ====== */
.zoom-control {
  position: absolute;
  right: 12px;
  bottom: 48px;
  display: flex;
  flex-direction: column;
  background: var(--color-zoom-bg);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-radius: 10px;
  box-shadow: var(--shadow-md);
  z-index: 999;
  overflow: hidden;
  transition: box-shadow 0.3s ease, background 0.3s ease;
}

.zoom-control:hover {
  box-shadow: var(--shadow-lg);
}

.zoom-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  width: auto;
  height: 36px;
  padding: 0 12px 0 10px;
  border: none;
  background: transparent;
  color: var(--color-zoom-text);
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  white-space: nowrap;
}

.zoom-btn:hover {
  background: var(--color-zoom-hover);
  color: var(--color-accent);
}

.zoom-btn:active {
  transform: scale(0.96);
  background: var(--color-zoom-hover);
  transition: transform 0.08s ease;
}

.zoom-label {
  font-size: 12px;
  font-weight: 500;
}

.zoom-divider {
  height: 1px;
  background: var(--color-border);
  margin: 0 auto;
  width: calc(100% - 20px);
}

/* ====== 汉堡按钮（移动端可见） ====== */
.hamburger {
  display: none;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 3px;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
  padding: 0;
  transition: background 0.2s ease;
  flex-shrink: 0;
}

.hamburger:hover {
  background: var(--color-divider);
}

.hamburger span {
  display: block;
  width: 16px;
  height: 2px;
  background: var(--color-topbar-btn);
  border-radius: 1px;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

/* ====== 响应式适配 ====== */

/* 平板 (< 768px) */
@media (max-width: 768px) {
  .topbar {
    left: 8px;
    right: 8px;
    transform: none;
    height: 34px;
    padding: 0 4px 0 10px;
  }

  .topbar-title {
    font-size: 12px;
  }

  .topbar-nav button {
    padding: 3px 8px;
    font-size: 11px;
  }

  .topbar-divider {
    margin: 0 6px;
  }

  .sidebar {
    width: 160px;
    padding: 8px;
    top: 50px;
  }

  .statusbar {
    font-size: 10px;
    gap: 12px;
    padding: 2px 10px;
    height: 20px;
  }
}

/* 手机 (< 576px) */
@media (max-width: 576px) {
  /* 汉堡按钮显示 */
  .hamburger {
    display: flex;
  }

  /* 顶栏：隐藏城市按钮，保留汉堡 + 标题 + 操作按钮 */
  .topbar-nav {
    display: none;
  }

  .topbar {
    left: 6px;
    right: 6px;
    top: 6px;
    height: 32px;
    padding: 0 3px 0 8px;
    border-radius: 8px;
  }

  .topbar-title {
    font-size: 11px;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100px;
  }

  .topbar-divider {
    margin: 0 4px;
  }

  .tb-btn {
    width: 26px;
    height: 26px;
  }

  .theme-toggle {
    font-size: 15px;
  }

  /* 侧边栏：默认滑出屏幕，按下汉堡滑入 */
  .sidebar {
    position: fixed;
    top: 0;
    left: 0;
    bottom: 0;
    width: 240px;
    max-height: 100vh;
    border-radius: 0;
    padding: 48px 12px 12px;
    transform: translateX(-100%);
    transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    z-index: 1001;
    overflow-y: auto;
  }

  .sidebar.open {
    transform: translateX(0);
  }

  /* 侧边栏打开时加遮罩 */
  .sidebar.open::before {
    content: '';
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.35);
    z-index: -1;
  }

  .panel-title {
    font-size: 11px;
  }

  /* 状态栏：只有坐标，隐藏版权文字 */
  .statusbar {
    left: 6px;
    right: 6px;
    transform: none;
    bottom: 6px;
    font-size: 10px;
    gap: 0;
    padding: 2px 8px;
    height: 18px;
    border-radius: 4px;
  }

  .status-copyright {
    display: none;
  }

  /* 缩放控件：更紧凑 */
  .zoom-control {
    right: 8px;
    bottom: 34px;
    border-radius: 8px;
  }

  .zoom-btn {
    height: 30px;
    padding: 0 8px 0 6px;
  }

  .zoom-label {
    font-size: 10px;
  }

  .zoom-btn svg {
    width: 13px;
    height: 13px;
  }
}
</style>