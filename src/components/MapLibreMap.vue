<template>
  <div class="maplibre-wrap">
    <div ref="mapContainer" class="maplibre-container"></div>
    <!-- 加载状态 -->
    <div v-if="loading" class="ml-loading">
      <div class="ml-loading-spinner"></div>
      <span>矢量瓦片加载中...</span>
    </div>
    <!-- 加载失败 -->
    <div v-if="error" class="ml-error">
      <span>⚠ {{ error }}</span>
      <button @click="retry">重试</button>
    </div>
    <!-- 瓦片源切换 -->
    <div class="ml-style-switch">
      <select v-model="currentStyle" @change="onStyleChange">
        <option v-for="s in styleOptions" :key="s.key" :value="s.key">
          {{ s.label }}
        </option>
      </select>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'

// ========== 瓦片源 Style JSON 配置 ==========
const styleOptions = [
  { key: 'liberty',   label: 'OpenFreeMap Liberty',   url: 'https://tiles.openfreemap.org/styles/liberty' },
  { key: 'bright',    label: 'OpenFreeMap Bright',    url: 'https://tiles.openfreemap.org/styles/bright' },
  { key: 'positron',  label: 'OpenFreeMap Positron',  url: 'https://tiles.openfreemap.org/styles/positron' },
  // 可扩展更多矢量瓦片源
]

const props = defineProps({
  styleKey: { type: String, default: 'liberty' },
  center: { type: Array, default: () => [116.4074, 39.9042] },
  zoom: { type: Number, default: 5 },
})

const emit = defineEmits(['style-changed', 'load', 'error', 'click'])

const mapContainer = ref(null)
const map = ref(null)
const loading = ref(true)
const error = ref('')
const currentStyle = ref(props.styleKey)

// ========== 生命周期 ==========
onMounted(async () => {
  await nextTick()
  initMap()
})

onUnmounted(() => {
  if (map.value) {
    map.value.remove()
    map.value = null
  }
})

// ========== 初始化 ==========
function initMap() {
  if (!mapContainer.value) return
  try {
    loading.value = true
    error.value = ''

    const styleUrl = getStyleUrl(currentStyle.value)
    if (!styleUrl) {
      error.value = '无效的瓦片源配置'
      loading.value = false
      return
    }

    map.value = new maplibregl.Map({
      container: mapContainer.value,
      style: styleUrl,
      center: props.center,
      zoom: props.zoom,
      attributionControl: true,
    })

    // 地图控件
    map.value.addControl(new maplibregl.NavigationControl(), 'top-right')
    map.value.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left')

    // 加载完成
    map.value.on('load', () => {
      loading.value = false
      emit('load', map.value)
    })

    // 加载失败
    map.value.on('error', (e) => {
      console.warn('[MapLibre]', e.error?.message || e)
      if (e.error?.status === 404 || e.error?.status === 403) {
        error.value = `瓦片加载失败 (${e.error.status})`
        loading.value = false
      }
    })

    // 地图点击
    map.value.on('click', (e) => {
      emit('click', e)
    })

    // 样式加载失败
    map.value.on('style.load', () => {
      // 确保样式加载成功后再隐藏 loading
      if (map.value && map.value.isStyleLoaded()) {
        loading.value = false
      }
    })

    // 兜底：10 秒后强制关闭 loading
    setTimeout(() => {
      if (loading.value) {
        loading.value = false
        if (!map.value || !map.value.isStyleLoaded()) {
          error.value = '瓦片加载超时，请检查网络或切换底图'
        }
      }
    }, 10000)
  } catch (e) {
    error.value = e.message || '初始化失败'
    loading.value = false
    console.error('[MapLibre] init error:', e)
  }
}

// ========== 切换样式 ==========
function onStyleChange() {
  const url = getStyleUrl(currentStyle.value)
  if (!url || !map.value) return
  loading.value = true
  error.value = ''
  // 切换风格时清空所有用户添加的图层（新 style 不保留旧 source）
  managedLayers.length = 0
  map.value.setStyle(url)
  emit('style-changed', currentStyle.value)
}

function getStyleUrl(key) {
  const opt = styleOptions.find((s) => s.key === key)
  return opt ? opt.url : null
}

