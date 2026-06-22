<template>
  <div class="maplibre-page">
    <!-- 地图区域 -->
    <div class="ml-main">
      <MapLibreMap
        ref="mapRef"
        :style-key="currentStyle"
        :center="[116.4074, 39.9042]"
        :zoom="5"
        @load="onMapLoad"
        @style-changed="onStyleChanged"
        @click="onMapClick"
      />
      <div class="ml-info-bar">
        <span class="ml-info-item">底图: {{ currentStyleLabel }}</span>
        <span class="ml-info-item" v-if="coord">
          经纬度: {{ coord.lng.toFixed(4) }}, {{ coord.lat.toFixed(4) }}
        </span>
        <span class="ml-info-item" v-if="coord">缩放: {{ coord.zoom.toFixed(1) }}x</span>
      </div>
    </div>

    <aside class="ml-sidebar">
      <h2 class="ml-sidebar-title">矢量瓦片底图</h2>

      <!-- 瓦片源 -->
      <section class="ml-section">
        <h3>Style JSON</h3>
        <div class="ml-style-list">
          <label v-for="s in styleOptions" :key="s.key" class="ml-style-item"
            :class="{ active: currentStyle === s.key }">
            <input type="radio" v-model="currentStyle" :value="s.key" @change="onRadioChange" />
            <span class="ml-style-label">{{ s.label }}</span>
            <code class="ml-style-url">{{ s.url }}</code>
          </label>
        </div>
      </section>

      <!-- 快捷定位 -->
      <section class="ml-section">
        <h3>快捷定位</h3>
        <div class="ml-loc-list">
          <button v-for="c in cities" :key="c.name" class="ml-loc-btn" @click="flyTo(c)">{{ c.name }}</button>
        </div>
      </section>

      <!-- ===== GeoJSON 数据加载 ===== -->
      <section class="ml-section">
        <h3>GeoJSON 数据</h3>
        <div class="ml-geojson-btns">
          <button class="ml-gj-btn" @click="loadBeijing">
            北京行政区划
          </button>
          <button class="ml-gj-btn" @click="loadPoints">
            全国城市 (点)
          </button>
          <button class="ml-gj-btn outline" @click="onClearGeoJSON">
            清除
          </button>
        </div>
        <div v-if="gjStatus" class="ml-gj-status">
          <span class="gj-dot" :class="{ active: gjStatus }"></span>
          {{ gjStatus }}
        </div>
      </section>

      <!-- ===== 数据驱动样式 ===== -->
      <section class="ml-section" v-if="gjLoaded">
        <h3>数据驱动样式</h3>

        <!-- 渲染方式 -->
        <div class="ml-dd-row">
          <label class="ml-dd-label">渲染方式</label>
          <select v-model="ddRenderType" class="ml-dd-select">
            <option value="fill">面填充 + 描边</option>
            <option value="circle">圆符号</option>
            <option value="match">分类配色 (match)</option>
          </select>
        </div>

        <!-- 字段选择 -->
        <div class="ml-dd-row" v-if="ddRenderType === 'circle' || ddRenderType === 'fill'">
          <label class="ml-dd-label">映射字段</label>
          <select v-model="ddField" class="ml-dd-select">
            <option value="">— 选择 —</option>
            <option value="population">人口 (万)</option>
            <option value="area_km2">面积 (km²)</option>
            <option value="density">人口密度</option>
            <option value="score">评分</option>
          </select>
        </div>

        <!-- 分类字段 (match) -->
        <div class="ml-dd-row" v-if="ddRenderType === 'match'">
          <label class="ml-dd-label">分类字段</label>
          <select v-model="ddMatchField" class="ml-dd-select">
            <option value="category">类别 (category)</option>
            <option value="name">名称</option>
          </select>
        </div>

        <div class="ml-dd-actions">
          <button class="ml-dd-btn" :disabled="!canApplyDD" @click="applyDataDriven">
            应用样式
          </button>
          <button class="ml-dd-btn outline" :disabled="!ddApplied" @click="resetStyle">
            重置
          </button>
        </div>

        <div v-if="ddApplied" class="ml-dd-status">
          已应用: {{ ddRenderLabel }}
        </div>
      </section>

      <!-- ===== 图层管理 ===== -->
      <section class="ml-section" v-if="layers.length">
        <h3>图层管理</h3>
        <div class="ml-layer-list">
          <div v-for="lyr in layers" :key="lyr.id" class="ml-layer-item">
            <label class="ml-layer-toggle">
              <input type="checkbox" :checked="lyr.visible" @change="toggleLayer(lyr.id, $event.target.checked)" />
              <span class="ml-layer-name">{{ lyr.id }}</span>
            </label>
          </div>
        </div>
      </section>

      <!-- ===== 3D 建筑拉伸 ===== -->
      <section class="ml-section">
        <h3>3D 建筑拉伸</h3>
        <div class="ml-3d-row">
          <button class="ml-3d-btn" :disabled="buildingActive" @click="loadBuildings">
            {{ buildingActive ? '✓ 已加载' : '加载北京建筑' }}
          </button>
          <button class="ml-3d-btn outline" :disabled="!buildingActive" @click="clearBuildings">
            清除
          </button>
        </div>

        <div v-if="buildingActive" class="ml-3d-controls">
          <!-- 俯仰角 -->
          <div class="ml-3d-slider-row">
            <label class="ml-3d-label">俯仰角: {{ pitch.toFixed(0) }}°</label>
            <input type="range" min="0" max="60" :value="pitch" @input="setPitchVal($event.target.value)" class="ml-3d-range" />
          </div>

          <!-- 颜色方案 -->
          <div class="ml-3d-row">
            <label class="ml-3d-label">颜色方案</label>
            <div class="ml-3d-colors">
              <button v-for="c in colorSchemes" :key="c.key" class="ml-3d-color-btn"
                :class="{ active: buildingColor === c.key }"
                :title="c.label"
                @click="setBuildingColor(c.key)">
                <span class="ml-3d-swatch" :style="{ background: c.color }"></span>
              </button>
            </div>
          </div>

          <!-- 透明度 -->
          <div class="ml-3d-slider-row">
            <label class="ml-3d-label">透明度: {{ (buildingOpacity * 100).toFixed(0) }}%</label>
            <input type="range" min="30" max="100" :value="buildingOpacity * 100" @input="setBuildingOpacityVal($event.target.value / 100)" class="ml-3d-range" />
          </div>

          <!-- 视角预设 -->
          <div class="ml-3d-row">
            <label class="ml-3d-label">视角预设</label>
            <div class="ml-3d-presets">
              <button class="ml-3d-preset-btn" @click="presetView('top')">俯视</button>
              <button class="ml-3d-preset-btn" @click="presetView('front')">正前方</button>
              <button class="ml-3d-preset-btn" @click="presetView('side')">侧面</button>
              <button class="ml-3d-preset-btn" @click="presetView('rotate')">旋转</button>
            </div>
          </div>

          <div class="ml-3d-hint">
            拖拽右键旋转视角 | Ctrl+拖拽调整俯仰
          </div>
        </div>
      </section>

      <!-- 风格说明 -->
      <section class="ml-section">
        <h3>风格说明</h3>
        <div class="ml-note">
          <p><b>Liberty</b> — MapLibre 默认风格，色彩明亮</p>
          <p><b>Bright</b> — 高对比度，适合数据可视化底图</p>
          <p><b>Positron</b> — 浅色极简，减少视觉干扰</p>
          <p class="ml-note-tip">均为免费矢量瓦片，无需 API Key</p>
        </div>
      </section>

      <section class="ml-section">
        <h3>交互操作</h3>
        <ul class="ml-help">
          <li>拖拽平移 / 滚轮缩放 / +/- 按钮</li>
          <li>加载 GeoJSON → 默认面填充渲染</li>
          <li>数据驱动: 字段映射 + 表达式实时渲染</li>
          <li>分类配色: 按 category 属性 match 着色</li>
          <li>比例符号: 按数值属性 interpolate 半径</li>
        </ul>
      </section>
    </aside>
  </div>
