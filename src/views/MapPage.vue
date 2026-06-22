<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import LeafletMap from '../components/LeafletMap.vue'
import MapToolbar from '../components/MapToolbar.vue'
import SearchBar from '../components/SearchBar.vue'
import GeoPanel from '../components/GeoPanel.vue'
import GeoJSONLoader from '../components/GeoJSONLoader.vue'
import FeatureTable from '../components/FeatureTable.vue'
import LayerPanel from '../components/LayerPanel.vue'
import StyleSwitcher from '../components/StyleSwitcher.vue'
import CoordDisplay from '../components/CoordDisplay.vue'
import { generateClusterData } from '../data/cluster-points.js'
import { useMapStore } from '../stores/mapStore.js'
import { useLayers } from '../composables/useLayers.js'
import { useMeasure } from '../composables/useMeasure.js'
import { useTheme } from '../composables/useTheme.js'
import { useMapControls } from '../composables/useMapControls.js'
import { useTools } from '../composables/useTools.js'

// -- 城市数据源 --
const cities = [
  { name: '北京', lat: 39.9042, lng: 116.4074, zoom: 13 },
  { name: '上海', lat: 31.2304, lng: 121.4737, zoom: 14 },
  { name: '成都', lat: 30.5728, lng: 104.0668, zoom: 14 },
]

// -- 瓦片源选项 --
const tileOptions = [
  { key: 'tdt_vec', label: '天地图矢量' },
  { key: 'tdt_img', label: '天地图影像' },
  { key: 'gaode', label: '高德' },
  { key: 'osm', label: '标准' },
  { key: 'dark', label: '暗色' },
  { key: 'topo', label: '地形' },
  { key: 'gray', label: '简约' },
]

const mapRef = ref(null)
const clickInfo = ref('')

// POI 类型映射（用于图例显示）
const poiTypeMap = {
  school:    { color: '#3498db', label: '学校' },
  hospital:  { color: '#e74c3c', label: '医院' },
  restaurant:{ color: '#f39c12', label: '餐饮' },
  shopping:  { color: '#9b59b6', label: '购物' },
  scenic:    { color: '#2ecc71', label: '景点' },
  parking:   { color: '#95a5a6', label: '停车场' },
  bank:      { color: '#1abc9c', label: '银行' },
  subway:    { color: '#e67e22', label: '地铁' },
}

// -- 地图书签（localStorage 持久化） --
const bookmarks = ref(loadBookmarks())

function loadBookmarks() {
  try { return JSON.parse(localStorage.getItem('map-bookmarks') || '[]') }
  catch { return [] }
}
function saveBookmarksToLS() {
  localStorage.setItem('map-bookmarks', JSON.stringify(bookmarks.value))
}

function saveBookmark(name) {
  const vs = mapRef.value?.getViewState()
  if (!vs) { alert('地图还未初始化'); return }
  if (!name?.trim()) { alert('请输入书签名称'); return }
  if (bookmarks.value.some(b => b.name === name.trim())) { alert('书签名称已存在'); return }
  bookmarks.value.push({ name: name.trim(), ...vs })
  saveBookmarksToLS()
}

function deleteBookmark(idx) {
  bookmarks.value.splice(idx, 1)
  saveBookmarksToLS()
}

function jumpToBookmark(b) {
  mapRef.value?.setCenter(b.lat, b.lng, b.zoom)
}

function onBookmarkInput(e) {
  if (e.key === 'Enter') {
    const v = e.target.value.trim()
    if (v) { saveBookmark(v); e.target.value = '' }
  }
}

const demoMarkers = ref([])   // 保存 onReady 中创建的演示标记引用
const poiMarkers = ref([])    // 保存 POI 标注引用
const poiVisible = ref(true)  // POI 标注显隐
const currentPos = ref([cities[0].lat, cities[0].lng])
const activeCity = ref(cities[0].name)
const sidebarOpen = ref(false)
const mouseLat = ref(null)
const mouseLng = ref(null)
const mapZoom = ref(null)

// -- composables --
const store = useMapStore()
const { theme, toggleTheme } = useTheme()
const { zoomIn, zoomOut, resetNorth, toggleFullscreen, locateMe } = useMapControls(mapRef)
const {
  measureMode, measurePoints, measureMarkers,
  setMeasureMode, addMeasurePoint, removeMeasurePoint, clearMeasure,
} = useMeasure(mapRef)
const {
  loadGeoJSON, loadDemoData, syncToMap,
  onLayerChanged, onLayerVisibilityChange, onLayerZoomTo,
} = useLayers(mapRef)
const { activeTool, cursor, setTool, isMeasuring } = useTools(mapRef)

// -- 工具栏 → 测量联动 --
function onToolChange(toolId) {
  setTool(toolId)
  // 同步测量模式
  if (toolId === 'distance') {
    setMeasureMode('distance')
  } else if (toolId === 'area') {
    setMeasureMode('area')
  } else {
    // 切换到非测量工具时，如果当前在测量中则关闭
    if (measureMode.value !== 'none') {
      clearMeasure()
      measureMode.value = 'none'
    }
  }
}

// -- 地图相关 --
function switchCity(city) {
  currentPos.value = [city.lat, city.lng]
  activeCity.value = city.name
  mapRef.value?.setCenter(city.lat, city.lng, city.zoom)
}

function switchTile(key) {
  store.setTileSource(key)
  mapRef.value?.setTileSource(key)
}

// ========= 样式预设 =========
const STYLE_PRESET_STORAGE = 'gis_style_preset'
const savedStylePreset = localStorage.getItem(STYLE_PRESET_STORAGE) || 'default'
const stylePreset = ref(savedStylePreset)
const stylePresets = ref({})

function switchStylePreset(name) {
  stylePreset.value = name
  localStorage.setItem(STYLE_PRESET_STORAGE, name)
  mapRef.value?.setStylePreset(name)
  // 同步 store 中的 tileSource
  const preset = stylePresets.value[name]
  if (preset) store.setTileSource(preset.tileKey)
}

