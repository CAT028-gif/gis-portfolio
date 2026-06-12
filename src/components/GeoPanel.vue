<script setup>
import { computed } from 'vue'
import { distance, polylineLength, polygonArea, formatCoord, toDMS, bearing, bearingToDirection } from '../utils/geo.js'

const props = defineProps({
  mode:       { type: String, default: 'distance' },  // 'distance' | 'area'
  points:     { type: Array, default: () => [] },      // [[lat,lng], ...]
})

const emit = defineEmits(['clear', 'removePoint'])

// -- 距离模式 --
const segments = computed(() => {
  if (props.points.length < 2) return []
  const segs = []
  for (let i = 1; i < props.points.length; i++) {
    const d = distance(props.points[i - 1], props.points[i])
    const b = bearing(props.points[i - 1], props.points[i])
    segs.push({ from: i - 1, to: i, d, b, dir: bearingToDirection(b) })
  }
  return segs
})

const totalDistance = computed(() => {
  if (props.points.length < 2) return null
  return polylineLength(props.points)
})

// -- 面积模式 --
const areaResult = computed(() => {
  if (props.points.length < 3) return null
  // geo.js 面积函数接受 [[lng,lat],...] 格式
  const ring = props.points.map(([lat, lng]) => [lng, lat])
  return polygonArea(ring)
})

const perimeter = computed(() => {
  if (props.points.length < 3) return null
  // 闭合周长
  const pts = [...props.points, props.points[0]]
  return polylineLength(pts)
})

// -- 格式化 --
function fmtDist(m) {
  if (m == null) return '--'
  if (m < 1) return `${(m * 100).toFixed(1)} cm`
  if (m < 1000) return `${m.toFixed(1)} m`
  return `${(m / 1000).toFixed(2)} km`
}

function fmtArea(m2) {
  if (m2 == null) return '--'
  if (m2 < 1e6) return `${m2.toFixed(0)} m²`
  return `${(m2 / 1e6).toFixed(3)} km²`
}
</script>

<template>
  <div class="geo-panel">
    <!-- 模式标签 -->
    <div class="geo-mode-badge">
      {{ mode === 'distance' ? '📏 距离测量' : '📐 面积测量' }}
    </div>

    <!-- 点列表 -->
    <div v-if="points.length" class="geo-points">
      <div
        v-for="(p, i) in points"
        :key="i"
        class="geo-point-row"
      >
        <span class="geo-point-idx">{{ i + 1 }}</span>
        <span class="geo-point-coord">{{ formatCoord(p, 'dd') }}</span>
        <button class="geo-point-del" @click="$emit('removePoint', i)" title="删除">×</button>
      </div>
    </div>
    <div v-else class="geo-empty">
      {{ mode === 'distance' ? '点击地图添加测距点' : '点击地图圈定范围' }}
    </div>

    <!-- 距离模式结果 -->
    <template v-if="mode === 'distance' && points.length >= 2">
      <div class="geo-segments">
        <div v-for="s in segments" :key="s.from" class="geo-seg">
          <span class="geo-seg-idx">{{ s.from + 1 }}→{{ s.to + 1 }}</span>
          <span class="geo-seg-dist">{{ fmtDist(s.d) }}</span>
          <span class="geo-seg-dir">{{ s.dir }}</span>
        </div>
      </div>
      <div class="geo-total">
        总距离：<strong>{{ fmtDist(totalDistance) }}</strong>
      </div>
    </template>

    <!-- 面积模式结果 -->
    <template v-if="mode === 'area' && points.length >= 3">
      <div class="geo-result-grid">
        <div class="geo-result-item">
          <span class="geo-result-label">面积</span>
          <span class="geo-result-val">{{ fmtArea(areaResult?.m2) }}</span>
        </div>
        <div class="geo-result-item">
          <span class="geo-result-label">亩</span>
          <span class="geo-result-val">{{ areaResult?.mu?.toFixed(2) ?? '--' }} 亩</span>
        </div>
        <div class="geo-result-item">
          <span class="geo-result-label">公顷</span>
          <span class="geo-result-val">{{ areaResult?.ha?.toFixed(3) ?? '--' }} ha</span>
        </div>
        <div class="geo-result-item">
          <span class="geo-result-label">周长</span>
          <span class="geo-result-val">{{ fmtDist(perimeter) }}</span>
        </div>
      </div>
    </template>

    <!-- 操作按钮 -->
    <div v-if="points.length" class="geo-actions">
      <button class="geo-btn geo-btn-clear" @click="$emit('clear')">清除全部</button>
    </div>
  </div>