</template>

<script setup>
import { ref, computed, onUnmounted } from 'vue'
import MapLibreMap from '../components/MapLibreMap.vue'
import beijingData from '../data/beijing-districts.js'
import pointData from '../data/demo-points.js'
import beijingBuildings from '../data/beijing-buildings.js'

const mapRef = ref(null)
const currentStyle = ref('liberty')
const coord = ref(null)
const styleOptions = ref([])
const mapInstance = ref(null)

const currentStyleLabel = computed(() => {
  const found = styleOptions.value.find((s) => s.key === currentStyle.value)
  return found ? found.label : currentStyle.value
})

const cities = [
  { name: '北京', lng: 116.4074, lat: 39.9042, zoom: 10 },
  { name: '上海', lng: 121.4737, lat: 31.2304, zoom: 10 },
  { name: '广州', lng: 113.2644, lat: 23.1291, zoom: 10 },
  { name: '成都', lng: 104.0668, lat: 30.5728, zoom: 10 },
]

// ========== GeoJSON 状态 ==========
const gjLoaded = ref(false)
const gjStatus = ref('')
let currentSourceId = ''
let isPointData = false

// ========== 数据驱动样式状态 ==========
const ddRenderType = ref('fill')
const ddField = ref('')
const ddMatchField = ref('category')
const ddApplied = ref(false)
const layers = ref([])