// ========== 重试 ==========
function retry() {
  error.value = ''
  loading.value = true
  if (map.value) {
    const url = getStyleUrl(currentStyle.value)
    if (url) map.value.setStyle(url)
  } else {
    initMap()
  }
  // 兜底
  setTimeout(() => {
    if (loading.value) {
      loading.value = false
      error.value = '加载超时'
    }
  }, 10000)
}

// ========== 公开方法 ==========
function getMap() { return map.value }
function setCenter(lng, lat, zoomVal) {
  if (!map.value) return
  map.value.flyTo({ center: [lng, lat], zoom: zoomVal || props.zoom })
}
function getCenter() {
  if (!map.value) return null
  const c = map.value.getCenter()
  return { lng: c.lng, lat: c.lat, zoom: map.value.getZoom() }
}
function getStyleOptions() { return styleOptions }

// ========== GeoJSON Source / Layer 管理 ==========
const managedLayers = []  // [{ sourceId, layerIds: [] }]

/** 添加 GeoJSON Source */
function addGeoJSONSource(id, data) {
  if (!map.value) return false
  try {
    if (map.value.getSource(id)) {
      map.value.removeSource(id)
    }
    map.value.addSource(id, { type: 'geojson', data })
    return true
  } catch (e) {
    console.error('[MapLibre] addSource error:', e)
    return false
  }
}

/** 添加带数据驱动样式的图层 */
function addGeoJSONLayer(id, sourceId, opts = {}) {
  if (!map.value || !map.value.getSource(sourceId)) return false
  if (map.value.getLayer(id)) return false

  const {
    type = 'fill',
    paint = {},
    layout = {},
    filter = null,
    beforeId = undefined,
  } = opts

  try {
    const layer = { id, source: sourceId, type, paint, layout }
    if (filter) layer.filter = filter
    map.value.addLayer(layer, beforeId)

    // 记录管理
    let entry = managedLayers.find((e) => e.sourceId === sourceId)
    if (!entry) {
      entry = { sourceId, layerIds: [] }
      managedLayers.push(entry)
    }
    if (!entry.layerIds.includes(id)) entry.layerIds.push(id)
    return true
  } catch (e) {
    console.error('[MapLibre] addLayer error:', e)
    return false
  }
}

/** 移除 GeoJSON Source 及其所有关联图层 */
function removeGeoJSONSource(sourceId) {
  if (!map.value) return
  const entry = managedLayers.find((e) => e.sourceId === sourceId)
  if (entry) {
    entry.layerIds.forEach((id) => {
      if (map.value.getLayer(id)) map.value.removeLayer(id)
    })
    managedLayers.splice(managedLayers.indexOf(entry), 1)
  }
  if (map.value.getSource(sourceId)) map.value.removeSource(sourceId)
}

/** 清空所有用户添加的 GeoJSON 图层 */
function clearAllGeoJSON() {
  if (!map.value) return
  // 倒序删除图层
  const allIds = []
  managedLayers.forEach((e) => allIds.push(...e.layerIds))
  allIds.reverse().forEach((id) => {
    if (map.value.getLayer(id)) map.value.removeLayer(id)
  })
  managedLayers.forEach((e) => {
    if (map.value.getSource(e.sourceId)) map.value.removeSource(e.sourceId)
  })
  managedLayers.length = 0
}

/** 切换图层可见性 */
function setLayerVisibility(id, visible) {
  if (!map.value || !map.value.getLayer(id)) return
  map.value.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none')
}

// ========== 数据驱动表达式构建 ==========

/**
 * 构建分类配色表达式 — ['match', ['get', prop], a, colorA, b, colorB, default]
 */
function buildColorMatchExpr(property, colorMap, defaultColor = '#cccccc') {
  const expr = ['match', ['get', property]]
  for (const [key, color] of Object.entries(colorMap)) {
    expr.push(key, color)
  }
  expr.push(defaultColor)
  return expr
}

/**
 * 构建顺序色带表达式 — ['step', ['get', prop], color0, t1, color1, t2, color2, ...]
 */
function buildColorStepExpr(property, stops, defaultColor = '#f0f0f0') {
  const expr = ['step', ['get', property]]
  // stops: [{ threshold, color }] 已按阈值升序
  expr.push(defaultColor)
  for (const s of stops) {
    expr.push(s.threshold, s.color)
  }
  return expr
}

/**
 * 构建比例符号半径表达式 — ['interpolate', ['linear'], ['get', prop], min, rMin, max, rMax]
 */
