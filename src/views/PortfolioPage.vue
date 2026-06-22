<template>
  <div class="portfolio-page">
    <!-- 头部导航 -->
    <header class="pf-header">
      <div class="pf-header-inner">
        <h1 class="pf-title">
          <span class="pf-title-icon">🗺️</span>
          个人 GIS 作品集
        </h1>
        <div class="pf-subtitle">GIS 专题制图与空间可视化技术实践 — 周雨新</div>
      </div>
    </header>

    <div class="pf-main">
      <!-- 左侧功能边栏 -->
      <aside class="pf-sidebar">
        <!-- 关于作者 -->
        <section class="pf-section pf-about">
          <h2 class="pf-section-title">👤 关于作者</h2>
          <div class="pf-about-body">
            <p><strong>姓名：</strong>周雨新</p>
            <p><strong>方向：</strong>WebGIS</p>
            <p><strong>技术栈：</strong>Vue3 + Leaflet + MapLibre</p>
            <p><strong>邮箱：</strong>2739217360@qq.com</p>
          </div>
        </section>

        <!-- 底图切换 -->
        <section class="pf-section">
          <h2 class="pf-section-title">🗺️ 底图切换</h2>
          <div class="pf-basemap-list">
            <label v-for="s in tileSources" :key="s.key" class="pf-basemap-item"
              :class="{ active: currentTile === s.key }"
              @click="changeBasemap(s.key)">
              <span class="pf-basemap-check"></span>
              <span class="pf-basemap-label">{{ s.label }}</span>
            </label>
          </div>
        </section>

        <!-- 图层控制 -->
        <section class="pf-section">
          <h2 class="pf-section-title">📂 图层控制</h2>
          <div class="pf-layer-list">
            <label v-for="lyr in layerControls" :key="lyr.id" class="pf-layer-item">
              <input type="checkbox" v-model="lyr.visible" @change="toggleLayer(lyr.id)" />
              <span class="pf-layer-name">{{ lyr.name }}</span>
            </label>
          </div>
        </section>

        <!-- 专题图类型 -->
        <section class="pf-section">
          <h2 class="pf-section-title">🎨 专题制图</h2>
          <div class="pf-thematic-list">
            <button v-for="t in thematicTypes" :key="t.id" class="pf-thematic-btn"
              :class="{ active: currentThematic === t.id }"
              @click="applyThematic(t.id)">
              <span class="pf-thematic-icon">{{ t.icon }}</span>
              {{ t.name }}
            </button>
          </div>
          <div v-if="thematicHint" class="pf-thematic-hint">{{ thematicHint }}</div>
        </section>

        <!-- 交互工具 -->
        <section class="pf-section">
          <h2 class="pf-section-title">🔧 交互工具</h2>
          <div class="pf-tool-btns">
            <button v-for="tool in toolBtns" :key="tool.id" class="pf-tool-btn"
              :class="{ active: activeTool === tool.id }"
              @click="toggleTool(tool.id)">
              {{ tool.label }}
            </button>
          </div>
          <div class="pf-bookmarks">
            <h4>快捷书签</h4>
            <div class="pf-bm-list">
              <button v-for="bm in bookmarks" :key="bm.name" class="pf-bm-btn" @click="flyToBookmark(bm)">
                {{ bm.name }}
              </button>
            </div>
          </div>
        </section>

        <!-- 作品索引 -->
        <section class="pf-section">
          <h2 class="pf-section-title">📋 功能清单</h2>
          <ul class="pf-feature-list">
            <li v-for="(f, i) in features" :key="i">✓ {{ f }}</li>
          </ul>
        </section>

        <!-- 技术说明 -->
        <section class="pf-section pf-footer">
          <h2 class="pf-section-title">📝 技术说明</h2>
          <div class="pf-note">
            <p>本作品集集成了多种 GIS 可视化技术：</p>
            <ul>
              <li>多底图混合切换 (天地图/OSM)</li>
              <li>多图层管理 (行政区划/POI点)</li>
              <li>分级设色图 (人口密度)</li>
              <li>比例符号图 (按属性映射大小)</li>
              <li>点聚合可视化 (大数据点)</li>
              <li>距离测量工具</li>
              <li>坐标实时显示</li>
            </ul>
          </div>
        </section>
      </aside>

      <!-- 地图区域 -->
      <main class="pf-map-area">
        <LeafletMap
          ref="mapRef"
          :center="[35.0, 104.0]"
          :zoom="4"
          :tile-source="currentTile"
          @load="onMapLoad"
          @click="onMapClick"
        />
        <!-- 信息面板 (右下角) -->
        <div class="pf-info-panel" v-if="currentCoord">
          <div class="pf-info-item">
            <span class="pf-info-label">经度:</span>
            <span class="pf-info-val">{{ currentCoord.lng.toFixed(4) }}</span>
          </div>
          <div class="pf-info-item">
            <span class="pf-info-label">纬度:</span>
            <span class="pf-info-val">{{ currentCoord.lat.toFixed(4) }}</span>
          </div>
          <div class="pf-info-item">
            <span class="pf-info-label">缩放:</span>
            <span class="pf-info-val">{{ currentCoord.zoom.toFixed(1) }}x</span>
          </div>
          <div v-if="currentFeature" class="pf-info-item pf-feature">
            <span class="pf-info-label">选中:</span>
            <span class="pf-info-val">{{ currentFeature }}</span>
          </div>
        </div>
        <!-- 测量结果面板 -->
        <div class="pf-measure-panel" v-if="measureResult !== null">
          <div class="pf-info-item">
            <span class="pf-info-label">距离:</span>
            <span class="pf-info-val">{{ (measureResult / 1000).toFixed(2) }} km</span>
          </div>
        </div>
      </main>

      <!-- 右侧信息面板 -->
      <aside class="pf-right-panel">
        <div class="pf-right-panel-inner">
          <h3>属性信息</h3>
          <div v-if="!selectedFeature" class="pf-empty-hint">点击地图上的要素查看属性</div>
          <div v-else class="pf-prop-table">
            <div v-for="(val, key) in selectedFeature.properties" :key="key" class="pf-prop-row">
              <span class="pf-prop-key">{{ key }}</span>
              <span class="pf-prop-val">{{ val }}</span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import LeafletMap from '../components/LeafletMap.vue'
