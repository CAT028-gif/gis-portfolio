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
  tileUrl: {
    type: String,
    default: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  },
  attribution: {
    type: String,
    default: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  },
})

const emit = defineEmits(['ready', 'click'])
const mapContainer = ref(null)

let map = null
let tileLayer = null

onMounted(() => {
  map = L.map(mapContainer.value, {
    center: props.center,
    zoom: props.zoom,
    minZoom: props.minZoom,
    maxZoom: props.maxZoom,
    zoomControl: true,
  })

  tileLayer = L.tileLayer(props.tileUrl, {
    attribution: props.attribution,
    maxZoom: props.maxZoom,
  }).addTo(map)

  map.on('click', (e) => emit('click', e))
  emit('ready', map)

  // 确保容器尺寸变化后瓦片正确渲染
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

defineExpose({ setCenter, addMarker, addCircle, fitBounds, getMap })

watch(
  () => props.center,
  (val) => map?.setView(val, props.zoom),
  { deep: true }
)

watch(
  () => props.zoom,
  (val) => map?.setZoom(val)
)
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