// ========= 点聚合 =========
const clusterActive = ref(false)
const clusterCount = ref(0)

function loadClusterData() {
  const points = generateClusterData()
  mapRef.value?.addClusterLayer(points)
  clusterActive.value = true
  clusterCount.value = points.length
  // 飞到全国视野
  mapRef.value?.fitBounds([[18, 73], [54, 135]], { padding: [20, 20] })
}

function clearCluster() {
  mapRef.value?.clearClusterLayer()
  clusterActive.value = false
  clusterCount.value = 0
}

function onReady(map) {
  store.setMapInstance(map)
  mapZoom.value = map.getZoom()
  // 获取样式预设列表
  stylePresets.value = mapRef.value?.getStylePresets() || {}
  // 保存引用以便清理
  demoMarkers.value.push(
    mapRef.value?.addMarker(39.9042, 116.4074).bindPopup('<b>北京</b><br/>首都').openPopup(),
    mapRef.value?.addMarker(39.915, 116.404).bindPopup('故宫'),
    mapRef.value?.addCircle(39.92, 116.39, 800, {
      color: '#e74c3c',
      fillColor: '#e74c3c',
      fillOpacity: 0.3,
    }).bindPopup('示例圆形区域'),
  )
}

function onClick(e) {
  clickInfo.value = `点击坐标: ${e.latlng.lat.toFixed(6)}, ${e.latlng.lng.toFixed(6)}`
  if (measureMode.value !== 'none') {
    addMeasurePoint(e.latlng.lat, e.latlng.lng)
  }
}

function onMouseMove(e) {
  mouseLat.value = e.latlng.lat
  mouseLng.value = e.latlng.lng
}

function onZoomEnd(z) {
  mapZoom.value = z
}

/** 底图切换（用户点击 L.control.layers 时同步到 Pinia） */
function onTileChange(key) {
  store.setTileSource(key)
}

function onSearchResult({ lat, lng, name }) {
  mapRef.value?.setCenter(lat, lng, 15)
  mapRef.value?.addMarker(lat, lng).bindPopup(`<b>${name}</b>`).openPopup()
  activeCity.value = ''
  clickInfo.value = `搜索结果: ${lat.toFixed(6)}, ${lng.toFixed(6)}`
}

function onGeoJSONLoaded(data) {
  loadGeoJSON(data)
}

// -- 分级设色控制 --
const choroField = ref('')
const choroActive = ref(false)
const choroAppliedField = ref('')
const choroFieldLabel = computed(() => {
  const m = { density: '人口密度', population: '人口 (万)', area_km2: '面积 (km²)' }
  return m[choroAppliedField.value] || ''
})

function onApplyChoro() {
  if (!choroField.value) return
  const ok = mapRef.value?.applyChoropleth(choroField.value)
  if (ok) {
    choroActive.value = true
    choroAppliedField.value = choroField.value
  }
}

function onClearChoro() {
  mapRef.value?.clearChoropleth()
  choroActive.value = false
  choroAppliedField.value = ''
}

// 切换演示数据时自动清除分级设色
const _origOnChoroLoaded = onGeoJSONLoaded
onGeoJSONLoaded = function(data) {
  choroActive.value = false
  choroAppliedField.value = ''
  symActive.value = false
  symAppliedField.value = ''
  _origOnChoroLoaded(data)
}

// -- 比例符号控制 --
const symField = ref('')
const symActive = ref(false)
const symAppliedField = ref('')
const symFieldLabel = computed(() => {
  const m = { density: '人口密度', population: '人口 (万)', area_km2: '面积 (km²)' }
  return m[symAppliedField.value] || ''
})

function onApplySym() {
  if (!symField.value) return
  const ok = mapRef.value?.applyProportionalSymbols(symField.value)
  if (ok) {
    symActive.value = true
    symAppliedField.value = symField.value
  }
}

function onClearSym() {
  mapRef.value?.clearProportionalSymbols()
  symActive.value = false
  symAppliedField.value = ''
}

// -- 要素过滤控制 --
const filterField = ref('')
const filterOp = ref('>=')
const filterValue = ref(0)
const filterActive = ref(false)
const filterTotal = ref(0)
const filterVisible = ref(0)
const filterFiltered = ref(0)
const rawGeoJSONData = ref(null)

const canFilter = computed(() => filterField.value && filterValue.value !== '' && filterValue.value !== null)

// 监听 GeoJSON 数据加载，统计总数
const _origFilterLoaded = onGeoJSONLoaded
onGeoJSONLoaded = function(data) {
  filterActive.value = false
  filterField.value = ''
  filterVisible.value = 0
  filterFiltered.value = 0
  const raw = mapRef.value?.getRawData()
  rawGeoJSONData.value = raw
  filterTotal.value = raw?.features?.length || 0
  _origFilterLoaded(data)
}

function onApplyFilter() {
  if (!canFilter.value) return
  const prop = filterField.value
  const op = filterOp.value
  const val = Number(filterValue.value)
  const fns = {
    '>=': (a, b) => a >= b,
    '<=': (a, b) => a <= b,
    '>':  (a, b) => a > b,
    '<':  (a, b) => a < b,
    '==': (a, b) => a === b,
  }
  const fn = fns[op]
  if (!fn) return
  const filterFn = (feature) => {
    const v = feature.properties?.[prop]
    return v != null && typeof v === 'number' && fn(v, val)
  }
  const result = mapRef.value?.setGeoJSONFilter(filterFn)
  if (result) {
    filterActive.value = true
    filterTotal.value = result.total
    filterVisible.value = result.visible
    filterFiltered.value = result.filtered
  }
}

function onClearFilter() {
  mapRef.value?.clearGeoJSONFilter()
  filterActive.value = false
  const raw = mapRef.value?.getRawData()
  filterTotal.value = raw?.features?.length || 0
  filterVisible.value = 0
  filterFiltered.value = 0
}

// -- POI 标注控制 --
function loadDemoPOI() {
  const data = mapRef.value?.getDemoPOIData()
  if (!data) return
  // 先清除旧的 POI
  clearPOI()
  poiMarkers.value = mapRef.value?.addPOICollection(data) || []
}