function buildRadiusInterpExpr(property, minVal, maxVal, rMin = 4, rMax = 40) {
  return ['interpolate', ['linear'], ['get', property], minVal, rMin, maxVal, rMax]
}

/**
 * 快速创建填充区划图层 + 描边
 */
function addChoroplethLayer(sourceId, property, colorStops, opts = {}) {
  const fillId = opts.fillId || `${sourceId}-fill`
  const lineId = opts.lineId || `${sourceId}-line`

  const fillColor = opts.fillColors
    ? buildColorStepExpr(property, colorStops, opts.fillColors[0])
    : (opts.fillColor || '#3388ff')

  addGeoJSONLayer(fillId, sourceId, {
    type: 'fill',
    paint: {
      'fill-color': fillColor,
      'fill-opacity': opts.fillOpacity ?? 0.7,
    },
  })
  addGeoJSONLayer(lineId, sourceId, {
    type: 'line',
    paint: {
      'line-color': opts.lineColor || '#ffffff',
      'line-width': opts.lineWidth ?? 1.5,
      'line-opacity': opts.lineOpacity ?? 0.8,
    },
  })
  return { fillId, lineId }
}

/**
 * 快速创建比例符号图层（圆）
 */
function addCircleLayer(sourceId, property, minVal, maxVal, opts = {}) {
  const id = opts.id || `${sourceId}-circle`
  const color = opts.color || '#e74c3c'

  addGeoJSONLayer(id, sourceId, {
    type: 'circle',
    paint: {
      'circle-radius': buildRadiusInterpExpr(property, minVal, maxVal, opts.rMin || 4, opts.rMax || 40),
      'circle-color': color,
      'circle-opacity': opts.fillOpacity ?? 0.65,
      'circle-stroke-color': opts.strokeColor || '#fff',
      'circle-stroke-width': opts.strokeWidth ?? 1.5,
    },
  })
  return id
}

/** 获取当前管理的图层信息 */
function getManagedLayerInfo() {
  return managedLayers.map((e) => ({
    sourceId: e.sourceId,
    layers: e.layerIds.map((id) => ({
      id,
      visible: map.value ? map.value.getLayoutProperty(id, 'visibility') !== 'none' : true,
    })),
  }))
}

// ========== 3D 建筑拉伸 (fill-extrusion) ==========
let buildingSourceId = null
let buildingLayerId = null
let buildingActive = false

/**
 * 添加 3D 建筑拉伸图层
 * @param {GeoJSON} data - 建筑 Polygon 要素 (properties.height 控制高度)
 * @param {Object} opts
 *   - heightProp: 高度属性名 (默认 'height')
 *   - color: 填充颜色 (默认 '#aaa')
 *   - opacity: 透明度 (默认 0.85)
 *   - baseHeight: 基准高度 (默认 0)
 *   - sourceId: 自定义 source id
 *   - layerId: 自定义 layer id
 */
function addBuildingExtrusion(data, opts = {}) {
  if (!map.value) return false
  removeBuildingExtrusion()

  const {
    heightProp = 'height',
    color = '#aaa',
    opacity = 0.85,
    baseHeight = 0,
    sourceId = 'buildings-3d',
    layerId = 'buildings-3d-layer',
  } = opts

  buildingSourceId = sourceId
  buildingLayerId = layerId

  // 添加 GeoJSON 数据源
  try {
    if (map.value.getSource(sourceId)) map.value.removeSource(sourceId)
    map.value.addSource(sourceId, { type: 'geojson', data })
  } catch (e) {
    console.error('[MapLibre] addSource error:', e)
    return false
  }

  // 添加 fill-extrusion 图层
  try {
    map.value.addLayer({
      id: layerId,
      source: sourceId,
      type: 'fill-extrusion',
      paint: {
        'fill-extrusion-color': [
          'interpolate', ['linear'],
          ['get', heightProp],
          0, '#f0f0f0',
          10, '#d9d9d9',
          30, color,
          60, '#4a4a4a',
          100, '#2a2a2a',
        ],
        'fill-extrusion-height': ['get', heightProp],
        'fill-extrusion-base': baseHeight,
        'fill-extrusion-opacity': opacity,
        'fill-extrusion-vertical-gradient': true,
      },
    })
  } catch (e) {
    console.error('[MapLibre] addLayer error:', e)
    return false
  }

  buildingActive = true
  return true
}

