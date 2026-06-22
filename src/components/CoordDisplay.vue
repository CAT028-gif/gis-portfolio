<script setup>
const props = defineProps({
  lat: { type: Number, default: null },
  lng: { type: Number, default: null },
  zoom: { type: Number, default: null },
})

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
</script>

<template>
  <span class="coords">
    <span class="coord-item">Z <strong>{{ props.zoom ?? '--' }}</strong></span>
    <span class="coord-divider">|</span>
    <span class="coord-item">
      <span class="coord-label">经度</span>
      <strong>{{ formatDD(props.lng, false) }}</strong>
      <span class="coord-dms">{{ formatDMS(props.lng, false) }}</span>
    </span>
    <span class="coord-divider">|</span>
    <span class="coord-item">
      <span class="coord-label">纬度</span>
      <strong>{{ formatDD(props.lat, true) }}</strong>
      <span class="coord-dms">{{ formatDMS(props.lat, true) }}</span>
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