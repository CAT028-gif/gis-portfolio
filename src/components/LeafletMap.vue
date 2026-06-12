<script>
const TILE_SOURCES = {
  osm: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  },
  dark: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://carto.com/">CARTO</a>',
  },
  topo: {
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://opentopomap.org">OpenTopoMap</a>',
  },
  gray: {
    url: 'https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png',
    attribution: '<a href="https://github.com/cyclosm/cyclosm-cartocss-style">CyclOSM</a>',
  },
  gaode: {
    url: 'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
    attribution: '&copy; 高德地图',
    subdomains: ['1', '2', '3', '4'],
    maxZoom: 18,
  },
}
</script>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Fix default marker icon
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

const props = defineProps({
  center: { type: Array, default: () => [39.9042, 116.4074] },
  zoom: { type: Number, default: 13 },
  minZoom: { type: Number, default: 3 },
  maxZoom: { type: Number, default: 18 },
  showScale: { type: Boolean, default: false },
  cursor:       { type: String, default: '' },
  tileSource: {
    type: String,
    default: 'osm',
    validator: (v) => Object.keys(TILE_SOURCES).includes(v),
  },
})

const emit = defineEmits(['ready', 'click', 'error'])
const mapContainer = ref(null)

// -- 状态 --
const loading = ref(true)
const error = ref(null)
let map = null
let tileLayer = null
let scaleControl = null
let tileLoadTimer = null
let tilesLoaded = 0
let geoJSONLayer = null

onMounted(() => {
  try {
    map = L.map(mapContainer.value, {
      center: props.center,
      zoom: props.zoom,
      minZoom: props.minZoom,
      maxZoom: props.maxZoom,
      zoomControl: true,
    })

    setTileSource(props.tileSource)

    if (props.showScale) {
      scaleControl = L.control.scale({ metric: true, imperial: false }).addTo(map)
    }

    // 监听瓦片加载完成
    map.on('click', (e) => emit('click', e))
    map.on('tileload', () => { tilesLoaded++; loading.value = false })
    map.on('load', () => {
      clearTimeout(tileLoadTimer)
      loading.value = false
    })
    map.on('tileerror', onTileError)

    // 超时兜底：12 秒后若零瓦片加载则报错
    tileLoadTimer = setTimeout(() => {
      if (tilesLoaded === 0) {
        loading.value = false
        error.value = '地图瓦片加载超时，请检查网络连接'
      }
    }, 12000)

    emit('ready', map)
    window.addEventListener('resize', onResize)
  } catch (e) {
    error.value = `地图初始化失败: ${e.message}`
    loading.value = false
    emit('error', e)
  }
})

function onResize() {
  map?.invalidateSize()
}

function onTileError(e) {
  console.warn('Tile load error:', e.tile?.src)
  if (tilesLoaded === 0) {
    error.value = '部分瓦片加载失败，可尝试切换其他地图源'
  }
}

onUnmounted(() => {
  clearTimeout(tileLoadTimer)
  window.removeEventListener('resize', onResize)
  if (map) {
    map.remove()
    map = null
  }
})

// -- 瓦片源切换 --
function setTileSource(name) {
  if (!map) return
  error.value = null
  const src = TILE_SOURCES[name] || TILE_SOURCES.osm
  const { url, attribution, subdomains, maxZoom: srcMaxZoom } = src
  tileLayer?.remove()
  tileLayer = L.tileLayer(url, {
    attribution,
    maxZoom: srcMaxZoom || props.maxZoom,
    ...(subdomains ? { subdomains } : {}),
  }).addTo(map)
}

function getTileSources() {
  return Object.keys(TILE_SOURCES)
}

function dismissError() {
  error.value = null
}

// -- Exposed methods --
function setCenter(lat, lng, zoom) {
  map?.setView([lat, lng], zoom ?? map.getZoom())
}

function addMarker(lat, lng, opts = {}) {
  return L.marker([lat, lng], opts).addTo(map)
}

