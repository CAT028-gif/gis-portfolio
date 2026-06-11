<script setup>
import { ref } from 'vue'
import LeafletMap from './components/LeafletMap.vue'
import SearchBar from './components/SearchBar.vue'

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
const clickInfo = ref('')
const currentPos = ref([cities[0].lat, cities[0].lng])
const activeCity = ref(cities[0].name)
const activeTile = ref('gaode')

function switchCity(city) {
  currentPos.value = [city.lat, city.lng]
  activeCity.value = city.name
  mapRef.value?.setCenter(city.lat, city.lng, city.zoom)
}

function switchTile(key) {
  activeTile.value = key
  mapRef.value?.setTileSource(key)
}

function onReady() {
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
    <aside class="sidebar">
      <section class="panel">
        <h2 class="panel-title">地名搜索</h2>
        <SearchBar @select="onSearchResult" />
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
      <span class="status-coord" v-if="clickInfo">{{ clickInfo }}</span>
      <span class="status-coord" v-else>点击地图获取坐标</span>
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
</style>

<style scoped>
/* ====== 地图全屏 + 控件叠加布局 ====== */
.app {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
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
  background: rgba(26, 26, 46, 0.92);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  color: #e0e0e0;
  border-radius: 10px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.35);
  z-index: 1000;
  transition: box-shadow 0.3s ease;
}

.topbar:hover {
  box-shadow: 0 4px 28px rgba(0,0,0,0.45);
}

.topbar-icon {
  display: flex;
  align-items: center;
  color: #e94560;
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
  background: linear-gradient(135deg, #e0e0e0, #e94560);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.topbar-divider {
  width: 1px;
  height: 18px;
  background: rgba(255,255,255,0.15);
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
  color: #999;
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
  background: rgba(255,255,255,0.06);
  border-radius: 6px;
  opacity: 0;
  transition: opacity 0.25s ease;
}

.topbar-nav button:hover::before {
  opacity: 1;
}

.topbar-nav button:hover {
  color: #fff;
  transform: translateY(-1px);
}

.topbar-nav button:active {
  transform: translateY(0) scale(0.97);
}

.topbar-nav button.active {
  background: #0f3460;
  color: #e94560;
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
  background: #e94560;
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
  border-left: 1px solid rgba(255,255,255,0.12);
  margin-left: 4px;
}

.tb-btn {
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: #999;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.tb-btn:hover {
  background: rgba(255,255,255,0.1);
  color: #fff;
  transform: scale(1.1);
}

.tb-btn:active {
  transform: scale(0.93);
  background: rgba(255,255,255,0.15);
}

/* ====== 侧边栏：浮动叠加 ====== */
.sidebar {
  position: absolute;
  top: 56px;
  left: 10px;
  width: 180px;
  background: rgba(255, 255, 255, 0.93);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-radius: 10px;
  box-shadow: 0 2px 14px rgba(0,0,0,0.12);
  overflow-y: auto;
  padding: 10px;
  z-index: 999;
  max-height: calc(100vh - 80px);
  transition: box-shadow 0.3s ease, transform 0.3s ease;
}

.sidebar:hover {
  box-shadow: 0 4px 20px rgba(0,0,0,0.18);
}

.panel {
  margin-bottom: 12px;
}

.panel-title {
  font-size: 12px;
  font-weight: 600;
  color: #495057;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 6px;
  padding-bottom: 3px;
  border-bottom: 1px solid #dee2e6;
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
  border: 1px solid #ced4da;
  border-radius: 4px;
  background: #fff;
  color: #495057;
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
  background: linear-gradient(135deg, #0f3460, #e94560);
  opacity: 0;
  transition: opacity 0.25s ease;
  z-index: 0;
}

.tile-btn:hover {
  border-color: #adb5bd;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.tile-btn:active {
  transform: translateY(0) scale(0.96);
}

.tile-btn.active {
  background: #0f3460;
  color: #e94560;
  border-color: #0f3460;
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
  color: #495057;
}

.legend-symbol {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  flex-shrink: 0;
}

/* ====== 状态栏：浮动叠加 ====== */
.statusbar {
  position: absolute;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 3px 14px;
  height: 22px;
  background: rgba(26, 26, 46, 0.85);
  backdrop-filter: blur(8px);
  border-radius: 6px;
  color: #aaa;
  font-size: 11px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
  z-index: 1000;
  white-space: nowrap;
}

.status-coord {
  font-family: 'Consolas', 'Courier New', monospace;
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
  background: rgba(255,255,255,0.92);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-radius: 10px;
  box-shadow: 0 2px 14px rgba(0,0,0,0.15);
  z-index: 999;
  overflow: hidden;
  transition: box-shadow 0.3s ease;
}

.zoom-control:hover {
  box-shadow: 0 4px 20px rgba(0,0,0,0.22);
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
  color: #495057;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  white-space: nowrap;
}

.zoom-btn:hover {
  background: rgba(15, 52, 96, 0.08);
  color: #0f3460;
}

.zoom-btn:active {
  transform: scale(0.96);
  background: rgba(15, 52, 96, 0.15);
  transition: transform 0.08s ease;
}

.zoom-label {
  font-size: 12px;
  font-weight: 500;
}

.zoom-divider {
  height: 1px;
  background: #dee2e6;
  margin: 0 auto;
  width: calc(100% - 20px);
}
</style>