import beijingData from '../data/beijing-districts.js'
import pointData from '../data/demo-points.js'
import { generateClusterData } from '../data/cluster-points.js'
import footprintData from '../data/portfolio-footprints.js'
import wuhanPoiData from '../data/portfolio-pois.js'
import regionalData from '../data/portfolio-regional.js'

const mapRef = ref(null)
const mapInstance = ref(null)

// ========== 状态 ==========
const currentTile = ref('osm')
const tileSources = ref([
  { key: 'osm', label: 'OpenStreetMap' },
  { key: 'tdt-vec', label: '天地图矢量' },
  { key: 'tdt-img', label: '天地图影像' },
])

const layerControls = ref([
  { id: 'admin', name: '行政区划 (GeoJSON)', visible: true },
  { id: 'pois', name: '全国城市 POI', visible: true },
  { id: 'footprints', name: '个人足迹 (22城)', visible: true },
  { id: 'wuhan', name: '武汉兴趣点 (35个)', visible: false },
  { id: 'regional', name: '区域专题 (各省)', visible: false },
])

const thematicTypes = [
  { id: 'none', name: '无专题', icon: '⬜' },
  { id: 'choropleth', name: '分级设色图', icon: '🎨' },
  { id: 'proportional', name: '比例符号图', icon: '🔴' },
  { id: 'cluster', name: '点聚合', icon: '👥' },
  { id: 'footprint', name: '足迹专题', icon: '👣' },
  { id: 'regional', name: '区域专题', icon: '📊' },
]

const currentThematic = ref('none')
const thematicHint = ref('')

const features = [
  '多底图无缝切换',
  '交互式图层控制',
  '个人足迹可视化 (22城)',
  '武汉兴趣点分类标注',
  '区域经济专题 (GDP/人口)',
  '分级设色专题图 (人口密度)',
  '比例符号 (人口 → 符号大小)',
  '点聚合 (800+ 随机点聚合)',
  '地图书签快捷定位',
  '距离测量工具',
  '坐标实时显示',
  '要素属性弹窗',
]

