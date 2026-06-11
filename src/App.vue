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
</script>

<template>
  <div class="app">
    <!-- ====== 顶栏 ====== -->
    <header class="topbar">
      <h1 class="topbar-title">GIS Map Viewer</h1>
      <nav class="topbar-nav">
        <button
          v-for="city in cities"
          :key="city.name"
          :class="{ active: activeCity === city.name }"
          @click="switchCity(city)"
        >
          {{ city.name }}
        </button>
      </nav>
      <div class="topbar-spacer" />
      <button class="btn-locate" @click="locateMe" title="当前位置">&#8982;</button>
    </header>

    <!-- ====== 主体区域：侧边栏 + 地图 ====== -->
    <div class="main-area">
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
    </div>

    <!-- ====== 状态栏 ====== -->
    <footer class="statusbar">
      <span class="status-coord" v-if="clickInfo">{{ clickInfo }}</span>
      <span class="status-coord" v-else>点击地图获取坐标</span>
      <span class="status-copyright">
        &copy; 2026 GIS Map Viewer | Tile data &copy; OpenStreetMap contributors
      </span>
    </footer>
  </div>
</template>

<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body, #app { height: 100%; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
</style>

<style scoped>
/* ====== 顶层 Grid 布局 ====== */
.app {
  display: grid;
  grid-template-rows: auto 1fr auto;
  height: 100vh;
}

/* ====== 顶栏 ====== */
.topbar {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 0 16px;
  height: 40px;
  background: #1a1a2e;
  color: #e0e0e0;
  border-bottom: 2px solid #16213e;
  z-index: 1000;
}

.topbar-title {
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.5px;
  white-space: nowrap;
}

.topbar-nav {
  display: flex;
  gap: 4px;
}

.topbar-nav button {
  padding: 4px 12px;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: #aaa;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.topbar-nav button:hover {
  background: rgba(255,255,255,0.08);
  color: #fff;
}

.topbar-nav button.active {
  background: #0f3460;
  color: #e94560;
}

.topbar-spacer {
  flex: 1;
}

.btn-locate {
  width: 32px;
  height: 32px;
  border: 1px solid rgba(255,255,255,0.2);
  border-radius: 50%;
  background: rgba(255,255,255,0.06);
  color: #ccc;
  cursor: pointer;
  font-size: 16px;
  line-height: 1;
  transition: all 0.2s;
}

.btn-locate:hover {
  background: rgba(255,255,255,0.15);
  color: #fff;
}

/* ====== 主体区域：Flex 布局 ====== */
.main-area {
  display: flex;
  min-height: 0;
  flex: 1;
}

/* ====== 侧边栏 ====== */
.sidebar {
  width: 200px;
  flex-shrink: 0;
  background: #f8f9fa;
  border-right: 1px solid #dee2e6;
  overflow-y: auto;
  padding: 12px;
}

.panel {
  margin-bottom: 16px;
}

.panel-title {
  font-size: 13px;
  font-weight: 600;
  color: #495057;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 8px;
  padding-bottom: 4px;
  border-bottom: 1px solid #dee2e6;
}

/* 图层切换按钮 */
.tile-list {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.tile-btn {
  padding: 8px 0;
  border: 1px solid #ced4da;
  border-radius: 4px;
  background: #fff;
  color: #495057;
  font-size: 13px;
  cursor: pointer;
  text-align: center;
  transition: all 0.15s;
}

.tile-btn:hover {
  background: #e9ecef;
}

.tile-btn.active {
  background: #0f3460;
  color: #e94560;
  border-color: #0f3460;
}

/* 图例 */
.legend {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #495057;
}

.legend-symbol {
  width: 14px;
  height: 14px;
  border-radius: 3px;
  flex-shrink: 0;
}

/* ====== 地图区 ====== */
.map-container {
  flex: 1;
  min-width: 0;
  min-height: 0;
  position: relative;
}

/* ====== 状态栏 ====== */
.statusbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  height: 24px;
  background: #1a1a2e;
  color: #888;
  font-size: 12px;
  border-top: 1px solid #16213e;
  z-index: 1000;
}

.status-coord {
  font-family: 'Consolas', 'Courier New', monospace;
}

.status-copyright {
  opacity: 0.6;
}
</style>