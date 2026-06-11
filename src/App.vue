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
  gap: 8px;
  padding: 0 12px;
  height: 32px;
  background: rgba(26, 26, 46, 0.9);
  backdrop-filter: blur(8px);
  color: #e0e0e0;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.3);
  z-index: 1000;
}

.topbar-title {
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.3px;
  white-space: nowrap;
  margin-right: 4px;
}

.topbar-nav {
  display: flex;
  gap: 2px;
}

.topbar-nav button {
  padding: 3px 10px;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: #aaa;
  font-size: 12px;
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
  width: 28px;
  height: 28px;
  border: 1px solid rgba(255,255,255,0.2);
  border-radius: 50%;
  background: rgba(255,255,255,0.06);
  color: #ccc;
  cursor: pointer;
  font-size: 14px;
  line-height: 1;
  transition: all 0.2s;
}

.btn-locate:hover {
  background: rgba(255,255,255,0.15);
  color: #fff;
}

/* ====== 侧边栏：浮动叠加 ====== */
.sidebar {
  position: absolute;
  top: 56px;
  left: 10px;
  width: 180px;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(8px);
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.15);
  overflow-y: auto;
  padding: 10px;
  z-index: 999;
  max-height: calc(100vh - 80px);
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
  padding: 6px 0;
  border: 1px solid #ced4da;
  border-radius: 4px;
  background: #fff;
  color: #495057;
  font-size: 12px;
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
</style>