function clearPOI() {
  poiMarkers.value.forEach((m) => m?.remove?.())
  poiMarkers.value = []
  mapRef.value?.clearPOIs()
}

function togglePOI() {
  poiVisible.value = !poiVisible.value
  // 用图层管理方式控制所有 POI 的显示/隐藏
  poiMarkers.value.forEach((m) => {
    if (poiVisible.value) {
      m.addTo(mapRef.value?.getMap())
    } else {
      m.remove()
    }
  })
}

function toggleSidebar() {
  sidebarOpen.value = !sidebarOpen.value
}

// -- 初始化：预加载演示数据 --
onMounted(() => {
  setTimeout(() => {
    loadDemoData()
    loadDemoPOI()
  }, 500)
})

// -- 清理：移除演示标记 --
onUnmounted(() => {
  demoMarkers.value.forEach((m) => m?.remove?.())
  demoMarkers.value = []
  clearPOI()
})
</script>

<template>
  <div class="app">
    <main class="map-container">
      <LeafletMap
        ref="mapRef"
        :center="currentPos"
        :zoom="13"
        :show-scale="true"
        :tile-source="store.activeTile"
        :cursor="cursor"
        @ready="onReady"
        @click="onClick"
        @mousemove="onMouseMove"
        @zoomend="onZoomEnd"
        @tilechange="onTileChange"
      />
    </main>

    <!-- 浮动工具栏：地图左侧 -->
    <MapToolbar
      :active-tool="activeTool"
      :measure-mode="measureMode"
      @select-tool="onToolChange"
    />

    <header class="topbar">
      <span class="topbar-icon">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10A15.3 15.3 0 0 1 12 2z"/>
        </svg>
      </span>
      <h1 class="topbar-title">GIS Map Viewer</h1>
      <div class="topbar-divider" />
      <button class="hamburger" @click="toggleSidebar" title="切换面板">
        <span></span><span></span><span></span>
      </button>
      <nav class="topbar-nav">
        <button v-for="city in cities" :key="city.name"
          :class="{ active: activeCity === city.name }"
          @click="switchCity(city)">
          <span class="btn-icon-dot" />{{ city.name }}
        </button>
      </nav>
      <div class="topbar-spacer" />
      <div class="toolbar-actions">
        <button class="tb-btn theme-toggle" @click="toggleTheme" :title="theme === 'light' ? '切换深色主题' : '切换浅色主题'">
          <span class="theme-icon-moon">&#x263E;</span>
          <span class="theme-icon-sun">&#x2600;</span>
        </button>
        <button class="tb-btn" @click="locateMe" title="定位当前位置">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>
          </svg>
        </button>
        <button class="tb-btn" @click="toggleFullscreen" title="全屏">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>
          </svg>
        </button>
      </div>
    </header>

    <aside :class="['sidebar', { open: sidebarOpen }]">
      <section class="panel">
        <h2 class="panel-title">地名搜索</h2>
        <SearchBar @select="onSearchResult" />
      </section>
      <section class="panel">
        <h2 class="panel-title">GeoJSON 加载</h2>
        <GeoJSONLoader @loaded="onGeoJSONLoaded" />
      </section>
      <section class="panel" v-if="store.geojsonData">
        <h2 class="panel-title">分级设色</h2>
        <div class="choro-controls">
          <select v-model="choroField" class="choro-select">
            <option value="">— 选择字段 —</option>
            <option value="density">人口密度</option>
            <option value="population">人口 (万)</option>
            <option value="area_km2">面积 (km²)</option>
          </select>
          <div class="choro-actions">
            <button class="choro-btn apply" :disabled="!choroField" @click="onApplyChoro">
              {{ choroActive && choroField === choroAppliedField ? '✓ 已应用' : '设为分级' }}
            </button>
            <button class="choro-btn clear" :disabled="!choroActive" @click="onClearChoro">
              清除
            </button>
          </div>
          <div v-if="choroActive" class="choro-status">
            <span class="choro-dot"></span>
            当前: {{ choroFieldLabel }}
          </div>
        </div>
      </section>
      <section class="panel" v-if="store.geojsonData">
        <h2 class="panel-title">比例符号</h2>
        <div class="sym-controls">
          <select v-model="symField" class="sym-select">
            <option value="">— 选择字段 —</option>
            <option value="density">人口密度</option>
            <option value="population">人口 (万)</option>
            <option value="area_km2">面积 (km²)</option>
          </select>
          <div class="sym-actions">
            <button class="sym-btn apply" :disabled="!symField" @click="onApplySym">
              {{ symActive && symField === symAppliedField ? '✓ 已应用' : '生成符号' }}
            </button>
            <button class="sym-btn clear" :disabled="!symActive" @click="onClearSym">
              清除
            </button>
          </div>
          <div v-if="symActive" class="sym-status">
            <span class="sym-dot"></span>
            当前: {{ symFieldLabel }}
          </div>
        </div>
      </section>
      <section class="panel" v-if="store.geojsonData && rawGeoJSONData">
        <h2 class="panel-title">要素过滤</h2>
        <div class="filter-controls">
          <div class="filter-row">
            <select v-model="filterField" class="filter-select filter-half">
              <option value="">选择字段</option>
              <option value="population">人口 (万)</option>
              <option value="area_km2">面积 (km²)</option>
              <option value="score">评分</option>
              <option value="density">人口密度</option>
            </select>
            <select v-model="filterOp" class="filter-select filter-op">
              <option value=">=">≥</option>
              <option value="<=">≤</option>
              <option value=">">&gt;</option>
              <option value="<">&lt;</option>
              <option value="==">=</option>
            </select>
          </div>
          <div class="filter-row">
            <input v-model="filterValue" type="number" class="filter-input" placeholder="阈值" />
            <span class="filter-total">共 <b>{{ filterTotal }}</b> 项</span>
          </div>
          <div class="filter-actions">
            <button class="filter-btn apply" :disabled="!canFilter" @click="onApplyFilter">
              过滤
            </button>
            <button class="filter-btn clear" :disabled="!filterActive" @click="onClearFilter">
              重置
            </button>
          </div>
          <div v-if="filterActive" class="filter-status">
            <span class="filter-dot"></span>
            显示 {{ filterVisible }}/{{ filterTotal }} 项 (过滤 {{ filterFiltered }})
          </div>
          <div v-if="filterActive && filterVisible === 0" class="filter-warn">
            ⚠ 无要素满足条件
          </div>
        </div>
      </section>
      <section class="panel" v-if="store.geojsonData">
        <h2 class="panel-title">要素集合处理</h2>
        <FeatureTable :data="store.geojsonData" />
      </section>
      <section class="panel">
        <h2 class="panel-title">
          图层管理
          <span class="panel-badge" v-if="store.totalCount">{{ store.visibleCount }}/{{ store.totalCount }}</span>
        </h2>
        <LayerPanel
          :manager="store.manager.value"
          :layers="store.layers"
          @visibility-change="onLayerVisibilityChange"
          @layer-changed="onLayerChanged"
          @zoom-to="onLayerZoomTo"
        />
      </section>
      <section class="panel">
        <h2 class="panel-title">GIS 测量</h2>
        <div class="measure-toggle">
          <button :class="['measure-btn', { active: measureMode === 'distance' }]" @click="setMeasureMode('distance')">距离</button>
          <button :class="['measure-btn', { active: measureMode === 'area' }]" @click="setMeasureMode('area')">面积</button>
        </div>
        <GeoPanel v-if="measureMode !== 'none'" :mode="measureMode" :points="measurePoints" @clear="clearMeasure" @remove-point="removeMeasurePoint" />
        <div v-else class="geo-empty-hint">点击上方按钮开始测量</div>
      </section>
      <div class="panel">
        <StyleSwitcher
          :presets="stylePresets"
          :active="stylePreset"
          @select="switchStylePreset"
        />
      </div>
      <div class="panel">
        <h2 class="panel-title">点聚合</h2>
        <div class="cluster-controls">
          <button class="cluster-btn cluster-btn-load" :disabled="clusterActive" @click="loadClusterData">
            {{ clusterActive ? '✓ 已加载' : '加载聚合数据' }}
          </button>
          <button class="cluster-btn cluster-btn-clear" :disabled="!clusterActive" @click="clearCluster">
            清除
          </button>
        </div>
        <div v-if="clusterActive" class="cluster-status">
          <span class="cluster-dot active"></span>
          共 {{ clusterCount }} 个点，滚动缩放查看聚合效果
        </div>
        <div v-else class="cluster-hint">
          点击加载 800+ 个随机点，测试聚合效果
        </div>
      </div>
      <section class="panel">
        <h2 class="panel-title">POI 标注</h2>
        <div class="poi-controls">
          <button class="poi-btn poi-btn-load" @click="loadDemoPOI">加载示例 POI</button>
          <button class="poi-btn poi-btn-clear" @click="clearPOI">清除</button>
          <label class="poi-toggle">
            <input type="checkbox" :checked="poiVisible" @change="togglePOI" />
            <span>显示 POI</span>
          </label>
        </div>
        <div class="poi-count" v-if="poiMarkers.length">
          共 {{ poiMarkers.length }} 个标注
        </div>
      </section>
      <section class="panel">
        <h2 class="panel-title">地图书签</h2>
        <div class="bookmark-input">
          <input type="text" placeholder="输入书签名称，回车保存" @keydown="onBookmarkInput" />
        </div>
        <div v-if="!bookmarks.length" class="bookmark-empty">暂无书签</div>
        <div v-else class="bookmark-list">
          <div v-for="(b, i) in bookmarks" :key="b.name" class="bookmark-item" @click="jumpToBookmark(b)">
            <span class="bookmark-icon">&#x1F516;</span>
            <span class="bookmark-name">{{ b.name }}</span>
            <span class="bookmark-zoom">z{{ b.zoom }}</span>
            <button class="bookmark-del" @click.stop="deleteBookmark(i)" title="删除书签">&times;</button>
          </div>
        </div>
      </section>
      <section class="panel">
        <h2 class="panel-title">图例</h2>
        <div class="legend">
          <div class="legend-item"><span class="legend-symbol" style="background:#e74c3c"></span><span>示例区域</span></div>
          <div class="legend-item"><span class="legend-symbol" style="background:#2980b9"></span><span>标记点</span></div>
        </div>
        <div class="legend legend-poi">
          <div class="legend-item" v-for="(cfg, key) in poiTypeMap" :key="key">
            <span class="legend-symbol legend-poi-dot" :style="{ background: cfg.color }"></span>
            <span>{{ cfg.label }}</span>
          </div>
        </div>
      </section>
    </aside>

    <footer class="statusbar">
      <CoordDisplay :lat="mouseLat" :lng="mouseLng" :zoom="mapZoom" />
      <span class="status-divider" />
      <span class="status-layer" v-if="store.totalCount">图层 {{ store.visibleCount }}/{{ store.totalCount }}</span>
      <span class="status-copyright">&copy; 2026 GIS Map Viewer | Tile data &copy; OpenStreetMap contributors</span>
    </footer>

    <div class="zoom-control">
      <button class="zoom-btn" @click="zoomIn" title="放大 (Ctrl++)">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        <span class="zoom-label">放大</span>
      </button>
      <div class="zoom-divider" />
      <button class="zoom-btn" @click="zoomOut" title="缩小 (Ctrl+-)">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="5" y1="12" x2="19" y2="12"/></svg>
        <span class="zoom-label">缩小</span>
      </button>
      <div class="zoom-divider" />
      <button class="zoom-btn" @click="resetNorth" title="复位正北">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 19V5m-7 7l7-7 7 7"/><circle cx="12" cy="12" r="10"/></svg>
        <span class="zoom-label">复位</span>
      </button>
    </div>
  </div>