const toolBtns = [
  { id: 'none', label: '无工具' },
  { id: 'measure', label: '距离测量' },
]
const activeTool = ref('none')

const bookmarks = [
  { name: '全国', lng: 104.0, lat: 35.0, zoom: 4 },
  { name: '北京', lng: 116.4074, lat: 39.9042, zoom: 10 },
  { name: '上海', lng: 121.4737, lat: 31.2304, zoom: 10 },
  { name: '广州', lng: 113.2644, lat: 23.1291, zoom: 10 },
  { name: '成都', lng: 104.0668, lat: 30.5728, zoom: 10 },
  { name: '武汉', lng: 114.3054, lat: 30.5931, zoom: 11 },
]

const currentCoord = ref(null)
const currentFeature = ref('')
const selectedFeature = ref(null)
const measureResult = ref(null)

// ========== 方法 ==========
function onMapLoad(map) {
  mapInstance.value = map
  // 加载默认图层
  loadDefaultLayers()
}

function onMapClick(e) {
  if (!mapInstance.value) return

  const { lat, lng, zoom } = e.latlng
  currentCoord.value = { lat, lng, zoom }

  // 检查是否点击要素
  const m = mapInstance.value
  if (!m.getMap()) return

  m.getMap().eachLayer((layer) => {
    if (layer.feature && layer.getBounds && layer.getBounds().contains(e.latlng)) {
      selectedFeature.value = layer.feature
      currentFeature.value = layer.feature.properties?.name || layer.feature.properties?.city || '未知'
    }
  })

  // 处理距离测量
  if (activeTool.value === 'measure') {
    // TODO: 实现测量
  }
}

function changeBasemap(key) {
  currentTile.value = key
}

function toggleLayer(id) {
  const lyr = layerControls.value.find(l => l.id === id)
  if (!mapRef.value || !mapInstance.value) return

  if (id === 'footprints') {
    if (lyr.visible) loadFootprints()
    else clearFootprints()
  } else if (id === 'wuhan') {
    if (lyr.visible) loadWuhanPOIs()
    else clearWuhanPOIs()
  } else if (id === 'regional') {
    if (lyr.visible) loadRegionalData()
    else clearRegionalData()
  }
  // admin / pois 由 LeafletMap 内部控制
}

function loadDefaultLayers() {
  if (!mapRef.value) return
  const m = mapRef.value

  // 加载行政区划
  m.loadGeoJSON(beijingData, {
    fillColor: '#3388ff',
    fillOpacity: 0.4,
    weight: 1.5,
  })

  // 加载全国城市 POI
  m.addPOICollection(pointData, {})

  // 加载个人足迹
  loadFootprints()
}

// ===== 个人足迹（自定义圆形标记 + 分类颜色） =====
let footprintLayer = null
const FOOTPRINT_COLORS = { '学习': '#3498db', '实习': '#9b59b6', '旅行': '#e74c3c' }

function loadFootprints() {
  if (!mapRef.value) return
  const m = mapRef.value.getMap()
  if (!m) return

  if (footprintLayer) footprintLayer.remove()
  const features = footprintData.features

  const markers = features.map(f => {
    const props = f.properties
    const color = FOOTPRINT_COLORS[props.category] || '#e67e22'
    const marker = L.circleMarker([f.geometry.coordinates[1], f.geometry.coordinates[0]], {
      radius: 7,
      fillColor: color,
      color: '#fff',
      weight: 2,
      fillOpacity: 0.85,
    })
    marker.bindTooltip(props.name, { direction: 'top', offset: [0, -8] })
    marker.bindPopup(`
      <div style="min-width:160px">
        <h3 style="margin:0 0 6px;color:${color}">📍 ${props.name}</h3>
        <p style="margin:2px 0"><b>类别：</b>${props.category}</p>
        <p style="margin:2px 0"><b>时间：</b>${props.visit_date}</p>
        <p style="margin:2px 0"><b>时长：</b>${props.duration}</p>
        <p style="margin:2px 0"><b>描述：</b>${props.description}</p>
        <p style="margin:2px 0"><b>评分：</b>${'★'.repeat(props.rating)}${'☆'.repeat(5 - props.rating)}</p>
      </div>
    `, { maxWidth: 280 })
    marker.feature = f
    return marker
  })

  footprintLayer = L.featureGroup(markers).addTo(m)
  m.fitBounds(footprintLayer.getBounds().pad(0.1))
}