// ========== 3D 建筑拉伸状态 ==========
const buildingActive = ref(false)
const pitch = ref(45)
const buildingColor = ref('gray')
const buildingOpacity = ref(0.85)

const colorSchemes = [
  { key: 'gray',   label: '灰度',   color: '#a0a0a0' },
  { key: 'blue',   label: '蓝色',   color: '#4a90d9' },
  { key: 'warm',   label: '暖色',   color: '#e8a87c' },
  { key: 'gold',   label: '金色',   color: '#d4a843' },
  { key: 'night',  label: '夜景',   color: '#2c3e6b' },
  { key: 'green',  label: '绿色',   color: '#5aab61' },
]

const canApplyDD = computed(() => {
  if (!gjLoaded.value) return false
  if (ddRenderType.value === 'match') return !!ddMatchField.value
  return !!ddField.value
})

const ddRenderLabel = computed(() => {
  const m = {
    fill: '面填充 (step)',
    circle: '比例圆 (interpolate)',
    match: '分类配色 (match)',
  }
  return m[ddRenderType.value] || ddRenderType.value
})

// ========== 地图生命周期 ==========
function onMapLoad(map) {
  mapInstance.value = map
  styleOptions.value = mapRef.value?.getStyleOptions() || []
  updateCoord()
  map.on('move', updateCoord)
}

function onMapClick(e) {
  coord.value = {
    lng: e.lngLat.lng,
    lat: e.lngLat.lat,
    zoom: mapInstance.value?.getZoom() || 0,
  }
}

function onStyleChanged(key) {
  currentStyle.value = key
  gjLoaded.value = false
  gjStatus.value = ''
  ddApplied.value = false
  layers.value = []
}

function onRadioChange() {}

function flyTo(c) {
  if (!mapInstance.value) return
  mapInstance.value.flyTo({ center: [c.lng, c.lat], zoom: c.zoom || 10 })
}

function updateCoord() {
  if (!mapInstance.value) return
  const c = mapInstance.value.getCenter()
  coord.value = { lng: c.lng, lat: c.lat, zoom: mapInstance.value.getZoom() }
}

onUnmounted(() => {
  if (mapInstance.value) mapInstance.value.off('move', updateCoord)
})