</template>

<style>
/* 测量标记样式 */
.measure-marker {
  background: transparent !important;
  border: none !important;
}
.measure-marker span {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  background: var(--color-accent);
  color: #fff;
  border-radius: 50%;
  font-size: 11px;
  font-weight: 700;
  box-shadow: 0 2px 6px rgba(0,0,0,0.3);
}

/* 测量距离标签 */
.measure-label { background: transparent !important; border: none !important; }
.measure-label-text {
  display: inline-block;
  padding: 1px 5px;
  background: rgba(231,76,60,0.85);
  color: #fff;
  font-size: 10px;
  font-weight: 600;
  border-radius: 3px;
  white-space: nowrap;
  font-family: Consolas, monospace;
  transform: translate(-50%, -100%);
}

/* POI 标注图标容器 */
.poi-marker {
  background: transparent !important;
  border: none !important;
}

/* POI Popup 样式 */
.poi-popup-wrapper .leaflet-popup-content-wrapper {
  border-radius: 8px;
  padding: 2px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.15);
}
.poi-popup-wrapper .leaflet-popup-content {
  margin: 10px 12px;
}
.poi-popup {
  font-family: -apple-system, BlinkMacSystemFont, sans-serif;
}
.poi-popup-header {
  display: flex;
  align-items: center;
  gap: 6px;
}