function clearFootprints() {
  if (footprintLayer) { footprintLayer.remove(); footprintLayer = null }
}

// ===== 武汉兴趣点（分类图标 + 颜色） =====
let wuhanPoiLayer = null
const POI_COLORS = { '学习': '#2ecc71', '美食': '#e74c3c', '景点': '#f39c12', '购物': '#9b59b6', '交通': '#3498db' }
const POI_ICONS = { '学习': '📚', '美食': '🍜', '景点': '🏯', '购物': '🛍️', '交通': '🚇' }

function loadWuhanPOIs() {
  if (!mapRef.value) return
  const m = mapRef.value.getMap()
  if (!m) return

  if (wuhanPoiLayer) wuhanPoiLayer.remove()
  const features = wuhanPoiData.features

  const markers = features.map(f => {
    const props = f.properties
    const color = POI_COLORS[props.category] || '#95a5a6'
    const icon = L.divIcon({
      html: `<div style="background:${color};color:#fff;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.3);cursor:pointer">${POI_ICONS[props.category] || '📍'}</div>`,
      className: '',
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    })
    const marker = L.marker([f.geometry.coordinates[1], f.geometry.coordinates[0]], { icon })
    marker.bindTooltip(props.name, { direction: 'top', offset: [0, -14] })
    marker.bindPopup(`
      <div style="min-width:160px">
        <h3 style="margin:0 0 6px;color:${color}">${POI_ICONS[props.category] || ''} ${props.name}</h3>
        <p style="margin:2px 0"><b>分类：</b>${props.category} / ${props.subcategory}</p>
        <p style="margin:2px 0"><b>描述：</b>${props.desc}</p>
        <p style="margin:2px 0"><b>时间：</b>${props.hours}</p>
        <p style="margin:2px 0"><b>评分：</b>${'★'.repeat(props.rating)}${'☆'.repeat(5 - props.rating)}</p>
      </div>
    `, { maxWidth: 280 })
    marker.feature = f
    return marker
  })

  wuhanPoiLayer = L.featureGroup(markers).addTo(m)
  m.fitBounds(wuhanPoiLayer.getBounds().pad(0.1))
}

function clearWuhanPOIs() {
  if (wuhanPoiLayer) { wuhanPoiLayer.remove(); wuhanPoiLayer = null }
}

// ===== 区域专题数据（各省GDP比例符号） =====
let regionalLayer = null

function loadRegionalData() {
  if (!mapRef.value) return
  const m = mapRef.value.getMap()
  if (!m) return

  if (regionalLayer) regionalLayer.remove()
  const features = regionalData.features
  const maxGDP = Math.max(...features.map(f => f.properties.gdp))

  const markers = features.map(f => {
    const props = f.properties
    const radius = Math.max(5, (props.gdp / maxGDP) * 30)
    const marker = L.circleMarker([f.geometry.coordinates[1], f.geometry.coordinates[0]], {
      radius,
      fillColor: '#e74c3c',
      color: '#c0392b',
      weight: 1.5,
      fillOpacity: 0.5,
    })
    marker.bindTooltip(props.name, { direction: 'top', offset: [0, -radius - 2] })
    marker.bindPopup(`
      <div style="min-width:180px">
        <h3 style="margin:0 0 6px">📊 ${props.name}</h3>
        <p style="margin:2px 0"><b>区域：</b>${props.region}</p>
        <p style="margin:2px 0"><b>GDP：</b>${props.gdp.toLocaleString()} 亿元</p>
        <p style="margin:2px 0"><b>人均GDP：</b>${props.gdp_per_capita.toLocaleString()} 元</p>
        <p style="margin:2px 0"><b>人口：</b>${props.population} 万人</p>
        <p style="margin:2px 0"><b>面积：</b>${props.area_km2.toLocaleString()} km²</p>
      </div>
    `, { maxWidth: 280 })
    marker.feature = f
    return marker
  })

  regionalLayer = L.featureGroup(markers).addTo(m)
  m.fitBounds(regionalLayer.getBounds().pad(0.1))
}