</template>

<style scoped>
.geo-panel {
  font-size: 12px;
}

.geo-mode-badge {
  font-size: 11px;
  font-weight: 600;
  color: var(--color-accent);
  margin-bottom: 6px;
}

/* 点列表 */
.geo-points {
  max-height: 120px;
  overflow-y: auto;
  margin-bottom: 4px;
}

.geo-point-row {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 2px 4px;
  border-radius: 3px;
  transition: background 0.15s;
}

.geo-point-row:hover {
  background: var(--color-zoom-hover);
}

.geo-point-idx {
  width: 16px;
  height: 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--color-accent-bg);
  color: var(--color-accent);
  border-radius: 50%;
  font-size: 10px;
  font-weight: 700;
  flex-shrink: 0;
}

.geo-point-coord {
  font-family: 'Consolas', 'Courier New', monospace;
  font-size: 10px;
  color: var(--color-text-muted);
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.geo-point-del {
  width: 16px;
  height: 16px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--color-text-muted);
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s;
}

.geo-point-del:hover {
  background: rgba(231, 76, 60, 0.15);
  color: #e74c3c;
}

.geo-empty {
  color: var(--color-text-muted);
  font-size: 11px;
  font-style: italic;
  padding: 4px 0;
}

/* 距离段 */
.geo-segments {
  margin-top: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.geo-seg {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 2px 0;
  border-bottom: 1px dashed var(--color-border);
}

.geo-seg-idx {
  font-size: 10px;
  color: var(--color-text-muted);
  min-width: 24px;
}

.geo-seg-dist {
  font-weight: 600;
  color: var(--color-accent);
  flex: 1;
}

.geo-seg-dir {
  font-size: 10px;
  color: var(--color-text-muted);
}

.geo-total {
  margin-top: 6px;
  padding: 4px 6px;
  background: var(--color-zoom-hover);
  border-radius: 4px;
  font-size: 12px;
  color: var(--color-text);
}

.geo-total strong {
  color: var(--color-accent);
}

/* 面积结果 */
.geo-result-grid {
  margin-top: 6px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 3px;
}

.geo-result-item {
  display: flex;
  flex-direction: column;
  padding: 4px 6px;
  background: var(--color-zoom-hover);
  border-radius: 4px;
}

.geo-result-label {
  font-size: 10px;
  color: var(--color-text-muted);
}

.geo-result-val {
  font-size: 12px;
  font-weight: 600;
  color: var(--color-accent);
}

/* 操作按钮 */
.geo-actions {
  margin-top: 8px;
  display: flex;
  gap: 4px;
}

.geo-btn {
  padding: 4px 10px;
  border: 1px solid var(--color-border-light);
  border-radius: 4px;
  background: var(--color-tile-btn-bg);
  color: var(--color-tile-btn-text);
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s;
}

.geo-btn:hover {
  background: var(--color-tile-btn-hover);
}

.geo-btn-clear {
  font-size: 11px;
  padding: 3px 8px;
  background: transparent;
  border: 1px dashed var(--color-border-light);
  color: var(--color-text-muted);
}

.geo-btn-clear:hover {
  border-color: #e74c3c;
  color: #e74c3c;
  background: rgba(231, 76, 60, 0.06);
}
</style>