/* POI Tooltip 样式 */
.poi-tooltip {
  background: rgba(0,0,0,0.75) !important;
  color: #fff !important;
  border: none !important;
  border-radius: 4px !important;
  padding: 4px 10px !important;
  font-size: 12px !important;
  font-weight: 500 !important;
  box-shadow: 0 2px 8px rgba(0,0,0,0.3) !important;
  white-space: nowrap;
}
.poi-tooltip::before {
  border-top-color: rgba(0,0,0,0.75) !important;
}

/* ----- 分级设色图例 (Choropleth Legend) ----- */
.choro-legend {
  background: rgba(255,255,255,0.95);
  padding: 10px 12px;
  border-radius: 6px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.15);
  font-family: -apple-system, BlinkMacSystemFont, sans-serif;
  min-width: 140px;
}
.choro-legend-title {
  font-size: 13px;
  font-weight: 700;
  color: #2c3e50;
  margin-bottom: 6px;
  padding-bottom: 4px;
  border-bottom: 1px solid #eee;
}
.choro-legend-scale {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.choro-legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
}
.choro-legend-color {
  display: inline-block;
  width: 18px;
  height: 14px;
  border-radius: 2px;
  border: 1px solid rgba(0,0,0,0.1);
  flex-shrink: 0;
}
.choro-legend-label {
  font-size: 11px;
  color: #555;
  white-space: nowrap;
}
.choro-legend-note {
  font-size: 10px;
  color: #aaa;
  margin-top: 5px;
  padding-top: 4px;
  border-top: 1px solid #f0f0f0;
  text-align: center;
}

/* ----- 比例符号图例 (Symbol Legend) ----- */
.sym-legend {
  background: rgba(255,255,255,0.95);
  padding: 10px 12px;
  border-radius: 6px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.15);
  font-family: -apple-system, BlinkMacSystemFont, sans-serif;
  min-width: 120px;
}
.sym-legend-title {
  font-size: 13px;
  font-weight: 700;
  color: #2c3e50;
  margin-bottom: 6px;
  padding-bottom: 4px;
  border-bottom: 1px solid #eee;
}
.sym-legend-scale {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.sym-legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
}
.sym-legend-dot-wrap {
  width: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.sym-legend-dot {
  display: block;
  border-radius: 50%;
  background: rgba(231,76,60,0.55);
  border: 2px solid #e74c3c;
}
.sym-legend-label {
  font-size: 11px;
  color: #555;
  white-space: nowrap;
}

/* 比例符号 Tooltip */
.sym-tooltip {
  background: rgba(231,76,60,0.9) !important;
  color: #fff !important;
  border: none !important;
  border-radius: 4px !important;
  padding: 5px 10px !important;
  font-size: 12px !important;
  font-weight: 500 !important;
  box-shadow: 0 2px 8px rgba(0,0,0,0.3) !important;
  white-space: nowrap;
  line-height: 1.5;
}
.sym-tooltip::before {
  border-top-color: rgba(231,76,60,0.9) !important;
}
</style>

<style scoped>
.app {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: var(--color-bg);
}

.map-container {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

/* 工具栏定位：浮动在左侧 */
:deep(.mt) {
  position: absolute;
  left: 10px;
  top: 50%;
  transform: translateY(-50%);
  z-index: 999;
}

.topbar {
  position: absolute;
  top: 10px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 0;
  padding: 0 6px 0 12px;
  height: 36px;
  background: var(--color-topbar-bg);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  color: var(--color-topbar-text);
  border-radius: 10px;
  box-shadow: var(--shadow-lg);
  z-index: 1000;
  transition: box-shadow 0.3s ease, background 0.3s ease;
}

.topbar:hover {
  box-shadow: var(--shadow-xl);
}

.topbar-icon {
  display: flex;
  align-items: center;
  color: var(--color-accent);
  margin-right: 6px;
  animation: pulse-icon 3s ease-in-out infinite;
}

@keyframes pulse-icon {
  0%, 100% { opacity: 0.7; transform: scale(1); }
  50%      { opacity: 1;   transform: scale(1.08); }
}

.topbar-title {
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.4px;
  white-space: nowrap;
  background: linear-gradient(135deg, var(--color-topbar-text), var(--color-accent));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.topbar-divider {
  width: 1px;
  height: 18px;
  background: var(--color-divider);
  margin: 0 10px;
  flex-shrink: 0;
}

.topbar-nav {
  display: flex;
  gap: 3px;
}

.topbar-nav button {
  position: relative;
  padding: 4px 12px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--color-topbar-btn);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
}

.topbar-nav button::before {
  content: '';
  position: absolute;
  inset: 0;
  background: var(--color-divider);
  border-radius: 6px;
  opacity: 0;
  transition: opacity 0.25s ease;
}

.topbar-nav button:hover::before {
  opacity: 1;
}

.topbar-nav button:hover {
  color: var(--color-topbar-text);
  transform: translateY(-1px);
}

.topbar-nav button:active {
  transform: translateY(0) scale(0.97);
}

.topbar-nav button.active {
  background: var(--color-accent-bg);
  color: var(--color-accent);
  box-shadow: 0 0 12px rgba(233, 69, 96, 0.25);
}

.topbar-nav button.active::after {
  content: '';
  position: absolute;
  bottom: 2px;
  left: 50%;
  transform: translateX(-50%);
  width: 16px;
  height: 2px;
  background: var(--color-accent);
  border-radius: 1px;
}

/* ----- POI 标注控件 ----- */
.poi-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}
.poi-btn {
  padding: 4px 12px;
  border: 1px solid var(--color-divider);
  border-radius: 6px;
  background: var(--color-bg);
  color: var(--color-text);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}
.poi-btn:hover {
  background: var(--color-divider);
}
.poi-btn-load {
  border-color: #2ecc71;
  color: #2ecc71;
}
.poi-btn-load:hover {
  background: #2ecc71;
  color: #fff;
}
.poi-btn-clear {
  border-color: #e74c3c;
  color: #e74c3c;
}
.poi-btn-clear:hover {
  background: #e74c3c;
  color: #fff;
}
.poi-toggle {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  cursor: pointer;
  color: var(--color-text);
}
.poi-count {
  margin-top: 6px;
  font-size: 12px;
  color: var(--color-text-secondary);
}
.legend-poi {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--color-divider);
}
.legend-poi-dot {
  border-radius: 50% !important;
  width: 10px !important;
  height: 10px !important;
}