// ========== GeoJSON 加载 ==========
function loadGeoJSONData(data, label) {
  if (!mapInstance.value) return
  // 清除之前的数据
  mapRef.value?.clearAllGeoJSON()
  gjLoaded.value = false
  gjStatus.value = ''
  ddApplied.value = false
  layers.value = []

  const sourceId = 'gj-' + Date.now()
  currentSourceId = sourceId

  const ok = mapRef.value?.addGeoJSONSource(sourceId, data)
  if (!ok) {
    gjStatus.value = '加载失败'
    return
  }

  // 检测是否点数据
  const first = data.features?.[0]
  isPointData = first?.geometry?.type === 'Point'

  if (isPointData) {
    // 点数据默认用圆渲染
    const vals = data.features.map((f) => f.properties?.population).filter((v) => v != null)
    const minV = Math.min(...vals)
    const maxV = Math.max(...vals)
    mapRef.value?.addCircleLayer(sourceId, 'population', minV, maxV, {
      id: sourceId + '-circle',
      rMin: 5, rMax: 35,
    })
    ddRenderType.value = 'circle'
    ddField.value = 'population'
  } else {
    // 面数据默认填充
    mapRef.value?.addChoroplethLayer(sourceId, 'density', [], {
      fillId: sourceId + '-fill',
      lineId: sourceId + '-line',
      fillColor: '#3388ff',
      fillOpacity: 0.5,
    })
    ddRenderType.value = 'fill'
    ddField.value = 'density'
  }

  // 缩放
  try {
    const src = mapInstance.value.getSource(sourceId)
    if (src?.loaded()) {
      const bbox = calcBBox(data)
      if (bbox) mapInstance.value.fitBounds(bbox, { padding: 30 })
    }
  } catch {}

  gjLoaded.value = true
  gjStatus.value = `${label} — ${data.features?.length || 0} 个要素`
  ddApplied.value = true
  refreshLayerList()
}

function loadBeijing() { loadGeoJSONData(beijingData, '北京行政区划') }
function loadPoints() { loadGeoJSONData(pointData, '全国城市') }

function onClearGeoJSON() {
  mapRef.value?.clearAllGeoJSON()
  gjLoaded.value = false
  gjStatus.value = ''
  ddApplied.value = false
  layers.value = []
}

// ========== 3D 建筑拉伸 ==========
function loadBuildings() {
  if (!mapInstance.value) return
  const m = mapRef.value
  if (!m) return

  // 设置俯仰角
  m.setPitch(pitch.value)

  // 加载建筑数据
  const ok = m.addBuildingExtrusion(beijingBuildings, {
    color: colorSchemes.find((c) => c.key === buildingColor.value)?.color || '#a0a0a0',
    opacity: buildingOpacity.value,
    sourceId: 'beijing-buildings',
    layerId: 'beijing-buildings-layer',
  })

  if (ok) {
    buildingActive.value = true
    // 飞到北京CBD
    mapInstance.value.flyTo({ center: [116.460, 39.914], zoom: 15, pitch: pitch.value })
  }
}

function clearBuildings() {
  mapRef.value?.removeBuildingExtrusion()
  mapRef.value?.setPitch(0)
  buildingActive.value = false
  pitch.value = 0
}

function setPitchVal(val) {
  const v = Number(val)
  pitch.value = v
  mapRef.value?.setPitch(v)
}

function setBuildingColor(key) {
  buildingColor.value = key
  const c = colorSchemes.find((s) => s.key === key)
  if (c) mapRef.value?.updateBuildingColor(c.color)
}

function setBuildingOpacityVal(val) {
  buildingOpacity.value = Number(val)
  mapRef.value?.updateBuildingOpacity(Number(val))
}

function presetView(type) {
  if (!mapInstance.value) return
  const m = mapInstance.value
  const c = m.getCenter()
  const z = m.getZoom()
  const views = {
    top:    { pitch: 0,  bearing: 0 },
    front:  { pitch: 60, bearing: 0 },
    side:   { pitch: 60, bearing: 90 },
    rotate: { pitch: 45, bearing: 45 },
  }
  const v = views[type]
  if (v) {
    m.flyTo({ center: c, zoom: z, pitch: v.pitch, bearing: v.bearing, duration: 1500 })
    pitch.value = v.pitch
  }
}

