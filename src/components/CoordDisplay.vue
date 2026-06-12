<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  mapRef: { type: Object, default: null },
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
  const map = props.mapRef?.getMap?.()
  if (map) zoom.value = map.getZoom()
}

let map = null

onMounted(() => {
  map = props.mapRef?.getMap?.()
  if (!map) return

  zoom.value = map.getZoom()
  map.on('mousemove', onMouseMove)
  map.on('zoomend', onZoomEnd)
})

onUnmounted(() => {
  map?.off('mousemove', onMouseMove)
  map?.off('zoomend', onZoomEnd)
})
</script>

<template>
  <div class="cd">
    <div class="cd-item cd-zoom">
      <span class="cd-label">Z</span>
      <span class="cd-val">{{ zoom ?? '--' }}</span>
    </div>
    <div class="cd-item cd-lng">
      <span class="cd-label">经度</span>
      <span class="cd-val">{{ formatDD(lng, false) }}</span>
      <span class="cd-dms">{{ formatDMS(lng, false) }}</span>
    </div>
    <div class="cd-item cd-lat">
      <span class="cd-label">纬度</span>
      <span class="cd-val">{{ formatDD(lat, true) }}</span>
      <span class="cd-dms">{{ formatDMS(lat, true) }}</span>
    </div>
  </div>
</template>

<style scoped>
.cd {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 8px;
  height: 100%;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 11px;
  color: var(--color-text);
}

.cd-item {
  display: flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}

.cd-label {
  color: var(--color-text-muted);
  font-size: 9px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.cd-val {
  color: var(--color-accent);
  font-weight: 600;
  min-width: 90px;
}

.cd-dms {
  color: var(--color-text-muted);
  font-size: 10px;
  min-width: 110px;
}

.cd-zoom .cd-val {
  min-width: 18px;
  font-size: 13px;
  font-weight: 700;
}

/* 响应式 */
@media (max-width: 640px) {
  .cd { gap: 6px; font-size: 10px; }
  .cd-dms { display: none; }
  .cd-val { min-width: 75px; }
}
</style>