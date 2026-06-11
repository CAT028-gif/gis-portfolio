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
  { key: 'osm', label: '标准' },
  { key: 'dark', label: '暗色' },
  { key: 'topo', label: '地形' },
  { key: 'gray', label: '简约' },
]

const mapRef = ref(null)
const clickInfo = ref('')
const currentPos = ref([cities[0].lat, cities[0].lng])
const activeCity = ref(cities[0].name)
const activeTile = ref('osm')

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
  map.addMarker(39.9042, 116.4074).bindPopup('<b>北京</b><br/>首都').openPopup()
  map.addMarker(39.915, 116.404).bindPopup('故宫')
  map.addCircle(39.92, 116.39, 800, {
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
    <header class="toolbar">
      <h1>Leaflet 地图</h1>
      <SearchBar @select="onSearchResult" />
      <div class="controls">
        <button
          v-for="city in cities"
          :key="city.name"
          :class="{ active: activeCity === city.name }"
          @click="switchCity(city)"
        >
          {{ city.name }}
        </button>
      </div>
      <div class="controls">
        <button
          v-for="t in tileOptions"
          :key="t.key"
          :class="{ active: activeTile === t.key }"
          @click="switchTile(t.key)"
        >
          {{ t.label }}
        </button>
      </div>
      <span class="click-info" v-if="clickInfo">{{ clickInfo }}</span>
      <button class="btn-locate" @click="locateMe" title="当前位置">&#8982;</button>
    </header>
    <LeafletMap
      ref="mapRef"
      class="map-wrapper"
      :center="currentPos"
      :zoom="13"
      :show-scale="true"
      :tile-source="activeTile"
      @ready="onReady"
      @click="onClick"
    />
  </div>
</template>

<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body, #app { height: 100%; }
</style>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  height: 100vh;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  background: #2c3e50;
  color: #fff;
  flex-shrink: 0;
}

.toolbar h1 {
  font-size: 18px;
  white-space: nowrap;
}

.controls {
  display: flex;
  gap: 6px;
}

.controls button {
  padding: 6px 14px;
  border: 1px solid rgba(255,255,255,0.3);
  border-radius: 4px;
  background: rgba(255,255,255,0.1);
  color: #fff;
  cursor: pointer;
  font-size: 13px;
  transition: background 0.2s;
}

.controls button:hover {
  background: rgba(255,255,255,0.25);
}

.controls button.active {
  background: rgba(255,255,255,0.35);
  border-color: rgba(255,255,255,0.6);
}

.map-wrapper {
  flex: 1;
  min-height: 0;
}

.click-info {
  margin-left: auto;
  font-size: 13px;
  opacity: 0.85;
}

.btn-locate {
  padding: 6px 12px;
  border: 1px solid rgba(255,255,255,0.3);
  border-radius: 50%;
  background: rgba(255,255,255,0.1);
  color: #fff;
  cursor: pointer;
  font-size: 16px;
  line-height: 1;
  transition: background 0.2s;
}

.btn-locate:hover {
  background: rgba(255,255,255,0.25);
}
</style>