// ========== 数据驱动样式 ==========
function applyDataDriven() {
  if (!gjLoaded.value || !currentSourceId) return
  const m = mapRef.value
  if (!m) return

  // 清除当前 source 的所有图层
  const entry = m.getManagedLayerInfo()?.find((e) => e.sourceId === currentSourceId)
  if (entry) {
    entry.layers.forEach((l) => {
      if (mapInstance.value.getLayer(l.id)) mapInstance.value.removeLayer(l.id)
    })
  }

  const type = ddRenderType.value

  if (type === 'fill' && ddField.value) {
    applyChoroplethStyle()
  } else if (type === 'circle' && ddField.value) {
    applyCircleStyle()
  } else if (type === 'match' && ddMatchField.value) {
    applyMatchStyle()
  } else {
    // 默认回退
    m.addChoroplethLayer(currentSourceId, 'density', [], {
      fillId: currentSourceId + '-fill',
      lineId: currentSourceId + '-line',
      fillColor: '#3388ff',
      fillOpacity: 0.5,
    })
  }

  ddApplied.value = true
  refreshLayerList()
}

function applyChoroplethStyle() {
  const prop = ddField.value
  const data = findDataBySource()
  if (!data) return
  const vals = data.features.map((f) => f.properties?.[prop]).filter((v) => v != null && typeof v === 'number')
  if (!vals.length) return
  const min = Math.min(...vals)
  const max = Math.max(...vals)
  const range = max - min
  const steps = [
    { threshold: min + range * 0.2, color: '#ffffcc' },
    { threshold: min + range * 0.4, color: '#a1dab4' },
    { threshold: min + range * 0.6, color: '#41b6c4' },
    { threshold: min + range * 0.8, color: '#225ea8' },
  ]
  mapRef.value?.addChoroplethLayer(currentSourceId, prop, steps, {
    fillId: currentSourceId + '-fill',
    lineId: currentSourceId + '-line',
    fillColors: ['#f7fcf0', '#ffffcc', '#a1dab4', '#41b6c4', '#225ea8'],
    fillOpacity: 0.75,
  })
}

function applyCircleStyle() {
  const prop = ddField.value
  const data = findDataBySource()
  if (!data) return
  const vals = data.features.map((f) => f.properties?.[prop]).filter((v) => v != null && typeof v === 'number')
  if (!vals.length) return
  const min = Math.min(...vals)
  const max = Math.max(...vals)
  mapRef.value?.addCircleLayer(currentSourceId, prop, min, max, {
    id: currentSourceId + '-circle',
    color: '#e74c3c',
    rMin: 5, rMax: 40,
    fillOpacity: 0.6,
  })
}

function applyMatchStyle() {
  const prop = ddMatchField.value
  const data = findDataBySource()
  if (!data) return
  const cats = [...new Set(data.features.map((f) => f.properties?.[prop]).filter(Boolean))]
  const palette = ['#e74c3c','#3498db','#2ecc71','#f39c12','#9b59b6','#1abc9c','#e67e22','#2980b9','#27ae60','#8e44ad']
  const colorMap = {}
  cats.forEach((c, i) => { colorMap[c] = palette[i % palette.length] })
  const fillColorExpr = mapRef.value?.buildColorMatchExpr(prop, colorMap, '#cccccc')
  if (!fillColorExpr) return

  mapRef.value?.addGeoJSONLayer(currentSourceId + '-fill', currentSourceId, {
    type: 'fill',
    paint: {
      'fill-color': fillColorExpr,
      'fill-opacity': 0.7,
    },
  })
  mapRef.value?.addGeoJSONLayer(currentSourceId + '-line', currentSourceId, {
    type: 'line',
    paint: {
      'line-color': '#ffffff',
      'line-width': 1.5,
    },
  })
}

function resetStyle() {
  applyDataDriven()
}

function refreshLayerList() {
  const info = mapRef.value?.getManagedLayerInfo()
  if (!info) { layers.value = []; return }
  const all = []
  info.forEach((e) => {
    e.layers?.forEach((l) => {
      all.push({ id: l.id, visible: l.visible, sourceId: e.sourceId })
    })
  })
  layers.value = all
}

function toggleLayer(id, visible) {
  mapRef.value?.setLayerVisibility(id, visible)
  const l = layers.value.find((l) => l.id === id)
  if (l) l.visible = visible
}