.btn-icon-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  margin-right: 5px;
  vertical-align: middle;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.topbar-nav button:hover .btn-icon-dot {
  transform: scale(1.5);
  box-shadow: 0 0 6px currentColor;
}

.topbar-spacer {
  flex: 1;
}

.toolbar-actions {
  display: flex;
  gap: 2px;
  padding-left: 6px;
  border-left: 1px solid var(--color-divider);
  margin-left: 4px;
}

.tb-btn {
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--color-toolbar-btn);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.tb-btn:hover {
  background: var(--color-divider);
  color: var(--color-topbar-text);
  transform: scale(1.1);
}

.tb-btn:active {
  transform: scale(0.93);
  background: var(--color-divider);
}

.theme-toggle {
  font-size: 18px;
  line-height: 1;
}

.theme-icon-sun { display: none; }
.theme-icon-moon { display: inline; }

[data-theme="dark"] .theme-icon-sun { display: inline; }
[data-theme="dark"] .theme-icon-moon { display: none; }

.sidebar {
  position: absolute;
  top: 56px;
  left: 10px;
  width: 180px;
  background: var(--color-sidebar-bg);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-radius: 10px;
  box-shadow: var(--shadow-md);
  overflow-y: auto;
  padding: 10px;
  z-index: 999;
  max-height: calc(100vh - 80px);
  transition: box-shadow 0.3s ease, background 0.3s ease;
}

.sidebar:hover {
  box-shadow: var(--shadow-lg);
}

.panel {
  margin-bottom: 12px;
}

.panel-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--color-sidebar-title);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 6px;
  padding-bottom: 3px;
  border-bottom: 1px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.panel-badge {
  font-size: 10px;
  font-weight: 500;
  color: var(--color-accent);
  background: var(--color-accent-bg);
  padding: 1px 6px;
  border-radius: 3px;
  text-transform: none;
  letter-spacing: 0;
}

.tile-list {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
}

.tile-btn {
  position: relative;
  padding: 6px 0;
  border: 1px solid var(--color-tile-btn-border);
  border-radius: 4px;
  background: var(--color-tile-btn-bg);
  color: var(--color-tile-btn-text);
  font-size: 12px;
  cursor: pointer;
  text-align: center;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
}

.tile-btn::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, var(--color-accent-bg), var(--color-accent));
  opacity: 0;
  transition: opacity 0.25s ease;
  z-index: 0;
}

.tile-btn:hover {
  border-color: var(--color-text-muted);
  transform: translateY(-1px);
  box-shadow: var(--shadow-sm);
}

.tile-btn:active {
  transform: translateY(0) scale(0.96);
}

.tile-btn.active {
  background: var(--color-accent-bg);
  color: var(--color-accent);
  border-color: var(--color-accent-bg);
  font-weight: 600;
  box-shadow: 0 0 10px rgba(233,69,96,0.2);
}

.legend {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--color-legend-text);
}

.legend-symbol {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  flex-shrink: 0;
}

.measure-toggle {
  display: flex;
  gap: 4px;
  margin-bottom: 6px;
}

.measure-btn {
  flex: 1;
  padding: 4px 0;
  border: 1px solid var(--color-tile-btn-border);
  border-radius: 4px;
  background: var(--color-tile-btn-bg);
  color: var(--color-tile-btn-text);
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.measure-btn:hover {
  background: var(--color-tile-btn-hover);
  border-color: var(--color-text-muted);
}

.measure-btn.active {
  background: var(--color-accent-bg);
  color: var(--color-accent);
  border-color: var(--color-accent-bg);
  font-weight: 600;
}

.geo-empty-hint {
  color: var(--color-text-muted);
  font-size: 11px;
  font-style: italic;
}

.statusbar {
  position: absolute;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 4px 14px;
  min-height: 26px;
  background: var(--color-statusbar-bg);
  backdrop-filter: blur(8px);
  border-radius: 6px;
  color: var(--color-statusbar-text);
  font-size: 11px;
  box-shadow: var(--shadow-sm);
  z-index: 1000;
  white-space: nowrap;
  transition: background 0.3s ease;
}

.status-coord {
  font-family: 'Consolas', 'Courier New', monospace;
}

.status-divider {
  width: 1px;
  height: 14px;
  background: var(--color-text-muted);
  opacity: 0.3;
}

.status-layer {
  font-size: 10px;
  color: var(--color-accent);
  font-weight: 500;
}

.status-copyright {
  opacity: 0.5;
}

.zoom-control {
  position: absolute;
  right: 12px;
  bottom: 48px;
  display: flex;
  flex-direction: column;
  background: var(--color-zoom-bg);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-radius: 10px;
  box-shadow: var(--shadow-md);
  z-index: 999;
  overflow: hidden;
  transition: box-shadow 0.3s ease, background 0.3s ease;
}

.zoom-control:hover {
  box-shadow: var(--shadow-lg);
}

.zoom-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  width: auto;
  height: 36px;
  padding: 0 12px 0 10px;
  border: none;
  background: transparent;
  color: var(--color-zoom-text);
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  white-space: nowrap;
}