function clearRegionalData() {
  if (regionalLayer) { regionalLayer.remove(); regionalLayer = null }
}

function applyThematic(type) {
  currentThematic.value = type
  if (!mapRef.value) return
  const m = mapRef.value

  // 清除当前专题
  m.clearChoropleth()
  m.clearProportionalSymbols()
  m.clearClusterLayer()

  switch (type) {
    case 'none':
      thematicHint.value = ''
      return
    case 'choropleth':
      m.applyChoropleth('density', [], {
        fillOpacity: 0.7,
      })
      thematicHint.value = '按密度分级设色，越深密度越大'
      break
    case 'proportional':
      m.applyProportionalSymbols('population', 50, 3000, {
        color: '#e74c3c',
        fillOpacity: 0.6,
      })
      thematicHint.value = '城市人口 → 符号大小，越大人口越多'
      break
    case 'cluster':
      const points = generateClusterData()
      m.addClusterLayer(points)
      thematicHint.value = `${points.length} 个点，缩放地图看聚合效果`
      break
    case 'footprint':
      // 足迹专题：放大到足迹范围
      if (footprintLayer) {
        const m2 = mapRef.value.getMap()
        if (m2) m2.fitBounds(footprintLayer.getBounds().pad(0.1))
      }
      thematicHint.value = '个人足迹分布，颜色区分学习/旅行/实习'
      break
    case 'regional':
      // 区域专题：加载各省GDP数据
      if (!regionalLayer) loadRegionalData()
      else {
        const m2 = mapRef.value.getMap()
        if (m2) m2.fitBounds(regionalLayer.getBounds().pad(0.1))
      }
      thematicHint.value = '各省GDP比例符号，大小代表经济总量'
      break
  }
}

function toggleTool(id) {
  activeTool.value = id
  if (id !== 'measure') {
    measureResult.value = null
  }
}

function flyToBookmark(bm) {
  if (!mapInstance.value) return
  mapRef.value?.setCenter(bm.lng, bm.lat, bm.zoom)
}

// ========== 工具 ==========
</script>

<style scoped>
/* ============================================================
   设计系统 (Design System)
   主色: #4264fb | 深色: #1a1a2e | 背景: #f0f2f5
   圆角: 8px | 过渡: 0.2s ease
   ============================================================ */

/* ---- 根容器 ---- */
.portfolio-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f0f2f5;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

/* ---- 头部 ---- */
.pf-header {
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
  color: #fff;
  padding: 14px 0;
  box-shadow: 0 2px 16px rgba(0,0,0,0.12);
  z-index: 20;
  flex-shrink: 0;
}
.pf-header-inner {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 20px;
  display: flex;
  align-items: center;
  gap: 16px;
}
.pf-title {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 8px;
  letter-spacing: 0.5px;
}
.pf-title-icon {
  font-size: 24px;
  filter: drop-shadow(0 2px 3px rgba(0,0,0,0.3));
}
.pf-subtitle {
  font-size: 13px;
  opacity: 0.75;
  padding-left: 16px;
  border-left: 1px solid rgba(255,255,255,0.25);
  line-height: 1.4;
}

/* ---- 主布局 ---- */
.pf-main {
  flex: 1;
  display: flex;
  overflow: hidden;
}