// ========== 工具函数 ==========
function findDataBySource() {
  if (gjStatus.value.includes('北京')) return beijingData
  if (gjStatus.value.includes('全国城市')) return pointData
  return null
}

function calcBBox(data) {
  if (!data?.features?.length) return null
  let minLng = 180, maxLng = -180, minLat = 90, maxLat = -90
  data.features.forEach((f) => {
    const coords = f.geometry?.coordinates || []
    const flat = flattenCoords(coords)
    flat.forEach(([lng, lat]) => {
      if (lng < minLng) minLng = lng
      if (lng > maxLng) maxLng = lng
      if (lat < minLat) minLat = lat
      if (lat > maxLat) maxLat = lat
    })
  })
  if (minLng === 180) return null
  return [[minLng, minLat], [maxLng, maxLat]]
}

function flattenCoords(coords) {
  const result = []
  function walk(arr) {
    if (typeof arr[0] === 'number') { result.push(arr); return }
    arr.forEach((c) => walk(c))
  }
  walk(coords)
  return result
}
</script>

<style scoped>
.maplibre-page { display: flex; width: 100%; height: 100vh; overflow: hidden; }
.ml-main { flex: 1; position: relative; }
.ml-sidebar { width: 300px; flex-shrink: 0; background: #fff; border-left: 1px solid #e0e0e0; overflow-y: auto; padding: 16px; }
.ml-sidebar-title { font-size: 16px; font-weight: 700; color: #2c3e50; margin: 0 0 12px; padding-bottom: 8px; border-bottom: 2px solid #4264fb; }
.ml-section { margin-bottom: 16px; }
.ml-section h3 { font-size: 13px; font-weight: 600; color: #555; margin: 0 0 8px; }

/* 瓦片源 */
.ml-style-list { display: flex; flex-direction: column; gap: 4px; }
.ml-style-item { display: flex; flex-direction: column; gap: 2px; padding: 8px 10px; border: 1px solid #e8e8e8; border-radius: 6px; cursor: pointer; transition: all 0.15s; }
.ml-style-item:hover { border-color: #4264fb; }
.ml-style-item.active { border-color: #4264fb; background: rgba(66,100,251,0.05); }
.ml-style-item input { display: none; }
.ml-style-label { font-size: 13px; font-weight: 500; color: #333; display: flex; align-items: center; gap: 6px; }
.ml-style-item.active .ml-style-label::before { content: '✓'; color: #4264fb; font-weight: 700; }
.ml-style-url { font-size: 10px; color: #999; word-break: break-all; }

/* 定位 */
.ml-loc-list { display: flex; flex-wrap: wrap; gap: 4px; }
.ml-loc-btn { padding: 4px 10px; border: 1px solid #ddd; border-radius: 4px; background: #f8f8f8; font-size: 11px; color: #555; cursor: pointer; transition: all 0.15s; }
.ml-loc-btn:hover { background: #4264fb; color: #fff; border-color: #4264fb; }

/* GeoJSON 按钮 */
.ml-geojson-btns { display: flex; flex-wrap: wrap; gap: 4px; }
.ml-gj-btn { padding: 5px 10px; border: 1px solid #4264fb; border-radius: 4px; background: #4264fb; font-size: 11px; color: #fff; cursor: pointer; transition: all 0.15s; }
.ml-gj-btn:hover { opacity: 0.85; }
.ml-gj-btn.outline { background: #fff; color: #888; border-color: #ccc; }
.ml-gj-btn.outline:hover { border-color: #e74c3c; color: #e74c3c; }
.ml-gj-status { display: flex; align-items: center; gap: 5px; font-size: 11px; color: #27ae60; margin-top: 6px; }
.gj-dot { width: 6px; height: 6px; border-radius: 50%; background: #ccc; }
.gj-dot.active { background: #27ae60; }

/* 数据驱动样式 */
.ml-dd-row { margin-bottom: 6px; }
.ml-dd-label { display: block; font-size: 11px; color: #888; margin-bottom: 2px; }
.ml-dd-select { width: 100%; padding: 4px 6px; border: 1px solid #ddd; border-radius: 4px; font-size: 12px; color: #333; background: #fff; outline: none; cursor: pointer; }
.ml-dd-select:focus { border-color: #4264fb; }
.ml-dd-actions { display: flex; gap: 4px; margin-top: 8px; }
.ml-dd-btn { flex: 1; padding: 5px 0; border: 1px solid #4264fb; border-radius: 4px; background: #4264fb; font-size: 11px; color: #fff; cursor: pointer; transition: all 0.15s; }
.ml-dd-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.ml-dd-btn:not(:disabled):hover { opacity: 0.85; }
.ml-dd-btn.outline { background: #fff; color: #888; border-color: #ccc; }
.ml-dd-btn.outline:not(:disabled):hover { border-color: #888; background: #f5f5f5; }
.ml-dd-status { font-size: 11px; color: #27ae60; margin-top: 6px; padding: 3px 6px; background: rgba(39,174,96,0.08); border-radius: 3px; }

/* 图层管理 */
.ml-layer-list { display: flex; flex-direction: column; gap: 3px; }
.ml-layer-item { padding: 4px 6px; border: 1px solid #eee; border-radius: 4px; }
.ml-layer-toggle { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #555; cursor: pointer; }
.ml-layer-name { font-family: Consolas, monospace; font-size: 11px; }

/* 说明 */
.ml-note p { font-size: 12px; color: #666; margin: 0 0 6px; line-height: 1.5; }
.ml-note-tip { font-weight: 600; color: #27ae60 !important; }
.ml-help { margin: 0; padding-left: 16px; font-size: 12px; color: #666; line-height: 1.8; }

/* 信息条 */
.ml-info-bar { position: absolute; bottom: 0; left: 0; right: 0; display: flex; gap: 16px; padding: 6px 12px; background: rgba(0,0,0,0.55); color: #fff; font-size: 11px; font-family: Consolas, monospace; z-index: 5; pointer-events: none; }
.ml-info-item { white-space: nowrap; }

/* 3D 建筑拉伸 */
.ml-3d-row { display: flex; gap: 6px; margin-bottom: 6px; }
.ml-3d-btn { padding: 5px 12px; border: 1px solid #e67e22; border-radius: 4px; background: #e67e22; font-size: 11px; color: #fff; cursor: pointer; transition: all 0.15s; }
.ml-3d-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.ml-3d-btn:not(:disabled):hover { opacity: 0.85; }
.ml-3d-btn.outline { background: #fff; color: #888; border-color: #ccc; }
.ml-3d-btn.outline:not(:disabled):hover { border-color: #e74c3c; color: #e74c3c; }
.ml-3d-controls { margin-top: 8px; }
.ml-3d-slider-row { margin-bottom: 8px; }
.ml-3d-label { display: block; font-size: 11px; color: #888; margin-bottom: 3px; }
.ml-3d-range { width: 100%; height: 4px; -webkit-appearance: none; appearance: none; background: #ddd; border-radius: 2px; outline: none; cursor: pointer; }
.ml-3d-range::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 14px; height: 14px; background: #e67e22; border-radius: 50%; cursor: pointer; }
.ml-3d-colors { display: flex; gap: 5px; }
.ml-3d-color-btn { width: 28px; height: 28px; padding: 2px; border: 2px solid transparent; border-radius: 50%; background: none; cursor: pointer; transition: all 0.15s; }
.ml-3d-color-btn.active { border-color: #e67e22; }
.ml-3d-color-btn:hover { border-color: #ccc; }
.ml-3d-swatch { display: block; width: 100%; height: 100%; border-radius: 50%; }
.ml-3d-presets { display: flex; gap: 4px; flex-wrap: wrap; }
.ml-3d-preset-btn { padding: 3px 8px; border: 1px solid #ddd; border-radius: 4px; background: #f8f8f8; font-size: 11px; color: #555; cursor: pointer; transition: all 0.15s; }
.ml-3d-preset-btn:hover { background: #e67e22; color: #fff; border-color: #e67e22; }
.ml-3d-hint { font-size: 11px; color: #999; margin-top: 6px; padding: 4px 6px; background: #f9f9f9; border-radius: 3px; line-height: 1.5; }
</style>