function addCircle(lat, lng, radius, opts = {}) {
  return L.circle([lat, lng], { radius, ...opts }).addTo(map)
}

function fitBounds(bounds, options = {}) {
  map?.fitBounds(bounds, options)
}

function getMap() {
  return map
}

async function locateMe() {
  if (!map) return
  if (!navigator.geolocation) {
    error.value = '浏览器不支持地理定位'
    return
  }
  try {
    const pos = await new Promise((resolve, reject) =>
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      })
    )
    const { latitude, longitude } = pos.coords
    map.setView([latitude, longitude], 15)
    L.marker([latitude, longitude])
      .bindPopup('<b>当前位置</b>')
      .addTo(map)
      .openPopup()
  } catch (e) {
    error.value = `定位失败: ${e.message}`
  }
}

function loadGeoJSON(data) {
  if (!map) return
  clearGeoJSON()
  geoJSONLayer = L.geoJSON(data, {
    style: {
      color: '#e94560',
      weight: 2,
      fillColor: '#e94560',
      fillOpacity: 0.15,
    },
    pointToLayer: (feature, latlng) => {
      return L.circleMarker(latlng, {
        radius: 6,
        color: '#e94560',
        fillColor: '#e94560',
        fillOpacity: 0.6,
        weight: 2,
      })
    },
    onEachFeature: (feature, layer) => {
      if (feature.properties) {
        const props = Object.entries(feature.properties)
          .slice(0, 5)
          .map(([k, v]) => `<b>${k}:</b> ${v}`)
          .join('<br/>')
        layer.bindPopup(props || feature.geometry?.type)
      }
    },
  }).addTo(map)
  map.fitBounds(geoJSONLayer.getBounds(), { padding: [30, 30] })
}

function clearGeoJSON() {
  geoJSONLayer?.remove()
  geoJSONLayer = null
}

defineExpose({
  setCenter, addMarker, addCircle, fitBounds, getMap,
  setTileSource, getTileSources, locateMe,
  loadGeoJSON, clearGeoJSON,
})

watch(() => props.center, (v) => map?.setView(v, props.zoom), { deep: true })
watch(() => props.zoom, (v) => map?.setZoom(v))
watch(() => props.tileSource, setTileSource)
watch(() => props.cursor, (v) => {
  if (v && map) map.getContainer().style.cursor = v
})
</script>

<template>
  <div class="map-shell">
    <div v-if="loading" class="map-overlay">
      <div class="spinner"></div>
      <span>地图加载中...</span>
    </div>
    <div v-if="error && !loading" class="map-banner">
      <span>{{ error }}</span>
      <button class="map-banner-close" @click="dismissError">&times;</button>
    </div>
    <div ref="mapContainer" class="leaflet-map"></div>
  </div>
</template>

<style scoped>
.map-shell {
  position: relative;
  width: 100%;
  height: 100%;
}

.leaflet-map {
  width: 100%;
  height: 100%;
}

/* 瓦片加载失败时仍显示深色背景，而非空白 */
.leaflet-map :deep(.leaflet-container) {
  background: #1a1a2e;
}

.map-overlay {
  position: absolute;
  inset: 0;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  background: rgba(255, 255, 255, 0.92);
  color: #555;
  font-size: 14px;
}

.spinner {
  width: 32px;
  height: 32px;
  border: 3px solid #e0e0e0;
  border-top-color: #2c3e50;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.map-banner {
  position: absolute;
  top: 10px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1001;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 12px 6px 16px;
  background: rgba(231, 76, 60, 0.92);
  color: #fff;
  font-size: 13px;
  border-radius: 6px;
  pointer-events: auto;
}

.map-banner-close {
  width: 20px;
  height: 20px;
  border: none;
  border-radius: 50%;
  background: rgba(255,255,255,0.2);
  color: #fff;
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s;
}

.map-banner-close:hover {
  background: rgba(255,255,255,0.35);
}
</style>