/** 移除 3D 建筑拉伸 */
function removeBuildingExtrusion() {
  if (!map.value) return
  try {
    if (buildingLayerId && map.value.getLayer(buildingLayerId)) {
      map.value.removeLayer(buildingLayerId)
    }
    if (buildingSourceId && map.value.getSource(buildingSourceId)) {
      map.value.removeSource(buildingSourceId)
    }
  } catch (e) {
    console.error('[MapLibre] removeBuildingExtrusion error:', e)
  }
  buildingSourceId = null
  buildingLayerId = null
  buildingActive = false
}

/** 设置俯仰角 (0-60) */
function setPitch(degrees) {
  if (!map.value) return
  map.value.setPitch(Math.min(60, Math.max(0, degrees)))
}

/** 获取当前俯仰角 */
function getPitch() {
  return map.value ? map.value.getPitch() : 0
}

/** 获取建筑拉伸状态 */
function getBuildingExtrusionState() {
  return { active: buildingActive, sourceId: buildingSourceId, layerId: buildingLayerId }
}

/** 更新建筑颜色 */
function updateBuildingColor(color) {
  if (!map.value || !buildingLayerId || !map.value.getLayer(buildingLayerId)) return
  // 重新生成颜色插值表达式
  map.value.setPaintProperty(buildingLayerId, 'fill-extrusion-color', [
    'interpolate', ['linear'],
    ['get', 'height'],
    0, '#f0f0f0',
    10, '#d9d9d9',
    30, color,
    60, '#4a4a4a',
    100, '#2a2a2a',
  ])
}

/** 更新建筑透明度 */
function updateBuildingOpacity(opacity) {
  if (!map.value || !buildingLayerId || !map.value.getLayer(buildingLayerId)) return
  map.value.setPaintProperty(buildingLayerId, 'fill-extrusion-opacity', opacity)
}

defineExpose({
  getMap, setCenter, getCenter, getStyleOptions, currentStyle, retry,
  addGeoJSONSource, addGeoJSONLayer, removeGeoJSONSource, clearAllGeoJSON, setLayerVisibility,
  buildColorMatchExpr, buildColorStepExpr, buildRadiusInterpExpr,
  addChoroplethLayer, addCircleLayer, getManagedLayerInfo,
  addBuildingExtrusion, removeBuildingExtrusion, getBuildingExtrusionState,
  setPitch, getPitch, updateBuildingColor, updateBuildingOpacity,
})
</script>

<style scoped>
.maplibre-wrap {
  position: relative;
  width: 100%;
  height: 100%;
}
.maplibre-container {
  width: 100%;
  height: 100%;
}
:deep(.maplibregl-ctrl-top-right) {
  top: 10px !important;
  right: 10px !important;
}
:deep(.maplibregl-ctrl-group) {
  border-radius: 4px !important;
  box-shadow: 0 2px 8px rgba(0,0,0,0.15) !important;
}

/* 加载状态 */
.ml-loading {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  background: rgba(255,255,255,0.9);
  padding: 16px 24px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.1);
  font-size: 13px;
  color: #555;
  z-index: 10;
}
.ml-loading-spinner {
  width: 28px;
  height: 28px;
  border: 3px solid #e0e0e0;
  border-top-color: #4264fb;
  border-radius: 50%;
  animation: ml-spin 0.8s linear infinite;
}
@keyframes ml-spin { to { transform: rotate(360deg) } }

/* 错误状态 */
.ml-error {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  background: rgba(255,255,255,0.95);
  padding: 16px 24px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.1);
  font-size: 13px;
  color: #e74c3c;
  z-index: 10;
}
.ml-error button {
  padding: 4px 16px;
  border: 1px solid #e74c3c;
  border-radius: 4px;
  background: #fff;
  color: #e74c3c;
  cursor: pointer;
  font-size: 12px;
}
.ml-error button:hover {
  background: #e74c3c;
  color: #fff;
}

/* 瓦片源切换 */
.ml-style-switch {
  position: absolute;
  top: 10px;
  left: 10px;
  z-index: 10;
}
.ml-style-switch select {
  padding: 5px 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  background: rgba(255,255,255,0.95);
  font-size: 12px;
  color: #333;
  box-shadow: 0 2px 6px rgba(0,0,0,0.1);
  cursor: pointer;
  outline: none;
}
.ml-style-switch select:hover {
  border-color: #4264fb;
}
</style>