.zoom-btn:hover {
  background: var(--color-zoom-hover);
  color: var(--color-accent);
}

.zoom-btn:active {
  transform: scale(0.96);
  background: var(--color-zoom-hover);
  transition: transform 0.08s ease;
}

.zoom-label {
  font-size: 12px;
  font-weight: 500;
}

.zoom-divider {
  height: 1px;
  background: var(--color-border);
  margin: 0 auto;
  width: calc(100% - 20px);
}

.hamburger {
  display: none;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 3px;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
  padding: 0;
  transition: background 0.2s ease;
  flex-shrink: 0;
}

.hamburger:hover {
  background: var(--color-divider);
}

.hamburger span {
  display: block;
  width: 16px;
  height: 2px;
  background: var(--color-topbar-btn);
  border-radius: 1px;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

@media (max-width: 768px) {
  .topbar {
    left: 8px;
    right: 8px;
    transform: none;
    height: 34px;
    padding: 0 4px 0 10px;
  }
  .topbar-title {
    font-size: 12px;
  }
  .topbar-nav button {
    padding: 3px 8px;
    font-size: 11px;
  }
  .topbar-divider {
    margin: 0 6px;
  }
  .sidebar {
    width: 160px;
    padding: 8px;
    top: 50px;
  }
  .statusbar {
    font-size: 10px;
    gap: 12px;
    padding: 2px 10px;
    height: 20px;
  }
}

@media (max-width: 576px) {
  .hamburger {
    display: flex;
  }
  .topbar-nav {
    display: none;
  }
  .topbar {
    left: 6px;
    right: 6px;
    top: 6px;
    height: 32px;
    padding: 0 3px 0 8px;
    border-radius: 8px;
  }
  .topbar-title {
    font-size: 11px;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100px;
  }
  .topbar-divider {
    margin: 0 4px;
  }
  .tb-btn {
    width: 26px;
    height: 26px;
  }
  .theme-toggle {
    font-size: 15px;
  }
  .sidebar {
    position: fixed;
    top: 0;
    left: 0;
    bottom: 0;
    width: 240px;
    max-height: 100vh;
    border-radius: 0;
    padding: 48px 12px 12px;
    transform: translateX(-100%);
    transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    z-index: 1001;
    overflow-y: auto;
  }
  .sidebar.open {
    transform: translateX(0);
  }
  .sidebar.open::before {
    content: '';
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.35);
    z-index: -1;
  }
  .panel-title {
    font-size: 11px;
  }
  .statusbar {
    left: 6px;
    right: 6px;
    transform: none;
    bottom: 6px;
    font-size: 10px;
    gap: 0;
    padding: 2px 8px;
    height: 18px;
    border-radius: 4px;
  }
  .status-copyright {
    display: none;
  }
  .zoom-control {
    right: 8px;
    bottom: 34px;
    border-radius: 8px;
  }
  .zoom-btn {
    height: 30px;
    padding: 0 8px 0 6px;
  }
  .zoom-label {
    font-size: 10px;
  }
  .zoom-btn svg {
    width: 13px;
    height: 13px;
  }
}

/* ----- 地图书签 ----- */
.bookmark-input input {
  width: 100%;
  box-sizing: border-box;
  padding: 5px 8px;
  border: 1px solid var(--color-divider);
  border-radius: 4px;
  background: var(--color-bg);
  color: var(--color-text);
  font-size: 12px;
  outline: none;
  transition: border-color 0.2s;
}
.bookmark-input input:focus {
  border-color: var(--color-accent);
}
.bookmark-empty {
  font-size: 11px;
  color: var(--color-text-muted);
  font-style: italic;
  padding: 4px 0;
}
.bookmark-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 2px;
}
.bookmark-item {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 6px;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.2s;
  font-size: 12px;
  color: var(--color-text);
}
.bookmark-item:hover {
  background: var(--color-divider);
}
.bookmark-icon {
  font-size: 12px;
  flex-shrink: 0;
}
.bookmark-name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bookmark-zoom {
  font-size: 10px;
  color: var(--color-text-muted);
  font-family: Consolas, monospace;
  flex-shrink: 0;
}
.bookmark-del {
  width: 16px;
  height: 16px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--color-text-muted);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  line-height: 1;
  flex-shrink: 0;
  transition: all 0.2s;
}
.bookmark-del:hover {
  background: #e74c3c;
  color: #fff;
}

/* ----- 分级设色控制面板 ----- */
.choro-controls {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.choro-select {
  width: 100%;
  padding: 4px 6px;
  border: 1px solid var(--color-border-light);
  border-radius: 4px;
  background: var(--color-bg);
  color: var(--color-text);
  font-size: 12px;
  outline: none;
  cursor: pointer;
}
.choro-select:focus {
  border-color: #3498db;
}
.choro-actions {
  display: flex;
  gap: 4px;
}
.choro-btn {
  flex: 1;
  padding: 4px 0;
  border: 1px solid var(--color-border-light);
  border-radius: 4px;
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s;
  background: var(--color-bg);
  color: var(--color-text);
}
.choro-btn.apply {
  border-color: #27ae60;
  color: #27ae60;
}
.choro-btn.apply:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.choro-btn.apply:not(:disabled):hover {
  background: #27ae60;
  color: #fff;
}
.choro-btn.clear {
  border-color: #e74c3c;
  color: #e74c3c;
}
.choro-btn.clear:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.choro-btn.clear:not(:disabled):hover {
  background: #e74c3c;
  color: #fff;
}
.choro-status {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: var(--color-text-muted);
  padding: 2px 0;
}
.choro-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #27ae60;
  flex-shrink: 0;
}

