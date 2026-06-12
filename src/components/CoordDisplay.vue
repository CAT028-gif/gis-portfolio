<script setup>
import { ref, watch, onUnmounted } from 'vue'

const props = defineProps({
  map: { type: Object, default: null },
})

const lng = ref(null)
const lat = ref(null)
const zoom = ref(null)

/** 格式化坐标：DD°MM'SS" */
function formatDMS(value, isLat) {
  if (value == null) return '--'
  const dir = value >= 0 ? (isLat ? 'N' : 'E') : (isLat ? 'S' : 'W')
  const abs = Math.abs(value)
  const d = Math.floor(abs)
  const m = Math.floor((abs - d) * 60)
  const s = ((abs - d - m / 60) * 3600).toFixed(1)
  return `${d}°${String(m).padStart(2, '0')}′${String(s).padStart(4, '0')}″${dir}`
}

/** 格式化坐标：DD.dddd */
function formatDD(value, isLat) {
  if (value == null) return '--'
  return `${Math.abs(value).toFixed(6)}° ${value >= 0 ? (isLat ? 'N' : 'E') : (isLat ? 'S' : 'W')}`
}

function onMouseMove(e) {
  const { lat: _lat, lng: _lng } = e.latlng
  lat.value = _lat
  lng.value = _lng
}

function onZoomEnd() {
  if (props.map) zoom.value = props.map.getZoom()
}

// -- 监听 map prop，map 就绪后绑定事件 --
let mapRef = null

watch(
  () => props.map,
  (newMap, oldMap) => {
    // 先解绑旧的
    if (oldMap) {
      oldMap.off('mousemove', onMouseMove)
      oldMap.off('zoomend', onZoomEnd)
    }
    // 绑定新的
    if (newMap) {
      mapRef = newMap
      zoom.value = newMap.getZoom()
      newMap.on('mousemove', onMouseMove)
      newMap.on('zoomend', onZoomEnd)
    }
  },
  { immediate: true },
)

onUnmounted(() => {
  if (mapRef) {
    mapRef.off('mousemove', onMouseMove)
    mapRef.off('zoomend', onZoomEnd)
  }
})
</script>

<template>
  <span class="coords">
    <span class="coord-item">Z <strong>{{ zoom ?? '--' }}</strong></span>
    <span class="coord-divider">|</span>
    <span class="coord-item">
      <span class="coord-label">经度</span>
      <strong>{{ formatDD(lng, false) }}</strong>
      <span class="coord-dms">{{ formatDMS(lng, false) }}</span>
    </span>
    <span class="coord-divider">|</span>
    <span class="coord-item">
      <span class="coord-label">纬度</span>
      <strong>{{ formatDD(lat, true) }}</strong>
      <span class="coord-dms">{{ formatDMS(lat, true) }}</span>
    </span>
  </span>
</template>

<style scoped>
.coords {
  display: flex;
  align-items: center;
  gap: 6px;
  font-family: 'Consolas', 'Courier New', monospace;
  font-size: 10px;
  color: var(--color-statusbar-text);
  white-space: nowrap;
}

.coord-item strong {
  font-weight: 600;
  color: var(--color-text);
}

.coord-label {
  margin-right: 3px;
  color: var(--color-text-muted);
}

.coord-dms {
  margin-left: 4px;
  color: var(--color-text-muted);
  font-size: 9px;
}

.coord-divider {
  color: var(--color-text-muted);
  opacity: 0.3;
}

@media (max-width: 768px) {
  .coord-dms {
    display: none;
  }
}
</style>