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

// -- 内置瓦片源 --
const TILE_SOURCES = {
  osm: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  },
  topo: {
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://opentopomap.org">OpenTopoMap</a>',
  },
  gray: {
    url: 'https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png',
    attribution: '<a href="https://github.com/cyclosm/cyclosm-cartocss-style">CyclOSM</a>',
  },
}

const props = defineProps({
  center: { type: Array, default: () => [39.9042, 116.4074] },
  zoom: { type: Number, default: 13 },
  minZoom: { type: Number, default: 3 },
  maxZoom: { type: Number, default: 18 },
  showScale: { type: Boolean, default: false },
  tileSource: {
    type: String,
    default: 'osm',
    validator: (v) => Object.keys(TILE_SOURCES).includes(v),
  },
})

const emit = defineEmits(['ready', 'click'])
const mapContainer = ref(null)

let map = null
let tileLayer = null
let scaleControl = null

onMounted(() => {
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

  map.on('click', (e) => emit('click', e))
  emit('ready', map)

  window.addEventListener('resize', onResize)
})

function onResize() {
  map?.invalidateSize()
}

onUnmounted(() => {
  window.removeEventListener('resize', onResize)
  if (map) {
    map.remove()
    map = null
  }
})

// -- 瓦片源切换 --
function setTileSource(name) {
  if (!map) return
  const src = TILE_SOURCES[name] || TILE_SOURCES.osm
  tileLayer?.remove()
  tileLayer = L.tileLayer(src.url, { attribution: src.attribution, maxZoom: props.maxZoom }).addTo(map)
}

function getTileSources() {
  return Object.keys(TILE_SOURCES)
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

defineExpose({
  setCenter, addMarker, addCircle, fitBounds, getMap,
  setTileSource, getTileSources,
})

watch(() => props.center, (v) => map?.setView(v, props.zoom), { deep: true })
watch(() => props.zoom, (v) => map?.setZoom(v))
watch(() => props.tileSource, setTileSource)
</script>

<template>
  <div ref="mapContainer" class="leaflet-map"></div>
</template>

<style scoped>
.leaflet-map {
  width: 100%;
  height: 100%;
}
</style>