/* ---- 左侧边栏 ---- */
.pf-sidebar {
  width: 280px;
  flex-shrink: 0;
  background: #fff;
  border-right: 1px solid #e8eaed;
  overflow-y: auto;
  padding: 16px 14px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
/* 自定义滚动条 */
.pf-sidebar::-webkit-scrollbar { width: 5px; }
.pf-sidebar::-webkit-scrollbar-track { background: transparent; }
.pf-sidebar::-webkit-scrollbar-thumb { background: #c4c9d0; border-radius: 3px; }
.pf-sidebar::-webkit-scrollbar-thumb:hover { background: #a8aeb5; }

/* ---- 通用区域卡片 ---- */
.pf-section {
  background: #fafbfc;
  border: 1px solid #eef0f3;
  border-radius: 8px;
  padding: 12px;
  transition: border-color 0.2s ease;
}
.pf-section:hover {
  border-color: #d4d8e0;
}
.pf-section-title {
  font-size: 13px;
  font-weight: 600;
  color: #1a1a2e;
  margin: 0 0 10px;
  padding-bottom: 8px;
  border-bottom: 2px solid #eef0f3;
  display: flex;
  align-items: center;
  gap: 6px;
}

/* ---- 关于作者 ---- */
.pf-about {
  background: linear-gradient(135deg, #fafbfc 0%, #eef2ff 100%);
  border-color: #dce3f8;
}
.pf-about-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.pf-about-body p {
  margin: 0;
  font-size: 12px;
  color: #444;
  line-height: 1.6;
}
.pf-about-body p strong {
  color: #1a1a2e;
  min-width: 48px;
  display: inline-block;
}

/* ---- 底图切换 ---- */
.pf-basemap-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.pf-basemap-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border: 1.5px solid #e8eaed;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: 12px;
  background: #fff;
}
.pf-basemap-item:hover {
  border-color: #4264fb;
  background: #f5f7ff;
}
.pf-basemap-item.active {
  border-color: #4264fb;
  background: #edf0ff;
  box-shadow: 0 0 0 1px rgba(66,100,251,0.15);
}
.pf-basemap-check {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 2px solid #d0d4dc;
  transition: all 0.2s ease;
  flex-shrink: 0;
}
.pf-basemap-item.active .pf-basemap-check {
  border-color: #4264fb;
  background: #4264fb;
  box-shadow: 0 0 0 3px rgba(66,100,251,0.2);
}
.pf-basemap-label {
  color: #555;
  transition: color 0.2s;
}
.pf-basemap-item.active .pf-basemap-label {
  color: #4264fb;
  font-weight: 600;
}

/* ---- 图层控制 ---- */
.pf-layer-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.pf-layer-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 10px;
  font-size: 12px;
  cursor: pointer;
  border-radius: 6px;
  transition: background 0.15s;
  background: #fff;
  border: 1px solid transparent;
}
.pf-layer-item:hover {
  background: #f5f7ff;
  border-color: #e8ecf8;
}
.pf-layer-item input[type="checkbox"] {
  accent-color: #4264fb;
  width: 15px;
  height: 15px;
  cursor: pointer;
  flex-shrink: 0;
  margin: 0;
}
.pf-layer-name {
  color: #444;
  user-select: none;
}

/* ---- 专题制图 ---- */
.pf-thematic-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.pf-thematic-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 1.5px solid #e8eaed;
  border-radius: 6px;
  background: #fff;
  font-size: 12px;
  text-align: left;
  cursor: pointer;
  transition: all 0.2s ease;
  color: #444;
}
.pf-thematic-btn:hover {
  border-color: #4264fb;
  background: #f5f7ff;
  transform: translateX(2px);
}
.pf-thematic-btn.active {
  border-color: #4264fb;
  background: #4264fb;
  color: #fff;
  font-weight: 600;
  box-shadow: 0 2px 8px rgba(66,100,251,0.3);
}
.pf-thematic-icon {
  font-size: 15px;
  flex-shrink: 0;
}
.pf-thematic-hint {
  font-size: 11px;
  color: #4264fb;
  margin-top: 8px;
  padding: 8px 10px;
  background: #edf0ff;
  border-radius: 6px;
  border-left: 3px solid #4264fb;
  line-height: 1.5;
}

/* ---- 交互工具 ---- */
.pf-tool-btns {
  display: flex;
  gap: 6px;
  margin-bottom: 12px;
}
.pf-tool-btn {
  flex: 1;
  padding: 7px 10px;
  border: 1.5px solid #e8eaed;
  border-radius: 6px;
  background: #fff;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  color: #555;
}
.pf-tool-btn:hover {
  border-color: #4264fb;
  color: #4264fb;
  background: #f5f7ff;
}
.pf-tool-btn.active {
  background: #4264fb;
  color: #fff;
  border-color: #4264fb;
  font-weight: 600;
  box-shadow: 0 2px 6px rgba(66,100,251,0.3);
}
.pf-bookmarks h4 {
  margin: 0 0 6px;
  font-size: 12px;
  color: #888;
  font-weight: 500;
}
.pf-bm-list {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.pf-bm-btn {
  padding: 5px 10px;
  border: 1px solid #e8eaed;
  border-radius: 20px;
  background: #fff;
  font-size: 11px;
  color: #555;
  cursor: pointer;
  transition: all 0.2s ease;
}
.pf-bm-btn:hover {
  border-color: #4264fb;
  color: #4264fb;
  background: #f5f7ff;
  transform: translateY(-1px);
  box-shadow: 0 2px 6px rgba(66,100,251,0.15);
}

/* ---- 功能清单 ---- */
.pf-feature-list {
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 12px;
  color: #555;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.pf-feature-list li {
  padding: 4px 10px;
  border-radius: 4px;
  background: #fff;
  border: 1px solid #eef0f3;
  transition: background 0.15s;
}
.pf-feature-list li:hover {
  background: #f5f7ff;
}

/* ---- 技术说明 ---- */
.pf-note p {
  font-size: 12px;
  color: #666;
  margin: 0 0 6px;
}
.pf-note ul {
  margin: 0;
  padding-left: 18px;
  font-size: 11px;
  color: #777;
  line-height: 1.8;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

/* ---- 地图区域 ---- */
.pf-map-area {
  flex: 1;
  position: relative;
  background: #e8eaed;
}

/* ---- 信息面板 (左下角) ---- */
.pf-info-panel {
  position: absolute;
  bottom: 16px;
  left: 16px;
  background: rgba(26,26,46,0.82);
  color: #fff;
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 12px;
  z-index: 10;
  backdrop-filter: blur(8px);
  box-shadow: 0 4px 16px rgba(0,0,0,0.15);
  min-width: 180px;
}
.pf-info-item {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 5px;
}
.pf-info-item:last-child {
  margin-bottom: 0;
}
.pf-info-label {
  opacity: 0.7;
  font-size: 11px;
  min-width: 36px;
}
.pf-info-val {
  font-weight: 600;
  font-family: 'SF Mono', 'Consolas', 'Monaco', monospace;
  font-size: 13px;
}
.pf-info-item.pf-feature {
  border-top: 1px solid rgba(255,255,255,0.2);
  padding-top: 5px;
  margin-top: 5px;
}

/* ---- 测量面板 ---- */
.pf-measure-panel {
  position: absolute;
  bottom: 90px;
  left: 16px;
  background: rgba(26,26,46,0.82);
  color: #fff;
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 12px;
  z-index: 10;
  backdrop-filter: blur(8px);
  box-shadow: 0 4px 16px rgba(0,0,0,0.15);
}

/* ---- 右侧属性面板 ---- */
.pf-right-panel {
  width: 240px;
  flex-shrink: 0;
  background: #fff;
  border-left: 1px solid #e8eaed;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}
.pf-right-panel::-webkit-scrollbar { width: 5px; }
.pf-right-panel::-webkit-scrollbar-track { background: transparent; }
.pf-right-panel::-webkit-scrollbar-thumb { background: #c4c9d0; border-radius: 3px; }
.pf-right-panel-inner {
  padding: 16px;
  flex: 1;
}
.pf-right-panel-inner h3 {
  margin: 0 0 14px;
  font-size: 14px;
  color: #1a1a2e;
  font-weight: 600;
  padding-bottom: 10px;
  border-bottom: 2px solid #eef0f3;
}
.pf-empty-hint {
  font-size: 12px;
  color: #aaa;
  text-align: center;
  padding: 40px 0;
  line-height: 1.6;
  background: #fafbfc;
  border-radius: 6px;
  border: 1px dashed #e0e3e8;
}
.pf-prop-table {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.pf-prop-row {
  display: flex;
  align-items: flex-start;
  padding: 6px 8px;
  font-size: 12px;
  border-radius: 4px;
  transition: background 0.15s;
  border-bottom: 1px solid #f5f5f5;
}
.pf-prop-row:hover {
  background: #f8f9ff;
}
.pf-prop-key {
  width: 90px;
  color: #888;
  flex-shrink: 0;
  font-size: 11px;
}
.pf-prop-val {
  flex: 1;
  color: #1a1a2e;
  font-weight: 500;
  word-break: break-all;
}
</style>