/* ----- 比例符号控制面板 ----- */
.sym-controls {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.sym-select {
  width: 100%;
  padding: 4px 6px;
  border: 1px solid var(--color-border-light);
  border-radius: 4px;
  background: var(--color-bg);
  color: var(--color-text);
  font-size: 12px;
  outline: none;
  cursor: pointer;
}
.sym-select:focus {
  border-color: #e74c3c;
}
.sym-actions {
  display: flex;
  gap: 4px;
}
.sym-btn {
  flex: 1;
  padding: 4px 0;
  border: 1px solid var(--color-border-light);
  border-radius: 4px;
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s;
  background: var(--color-bg);
  color: var(--color-text);
}
.sym-btn.apply {
  border-color: #e74c3c;
  color: #e74c3c;
}
.sym-btn.apply:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.sym-btn.apply:not(:disabled):hover {
  background: #e74c3c;
  color: #fff;
}
.sym-btn.clear {
  border-color: #7f8c8d;
  color: #7f8c8d;
}
.sym-btn.clear:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.sym-btn.clear:not(:disabled):hover {
  background: #7f8c8d;
  color: #fff;
}
.sym-status {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: var(--color-text-muted);
  padding: 2px 0;
}
.sym-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #e74c3c;
  flex-shrink: 0;
}

/* ----- 要素过滤控制面板 ----- */
.filter-controls {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.filter-row {
  display: flex;
  gap: 4px;
  align-items: center;
}
.filter-select {
  padding: 4px 6px;
  border: 1px solid var(--color-border-light);
  border-radius: 4px;
  background: var(--color-bg);
  color: var(--color-text);
  font-size: 12px;
  outline: none;
  cursor: pointer;
}
.filter-select:focus {
  border-color: #8e44ad;
}
.filter-half { flex: 1; }
.filter-op { width: 56px; text-align: center; }
.filter-input {
  flex: 1;
  padding: 4px 6px;
  border: 1px solid var(--color-border-light);
  border-radius: 4px;
  background: var(--color-bg);
  color: var(--color-text);
  font-size: 12px;
  outline: none;
}
.filter-input:focus {
  border-color: #8e44ad;
}
.filter-total {
  font-size: 11px;
  color: var(--color-text-muted);
  white-space: nowrap;
}
.filter-actions {
  display: flex;
  gap: 4px;
}
.filter-btn {
  flex: 1;
  padding: 4px 0;
  border: 1px solid var(--color-border-light);
  border-radius: 4px;
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s;
  background: var(--color-bg);
  color: var(--color-text);
}
.filter-btn.apply {
  border-color: #8e44ad;
  color: #8e44ad;
}
.filter-btn.apply:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.filter-btn.apply:not(:disabled):hover {
  background: #8e44ad;
  color: #fff;
}
.filter-btn.clear {
  border-color: #7f8c8d;
  color: #7f8c8d;
}
.filter-btn.clear:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.filter-btn.clear:not(:disabled):hover {
  background: #7f8c8d;
  color: #fff;
}
.filter-status {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: var(--color-text-muted);
  padding: 2px 0;
}
.filter-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #8e44ad;
  flex-shrink: 0;
}
.filter-warn {
  font-size: 11px;
  color: #e74c3c;
  padding: 2px 0;
}

/* ----- 行政区 GeoJSON popup ----- */
.district-popup-wrapper .leaflet-popup-content-wrapper {
  border-radius: 8px;
  padding: 2px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.15);
}
.district-popup-wrapper .leaflet-popup-content {
  margin: 0;
}
.district-popup {
  font-family: -apple-system, BlinkMacSystemFont, sans-serif;
  padding: 12px 14px;
}
.district-popup-title {
  font-size: 16px;
  font-weight: 700;
  margin: 0 0 2px;
  color: #2c3e50;
}
.district-popup-sub {
  font-size: 12px;
  color: #95a5a6;
  margin-bottom: 8px;
}
.district-popup-body {
  border-top: 1px solid #eee;
  padding-top: 6px;
}
.district-popup-row {
  display: flex;
  justify-content: space-between;
  padding: 3px 0;
  border-bottom: 1px solid #f5f5f5;
  font-size: 13px;
}
.dpr-label {
  color: #7f8c8d;
  font-weight: 500;
}
.dpr-value {
  color: #2c3e50;
  font-weight: 600;
}
.district-tooltip {
  background: rgba(44,62,80,0.85) !important;
  color: #fff !important;
  border: none !important;
  border-radius: 4px !important;
  padding: 3px 10px !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  box-shadow: 0 2px 8px rgba(0,0,0,0.3) !important;
  white-space: nowrap;
}
.district-tooltip::before {
  border-top-color: rgba(44,62,80,0.85) !important;
}

/* 点聚合 */
.cluster-controls { display: flex; gap: 6px; }
.cluster-btn { padding: 5px 12px; border: 1px solid #4264fb; border-radius: 4px; background: #4264fb; font-size: 11px; color: #fff; cursor: pointer; transition: all 0.15s; }
.cluster-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.cluster-btn:not(:disabled):hover { opacity: 0.85; }
.cluster-btn-load { background: #27ae60; border-color: #27ae60; }
.cluster-btn-clear { background: #fff; color: #888; border-color: #ccc; }
.cluster-btn-clear:not(:disabled):hover { border-color: #e74c3c; color: #e74c3c; }
.cluster-status { display: flex; align-items: center; gap: 5px; font-size: 11px; color: #27ae60; margin-top: 6px; padding: 3px 6px; background: rgba(39,174,96,0.08); border-radius: 3px; }
.cluster-dot { width: 6px; height: 6px; border-radius: 50%; background: #ccc; flex-shrink: 0; }
.cluster-dot.active { background: #27ae60; }
.cluster-hint { font-size: 11px; color: #999; margin-top: 4px; }
</style>