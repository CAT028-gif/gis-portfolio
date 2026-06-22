<script>
// 天地图 API Key - 从 .env 文件读取
// 请在项目根目录 .env 中配置 VITE_TDT_KEY=your_key
const TDT_KEY = import.meta.env.VITE_TDT_KEY || ''

const TILE_SOURCES = {
  tdt_vec: {
    name: '天地图矢量',
    url: `https://t{s}.tianditu.gov.cn/DataServer?T=vec_w&x={x}&y={y}&l={z}&tk=${TDT_KEY}`,
    attribution: '&copy; <a href="https://www.tianditu.gov.cn/">天地图</a>',
    subdomains: ['0', '1', '2', '3', '4', '5', '6', '7'],
    maxZoom: 18,
  },
  tdt_img: {
    name: '天地图影像',
    url: `https://t{s}.tianditu.gov.cn/DataServer?T=img_w&x={x}&y={y}&l={z}&tk=${TDT_KEY}`,
    attribution: '&copy; <a href="https://www.tianditu.gov.cn/">天地图</a>',
    subdomains: ['0', '1', '2', '3', '4', '5', '6', '7'],
    maxZoom: 18,
  },
  osm: {
    name: 'OSM',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  },
  dark: {
    name: '暗色',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://carto.com/">CARTO</a>',
  },
  topo: {
    name: '地形',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://opentopomap.org">OpenTopoMap</a>',
  },
  gray: {
    name: '简约',
    url: 'https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png',
    attribution: '<a href="https://github.com/cyclosm/cyclosm-cartocss-style">CyclOSM</a>',
  },
  gaode: {
    name: '高德',
    url: 'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
    attribution: '&copy; 高德地图',
    subdomains: ['1', '2', '3', '4'],
    maxZoom: 18,
  },
}

// ========= POI 类型配置 =========
const POI_TYPES = {
  school:    { color: '#3498db', label: '学校', icon: '学' },
  hospital:  { color: '#e74c3c', label: '医院', icon: '医' },
  restaurant:{ color: '#f39c12', label: '餐饮', icon: '餐' },
  shopping:  { color: '#9b59b6', label: '购物', icon: '购' },
  scenic:    { color: '#2ecc71', label: '景点', icon: '景' },
  parking:   { color: '#95a5a6', label: '停车场', icon: 'P' },
  bank:      { color: '#1abc9c', label: '银行', icon: '银' },
  subway:    { color: '#e67e22', label: '地铁', icon: 'M' },
}

// ========= 示例 POI 数据 =========
const DEMO_POI_DATA = [
  { lat: 39.9042, lng: 116.4074, type: 'scenic',    name: '天安门广场', address: '北京市东城区长安街', phone: '010-63095718', hours: '全天开放' },
  { lat: 39.9163, lng: 116.3972, type: 'scenic',    name: '故宫博物院', address: '北京市东城区景山前街4号', phone: '010-85007421', hours: '08:30-17:00' },
  { lat: 39.9290, lng: 116.3953, type: 'scenic',    name: '景山公园', address: '北京市西城区景山西街44号' },
  { lat: 39.9150, lng: 116.4045, type: 'subway',    name: '天安门东站', address: '地铁1号线', hours: '05:10-23:30' },
  { lat: 39.9090, lng: 116.3975, type: 'subway',    name: '天安门西站', address: '地铁1号线', hours: '05:10-23:30' },
  { lat: 39.9130, lng: 116.4110, type: 'shopping',  name: '王府井百货', address: '北京市东城区王府井大街200号', phone: '010-65126688', hours: '10:00-22:00' },
  { lat: 39.9175, lng: 116.4090, type: 'restaurant',name: '全聚德烤鸭(王府井店)', address: '北京市东城区帅府园胡同9号', phone: '010-65253310', hours: '11:00-20:30' },
  { lat: 39.9060, lng: 116.4120, type: 'hospital',  name: '北京协和医院', address: '北京市东城区帅府园1号', phone: '010-69156114', hours: '全天急诊' },
  { lat: 39.9190, lng: 116.4210, type: 'school',    name: '北京市第二中学', address: '北京市东城区内务部街15号' },
  { lat: 39.9015, lng: 116.3915, type: 'bank',      name: '中国银行(前门支行)', address: '北京市东城区前门大街1号', phone: '95566', hours: '09:00-17:00' },
  { lat: 39.9110, lng: 116.3840, type: 'parking',   name: '国家大剧院停车场', address: '北京市西城区西长安街2号' },
  { lat: 39.8980, lng: 116.4030, type: 'restaurant',name: '东来顺饭庄(前门大街店)', address: '北京市东城区前门大街41号', phone: '010-67011568' },
]
</script>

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
  showScale: { type: Boolean, default: false },
  cursor:       { type: String, default: '' },
  tileSource: {
    type: String,
    default: 'osm',
    validator: (v) => Object.keys(TILE_SOURCES).includes(v),
  },
})

const emit = defineEmits(['ready', 'click', 'error', 'mousemove', 'zoomend', 'tilechange'])
const mapContainer = ref(null)

// -- 状态 --
const loading = ref(true)
const error = ref(null)
let map = null
const basemaps = {}      // 所有底图图层实例
let basemapControl = null // L.control.layers 实例
let scaleControl = null
let tileLoadTimer = null
let tilesLoaded = 0
let geoJSONLayers = []

onMounted(() => {
  try {
    map = L.map(mapContainer.value, {
      center: props.center,
      zoom: props.zoom,
      minZoom: props.minZoom,
      maxZoom: props.maxZoom,
      zoomControl: true,
    })

    // ========== 创建所有底图图层 ==========
    for (const [key, src] of Object.entries(TILE_SOURCES)) {
      const layer = L.tileLayer(src.url, {
        attribution: src.attribution,
        maxZoom: src.maxZoom || props.maxZoom,
        ...(src.subdomains ? { subdomains: src.subdomains } : {}),
      })
      basemaps[key] = layer
    }

    // 将底图名称 → 图层 映射传给 L.control.layers
    const baseLayers = {}
    for (const [key, src] of Object.entries(TILE_SOURCES)) {
      baseLayers[src.name] = basemaps[key]
    }

    // 激活默认底图
    const defaultKey = Object.keys(TILE_SOURCES).includes(props.tileSource)
      ? props.tileSource
      : 'osm'
    basemaps[defaultKey]?.addTo(map)

    // 添加底图切换控件（右上角）
    basemapControl = L.control.layers(baseLayers, null, {
      collapsed: true,
      position: 'topright',
    }).addTo(map)

    // 监听底图切换 → 向上通知
    map.on('baselayerchange', (e) => {
      for (const [key, layer] of Object.entries(basemaps)) {
        if (layer === e.layer) {
          emit('tilechange', key)
          break
        }
      }
    })

    if (props.showScale) {
      scaleControl = L.control.scale({ metric: true, imperial: false }).addTo(map)
    }

    // 事件转发
    map.on('click', (e) => emit('click', e))
    map.on('mousemove', (e) => emit('mousemove', e))
    map.on('zoomend', () => emit('zoomend', map.getZoom()))
    map.on('tileload', () => { tilesLoaded++; loading.value = false })
    map.on('load', () => {
      clearTimeout(tileLoadTimer)
      loading.value = false
    })
    map.on('tileerror', onTileError)

    // 超时兜底：12 秒后若零瓦片加载则报错
    tileLoadTimer = setTimeout(() => {
      if (tilesLoaded === 0) {
        loading.value = false
        error.value = '地图瓦片加载超时，请检查网络连接'
      }
    }, 12000)

    emit('ready', map)
    window.addEventListener('resize', onResize)
  } catch (e) {
    error.value = `地图初始化失败: ${e.message}`
    loading.value = false
    emit('error', e)
  }
})

function onResize() {
  map?.invalidateSize()
}

function onTileError(e) {
  console.warn('Tile load error:', e.tile?.src)
  // 检测天地图 Key 是否缺失
  if (!TDT_KEY && (e.tile?.src?.includes('tianditu') || e.tile?.src?.includes('tdt'))) {
    error.value = '天地图瓦片加载失败：请在 .env 文件中配置有效的 VITE_TDT_KEY'
  } else if (tilesLoaded === 0) {
    error.value = '部分瓦片加载失败，可尝试切换其他地图源'
  }
}

onUnmounted(() => {
  clearTimeout(tileLoadTimer)
  window.removeEventListener('resize', onResize)
  if (map) {
    map.remove()
    map = null
  }
})

// -- 关闭瓦片加载超时的 overlay（改用更友好的处理） --
// 替换原有的单 tileLayer 切换方式
function setTileSource(name) {
  if (!map || !basemaps[name]) return
  error.value = null
  // 移除所有底图，只激活指定底图
  Object.entries(basemaps).forEach(([key, layer]) => {
    if (key === name) {
      if (!map.hasLayer(layer)) map.addLayer(layer)
    } else {
      if (map.hasLayer(layer)) map.removeLayer(layer)
    }
  })
}

function getTileSources() {
  return Object.keys(TILE_SOURCES)
}

function dismissError() {
  error.value = null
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

/** 获取当前视图状态：经纬度 + 缩放级别 */
function getViewState() {
  if (!map) return null
  const c = map.getCenter()
  return { lat: c.lat, lng: c.lng, zoom: map.getZoom() }
}

async function locateMe() {
  if (!map) return
  if (!navigator.geolocation) {
    error.value = '浏览器不支持地理定位'
    return
  }
  try {
    const pos = await new Promise((resolve, reject) =>
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      })
    )
    const { latitude, longitude } = pos.coords
    map.setView([latitude, longitude], 15)
    L.marker([latitude, longitude])
      .bindPopup('<b>当前位置</b>')
      .addTo(map)
      .openPopup()
  } catch (e) {
    error.value = `定位失败: ${e.message}`
  }
}

function loadGeoJSON(data) {
  if (!map) return

  // 行政区配色板（16 区用）
  const DISTRICT_COLORS = [
    '#e74c3c', '#3498db', '#2ecc71', '#f39c12', '#9b59b6',
    '#1abc9c', '#e67e22', '#2980b9', '#27ae60', '#d35400',
    '#8e44ad', '#16a085', '#c0392b', '#2c3e50', '#f1c40f',
    '#7f8c8d',
  ]
  let colorIdx = 0

  const layer = L.geoJSON(data, {
    style: (feature) => {
      const color = DISTRICT_COLORS[colorIdx++ % DISTRICT_COLORS.length]
      return {
        color: color,
        weight: 2,
        fillColor: color,
        fillOpacity: 0.2,
      }
    },
    pointToLayer: (feature, latlng) => {
      return L.circleMarker(latlng, {
        radius: 8,
        color: '#e94560',
        fillColor: '#e94560',
        fillOpacity: 0.6,
        weight: 2,
      })
    },
    onEachFeature: (feature, layerEl) => {
      const props = feature.properties || {}
      const name = props.name || props.NAME || props.name_en || '未命名'

      // ---- Popup ----
      let popupHtml = `<div class="district-popup">`
      popupHtml += `<h3 class="district-popup-title">${name}</h3>`
      if (props.name_en) popupHtml += `<div class="district-popup-sub">${props.name_en}</div>`
      popupHtml += `<div class="district-popup-body">`

      // 属性映射表：中文友好显示
      const LABEL_MAP = {
        district: '所属区域', area_km2: '面积 (km²)',
        population: '人口 (万)', density: '人口密度',
        zip: '邮政编码', continent: '大洲',
        name: '名称', name_en: '英文名',
      }
      const EXCLUDE = ['name', 'name_en', 'ADMIN', 'ISO_A3']
      for (const [k, v] of Object.entries(props)) {
        if (EXCLUDE.includes(k)) continue
        const label = LABEL_MAP[k] || k
        const val = typeof v === 'number' ? v.toLocaleString('zh-CN') : v
        popupHtml += `<div class="district-popup-row"><span class="dpr-label">${label}</span><span class="dpr-value">${val}</span></div>`
      }
      popupHtml += `<div class="district-popup-row" style="border:none;padding-bottom:0"><span class="dpr-label">几何类型</span><span class="dpr-value">${feature.geometry?.type || '--'}</span></div>`
      popupHtml += `</div></div>`
      layerEl.bindPopup(popupHtml, { maxWidth: 320, className: 'district-popup-wrapper' })

      // ---- Tooltip（悬停显示名称） ----
      layerEl.bindTooltip(name, {
        direction: 'center',
        className: 'district-tooltip',
      })

      // ---- Hover 高亮 ----
      let originalStyle = null
      layerEl.on('mouseover', (e) => {
        originalStyle = { ...e.target.options }
        const feat = e.target.feature || {}
        const c = e.target.options.fillColor || '#e94560'
        e.target.setStyle({
          weight: 4,
          fillOpacity: 0.45,
        })
        if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) {
          e.target.bringToFront()
        }
      })
      layerEl.on('mouseout', (e) => {
        e.target.setStyle({
          weight: 2,
          fillOpacity: 0.2,
        })
      })
    },
  }).addTo(map)
  geoJSONLayers.push(layer)

  // 自动缩放至数据范围
  try {
    map.fitBounds(layer.getBounds(), { padding: [30, 30] })
  } catch (e) {
    // 单点或多点无边界时忽略
  }
}

function clearGeoJSON() {
  geoJSONLayers.forEach((l) => l.remove())
  geoJSONLayers = []
}

// ========== POI 标注系统 ==========
let poiLayers = []   // 存储所有 POI 标注

/** 根据 POI 类型创建自定义图标 */
function createPOIIcon(type) {
  const cfg = POI_TYPES[type] || { color: '#999', label: type, icon: '?' }
  const size = 32
  const half = size / 2
  // 水滴形 SVG: 圆形 + 尖角
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size + 8}" viewBox="0 0 ${size} ${size + 8}">
      <defs>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="1" dy="2" stdDeviation="2" flood-opacity="0.3"/>
        </filter>
      </defs>
      <g filter="url(#shadow)">
        <circle cx="${half}" cy="${half - 4}" r="${half - 2}" fill="${cfg.color}" stroke="#fff" stroke-width="2"/>
        <polygon points="${half - 5},${half + 4} ${half + 5},${half + 4} ${half},${size + 4}" fill="${cfg.color}" stroke="#fff" stroke-width="1"/>
      </g>
      <text x="${half}" y="${half - 1}" text-anchor="middle" fill="#fff" font-size="14" font-weight="bold" font-family="Arial">${cfg.icon}</text>
    </svg>`
  return L.divIcon({
    html: svg,
    className: 'poi-marker',
    iconSize: [size, size + 8],
    iconAnchor: [half, size + 8],
    popupAnchor: [0, -(size + 4)],
  })
}

/** 构建 Popup HTML 内容 */
function buildPopupContent(poi) {
  const cfg = POI_TYPES[poi.type] || { label: poi.type }
  let html = `<div class="poi-popup">
    <div class="poi-popup-header" style="border-left:4px solid ${cfg.color};padding-left:8px">
      <strong style="font-size:15px">${poi.name}</strong>
      <span style="font-size:12px;color:#666;margin-left:8px">${cfg.label}</span>
    </div>
    <div class="poi-popup-body" style="margin-top:6px;font-size:13px;line-height:1.6">`
  if (poi.address) html += `<div>📍 ${poi.address}</div>`
  if (poi.phone)   html += `<div>📞 ${poi.phone}</div>`
  if (poi.hours)   html += `<div>🕐 ${poi.hours}</div>`
  html += `<div style="font-size:11px;color:#999;margin-top:4px">${poi.lat.toFixed(4)}, ${poi.lng.toFixed(4)}</div>`
  html += `</div></div>`
  return html
}

/** 添加单个 POI 标注 */
function addPOI(poi) {
  if (!map) return null
  const marker = L.marker([poi.lat, poi.lng], {
    icon: createPOIIcon(poi.type),
  })
    .bindPopup(buildPopupContent(poi), {
      maxWidth: 300,
      className: 'poi-popup-wrapper',
    })
    .bindTooltip(poi.name, {
      direction: 'top',
      offset: [0, -36],
      className: 'poi-tooltip',
    })
    .addTo(map)
  poiLayers.push(marker)
  return marker
}

/** 批量添加 POI 标注 */
function addPOICollection(pois) {
  if (!map) return []
  const markers = []
  for (const p of pois) {
    const m = addPOI(p)
    if (m) markers.push(m)
  }
  return markers
}

/** 清除所有 POI 标注 */
function clearPOIs() {
  poiLayers.forEach((m) => m.remove())
  poiLayers = []
}

/** 获取 DEMO POI 数据 */
function getDemoPOIData() {
  return DEMO_POI_DATA
}

// ========== 分级设色图 (Choropleth) ==========
const CHORO_COLORS = ['#ffffcc','#c2e699','#78c679','#31a354','#006837']
let choroLegend = null           // 图例控件
let choroActive = false          // 当前是否启用分级设色
let choroProperty = ''           // 当前分级字段
let currentGeoLayer = null       // 当前 GeoJSON 图层引用
const choroLabelMap = { density: '人口密度', population: '人口 (万)', area_km2: '面积 (km²)' }

/** 计算分位数断点（5 级） */
function quantileBreaks(values, classes = 5) {
  const sorted = [...values].sort((a, b) => a - b)
  const breaks = []
  for (let i = 1; i < classes; i++) {
    const idx = Math.round((i / classes) * sorted.length) - 1
    breaks.push(sorted[Math.max(0, idx)])
  }
  return breaks
}

/** getColor: 根据值和断点返回颜色 */
function getColor(value, breaks) {
  if (value == null) return '#eeeeee'
  for (let i = 0; i < breaks.length; i++) {
    if (value <= breaks[i]) return CHORO_COLORS[i]
  }
  return CHORO_COLORS[CHORO_COLORS.length - 1]
}

/** 格式化数值用于图例 */
function fmtChoroVal(v) {
  if (v == null) return 'N/A'
  if (v >= 10000) return (v / 10000).toFixed(1) + '万'
  if (v >= 1000) return (v / 1000).toFixed(1) + 'k'
  if (v >= 1) return v.toFixed(1)
  return v.toFixed(2)
}

/** 将指定字段用分级设色渲染 */
function applyChoropleth(property) {
  if (!currentGeoLayer || !map) return false

  // 提取该字段所有值
  const values = []
  currentGeoLayer.eachLayer((l) => {
    const v = l.feature?.properties?.[property]
    if (v != null && typeof v === 'number') values.push(v)
  })
  if (!values.length) return false

  choroProperty = property
  choroActive = true
  const breaks = quantileBreaks(values, 5)

  // 应用 style 回调
  currentGeoLayer.eachLayer((l) => {
    const v = l.feature?.properties?.[property]
    const fillColor = getColor(v, breaks)
    l.setStyle({
      color: '#666',
      weight: 1,
      fillColor,
      fillOpacity: 0.8,
    })
  })

  // ---- 添加图例 ----
  removeChoroLegend()
  const fieldLabel = choroLabelMap[property] || property
  const sorted = [...values].sort((a, b) => a - b)
  const min = sorted[0]
  const max = sorted[sorted.length - 1]

  choroLegend = L.control({ position: 'bottomright' })
  choroLegend.onAdd = () => {
    const div = L.DomUtil.create('div', 'choro-legend')
    div.innerHTML = `
      <div class="choro-legend-title">${fieldLabel}</div>
      <div class="choro-legend-scale">
        ${CHORO_COLORS.map((c, i) => {
          const lower = i === 0 ? min : breaks[i - 1]
          const upper = i === CHORO_COLORS.length - 1 ? max : breaks[i]
          return `<div class="choro-legend-item">
            <span class="choro-legend-color" style="background:${c}"></span>
            <span class="choro-legend-label">${fmtChoroVal(lower)} – ${fmtChoroVal(upper)}</span>
          </div>`
        }).join('')}
      </div>
      <div class="choro-legend-note">点击地图查看数值</div>
    `
    return div
  }
  choroLegend.addTo(map)
  return true
}

/** 清除分级设色，恢复默认样式 */
function clearChoropleth() {
  if (!currentGeoLayer) return
  choroActive = false
  choroProperty = ''

  // 恢复默认行政区配色
  const DISTRICT_COLORS = [
    '#e74c3c','#3498db','#2ecc71','#f39c12','#9b59b6',
    '#1abc9c','#e67e22','#2980b9','#27ae60','#d35400',
    '#8e44ad','#16a085','#c0392b','#2c3e50','#f1c40f','#7f8c8d',
  ]
  let ci = 0
  currentGeoLayer.eachLayer((l) => {
    const c = DISTRICT_COLORS[ci++ % DISTRICT_COLORS.length]
    l.setStyle({
      color: c, weight: 2, fillColor: c, fillOpacity: 0.2,
    })
  })
  removeChoroLegend()
}

function removeChoroLegend() {
  if (choroLegend) {
    try { choroLegend.remove() } catch {}
    choroLegend = null
  }
}

/** 获取当前分级字段的可选属性列表（含中文标签） */
function getChoroProperties() {
  return choroLabelMap
}

/** 获取分级设色状态 */
function getChoroState() {
  return { active: choroActive, property: choroProperty }
}

// ========== 比例符号图 (Proportional Symbols) ==========
let symbolLayers = []       // 存储所有符号圆
let symLegend = null        // 符号图例
let symActive = false
let symProperty = ''
const symLabelMap = { density: '人口密度', population: '人口 (万)', area_km2: '面积 (km²)' }

/** 计算多边形质心（返回 latlng 数组）*/
function getFeatureCenter(layerEl) {
  try {
    if (layerEl.getLatLng) return layerEl.getLatLng()           // marker / circleMarker
    if (layerEl.getCenter) return layerEl.getCenter()           // polygon / rectangle
    if (layerEl.getBounds) return layerEl.getBounds().getCenter()
  } catch {}
  return null
}

/** 半径映射：线性插值 */
function mapRadius(value, min, max, rMin = 6, rMax = 36) {
  if (max === min) return (rMin + rMax) / 2
  return rMin + ((value - min) / (max - min)) * (rMax - rMin)
}

/** 应用比例符号 */
function applyProportionalSymbols(property) {
  if (!currentGeoLayer || !map) return false

  // 先清除旧符号
  clearProportionalSymbols()
  if (!currentGeoLayer.getLayers) return false

  const layers = currentGeoLayer.getLayers()
  if (!layers.length) return false

  // 提取数值
  const entries = layers.map((l) => ({
    layer: l,
    value: l.feature?.properties?.[property],
  })).filter((e) => e.value != null && typeof e.value === 'number')

  if (!entries.length) return false

  const values = entries.map((e) => e.value)
  const minVal = Math.min(...values)
  const maxVal = Math.max(...values)

  symActive = true
  symProperty = property

  // 为每个要素添加圆符号
  entries.forEach(({ layer, value }) => {
    const center = getFeatureCenter(layer)
    if (!center) return
    const radius = mapRadius(value, minVal, maxVal, 6, 36)
    const circle = L.circleMarker(center, {
      radius,
      color: '#e74c3c',
      weight: 2,
      fillColor: 'rgba(231,76,60,0.55)',
      fillOpacity: 0.7,
    })
      .bindTooltip(`${layer.feature?.properties?.name || ''}<br><b>${symLabelMap[property] || property}:</b> ${value}`, {
        direction: 'top',
        className: 'sym-tooltip',
      })
      .addTo(map)
    symbolLayers.push(circle)
  })

  // 图例
  removeSymLegend()
  symLegend = L.control({ position: 'bottomright' })
  symLegend.onAdd = () => {
    const div = L.DomUtil.create('div', 'sym-legend')
    const fieldLabel = symLabelMap[property] || property
    div.innerHTML = `
      <div class="sym-legend-title">${fieldLabel}</div>
      <div class="sym-legend-scale">
        ${[minVal, minVal + (maxVal - minVal) * 0.25, (minVal + maxVal) / 2, minVal + (maxVal - minVal) * 0.75, maxVal].map((v) => {
          const r = mapRadius(v, minVal, maxVal, 6, 36)
          return `<div class="sym-legend-item">
            <div class="sym-legend-dot-wrap"><span class="sym-legend-dot" style="width:${r*2}px;height:${r*2}px"></span></div>
            <span class="sym-legend-label">${fmtChoroVal(v)}</span>
          </div>`
        }).join('')}
      </div>
    `
    return div
  }
  symLegend.addTo(map)
  return true
}

/** 清除比例符号 */
function clearProportionalSymbols() {
  symbolLayers.forEach((c) => c.remove())
  symbolLayers = []
  symActive = false
  symProperty = ''
  removeSymLegend()
}

function removeSymLegend() {
  if (symLegend) {
    try { symLegend.remove() } catch {}
    symLegend = null
  }
}

function getSymState() {
  return { active: symActive, property: symProperty }
}

// ========== 要素过滤 + 点要素分类渲染 ==========
let rawGeoJSONData = null            // 原始完整数据
let activeFilter = null              // 当前过滤函数

/** 点要素分类配色 */
const POINT_CATEGORIES = {
  capital: { color: '#e74c3c', label: '直辖市/省会', icon: '⭐' },
  port:    { color: '#3498db', label: '港口城市', icon: '⚓' },
  inland:  { color: '#27ae60', label: '内陆城市', icon: '🏔' },
  tourist: { color: '#f39c12', label: '旅游城市', icon: '🎯' },
}

/** 应用过滤条件 */
function setGeoJSONFilter(filterFn) {
  if (!rawGeoJSONData || !map) return false

  // 清除已有效果
  clearChoropleth()
  removeChoroLegend()
  clearProportionalSymbols()
  clearGeoJSON()

  activeFilter = filterFn

  // 重新创建带 filter 的图层
  const DISTRICT_COLORS = [
    '#e74c3c','#3498db','#2ecc71','#f39c12','#9b59b6',
    '#1abc9c','#e67e22','#2980b9','#27ae60','#d35400',
    '#8e44ad','#16a085','#c0392b','#2c3e50','#f1c40f','#7f8c8d',
  ]
  let ci = 0

  const layer = L.geoJSON(rawGeoJSONData, {
    filter: filterFn,
    style: (feature) => {
      const color = DISTRICT_COLORS[ci++ % DISTRICT_COLORS.length]
      return { color, weight: 2, fillColor: color, fillOpacity: 0.2 }
    },
    pointToLayer: (feature, latlng) => {
      const cat = feature.properties?.category || ''
      const cfg = POINT_CATEGORIES[cat] || { color: '#95a5a6', label: '其他' }
      return L.circleMarker(latlng, {
        radius: 10,
        color: cfg.color,
        weight: 3,
        fillColor: cfg.color,
        fillOpacity: 0.6,
      })
    },
    onEachFeature: (feature, layerEl) => {
      const props = feature.properties || {}
      const name = props.name || props.NAME || '未命名'

      // ---- Popup ----
      const LABEL_MAP = {
        name: '名称', category: '类别', population: '人口 (万)',
        area_km2: '面积 (km²)', score: '评分', continent: '大洲',
        name_en: '英文名', zip: '邮编', density: '人口密度',
      }
      const cat = props.category || ''
      const catCfg = POINT_CATEGORIES[cat]
      const catLabel = catCfg ? `${catCfg.label}` : cat
      let html = `<div class="district-popup"><h3 class="district-popup-title">${name}</h3>`
      if (catLabel) html += `<div class="district-popup-sub">${catLabel}</div>`
      html += `<div class="district-popup-body">`
      const EXCLUDE = ['name', 'name_en', 'ADMIN', 'ISO_A3']
      for (const [k, v] of Object.entries(props)) {
        if (EXCLUDE.includes(k)) continue
        const label = LABEL_MAP[k] || k
        if (k === 'category') { html += `<div class="district-popup-row"><span class="dpr-label">类别</span><span class="dpr-value">${catLabel || v}</span></div>`; continue }
        const val = typeof v === 'number' ? v.toLocaleString('zh-CN') : v
        html += `<div class="district-popup-row"><span class="dpr-label">${label}</span><span class="dpr-value">${val}</span></div>`
      }
      html += `<div class="district-popup-row" style="border:none;padding-bottom:0"><span class="dpr-label">几何类型</span><span class="dpr-value">${feature.geometry?.type || '--'}</span></div>`
      html += `</div></div>`
      layerEl.bindPopup(html, { maxWidth: 320, className: 'district-popup-wrapper' })

      // ---- Tooltip ----
      layerEl.bindTooltip(name, { direction: 'center', className: 'district-tooltip' })

      // ---- Hover ----
      layerEl.on('mouseover', (e) => {
        e.target.setStyle({ weight: 5, fillOpacity: 0.8 })
        if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) e.target.bringToFront()
      })
      layerEl.on('mouseout', (e) => {
        e.target.setStyle({ weight: feature.geometry?.type === 'Point' ? 3 : 2, fillOpacity: feature.geometry?.type === 'Point' ? 0.6 : 0.2 })
      })
    },
  }).addTo(map)
  geoJSONLayers.push(layer)
  currentGeoLayer = layer

  // 缩放
  try { map.fitBounds(layer.getBounds(), { padding: [30, 30] }) } catch {}

  // 触发过滤计数事件
  const total = rawGeoJSONData.features?.length || 0
  const visible = layer.getLayers().length
  return { total, visible, filtered: total - visible }
}

/** 清除过滤 */
function clearGeoJSONFilter() {
  if (activeFilter && rawGeoJSONData) {
    activeFilter = null
    // 重载全部数据
    setGeoJSONFilter(() => true)
  }
}

/** 获取过滤状态 */
function getFilterState() {
  if (!currentGeoLayer || !rawGeoJSONData) return null
  const total = rawGeoJSONData.features?.length || 0
  const visible = currentGeoLayer.getLayers().length
  return { total, visible, filtered: total - visible, hasFilter: !!activeFilter }
}

/** 获取点要素分类映射 */
function getPointCategories() {
  return POINT_CATEGORIES
}

/** 获取原始数据 */
function getRawData() { return rawGeoJSONData }

// -- 修改 loadGeoJSON 保存图层引用 + 原始数据 --
const _origLoadGeoJSON = loadGeoJSON
loadGeoJSON = function(data) {
  clearChoropleth()
  removeChoroLegend()
  clearProportionalSymbols()
  rawGeoJSONData = data
  activeFilter = null
  _origLoadGeoJSON(data)
  // 保存最后一个 GeoJSON 图层的引用
  if (geoJSONLayers.length) {
    currentGeoLayer = geoJSONLayers[geoJSONLayers.length - 1]
  }
}

// ========= 样式预设 =========
// 预设定义: { tileKey, theme, label, description, previewColor }
const STYLE_PRESETS = {
  default:  { tileKey: 'gaode',     theme: 'light', label: '标准',   desc: '高德地图 + 浅色 UI',       preview: 'linear-gradient(135deg, #f5f7fa, #c3cfe2)' },
  dark:     { tileKey: 'dark',      theme: 'dark',  label: '暗色',   desc: '暗色底图 + 深色 UI',       preview: 'linear-gradient(135deg, #2c3e50, #1a1a2e)' },
  satellite:{ tileKey: 'tdt_img',   theme: 'light', label: '卫星',   desc: '天地图影像 + 浅色 UI',     preview: 'linear-gradient(135deg, #4a6741, #2d5a1e)' },
  terrain:  { tileKey: 'topo',      theme: 'light', label: '地形',   desc: 'OpenTopo 地形渲染',        preview: 'linear-gradient(135deg, #d4a76a, #8b6914)' },
  minimal:  { tileKey: 'gray',      theme: 'light', label: '简约',   desc: 'CyclOSM 灰度 + 极简 UI',   preview: 'linear-gradient(135deg, #e0e0e0, #9e9e9e)' },
  classic:  { tileKey: 'tdt_vec',   theme: 'light', label: '经典',   desc: '天地图矢量 + 浅色 UI',     preview: 'linear-gradient(135deg, #eeefe8, #c8d0b8)' },
}

let _currentPreset = 'default'

/** 应用样式预设（底图 + 主题联动） */
function setStylePreset(name) {
  const preset = STYLE_PRESETS[name]
  if (!preset) return
  _currentPreset = name
  setTileSource(preset.tileKey)
  // 主题切换
  document.documentElement.setAttribute('data-theme', preset.theme)
  localStorage.setItem('gis_map_theme', preset.theme)
  // 地图容器上也标识预设
  if (map) {
    const el = map.getContainer()
    el.setAttribute('data-style-preset', name)
  }
}

/** 获取当前预设 */
function getStylePreset() { return _currentPreset }

/** 获取所有预设 */
function getStylePresets() { return STYLE_PRESETS }

// ========== 点聚合可视化 (Cluster) ==========
let clusterLayer = null         // L.layerGroup
let clusterPoints = []          // [{ lat, lng, props }]
let clusterActive = false
let clusterZoomHandler = null

/** 获取网格大小，根据缩放级别自适应 */
function getClusterGridSize(zoom) {
  if (zoom <= 5) return 128
  if (zoom <= 8) return 96
  if (zoom <= 10) return 64
  if (zoom <= 12) return 48
  if (zoom <= 14) return 32
  return 20
}

/** 将点按网格分组 */
function clusterPointsByGrid(points, zoom) {
  const gridSize = getClusterGridSize(zoom)
  const pixelsPerLng = 360 / (256 * Math.pow(2, zoom))
  const cellLng = gridSize * pixelsPerLng
  const cellLat = cellLng

  const grid = {}
  points.forEach((p) => {
    const col = Math.floor(p.lng / cellLng)
    const row = Math.floor(p.lat / cellLat)
    const key = `${col}_${row}`
    if (!grid[key]) grid[key] = { count: 0, sumLat: 0, sumLng: 0, props: [] }
    grid[key].count++
    grid[key].sumLat += p.lat
    grid[key].sumLng += p.lng
    if (p.props) grid[key].props.push(p.props)
  })

  return Object.values(grid).map((c) => ({
    lat: c.sumLat / c.count,
    lng: c.sumLng / c.count,
    count: c.count,
    props: c.props,
  }))
}

/** 获取聚类颜色（按数量分级） */
function getClusterColor(count) {
  if (count >= 200) return '#bd0026'
  if (count >= 100) return '#f03b20'
  if (count >= 50) return '#fd8d3c'
  if (count >= 20) return '#fecc5c'
  if (count >= 5) return '#ffffb2'
  return '#c2e699'
}

/** 获取聚类半径（按数量分级） */
function getClusterRadius(count) {
  if (count >= 200) return 38
  if (count >= 100) return 32
  if (count >= 50) return 26
  if (count >= 20) return 22
  if (count >= 5) return 18
  return 14
}

/** 渲染聚合图层 */
function renderClusters() {
  if (!map || !clusterLayer || !clusterPoints.length) return
  const zoom = map.getZoom()
  const clusters = clusterPointsByGrid(clusterPoints, zoom)

  clusterLayer.clearLayers()

  clusters.forEach((c) => {
    if (c.count === 1) {
      const marker = L.circleMarker([c.lat, c.lng], {
        radius: 6,
        fillColor: '#3388ff',
        color: '#fff',
        weight: 1.5,
        fillOpacity: 0.8,
      })
      if (c.props.length) {
        const p = c.props[0]
        marker.bindPopup(`<b>${p.name || '点'}</b><br/>坐标: ${c.lat.toFixed(4)}, ${c.lng.toFixed(4)}`)
      }
      clusterLayer.addLayer(marker)
    } else {
      const color = getClusterColor(c.count)
      const radius = getClusterRadius(c.count)
      const marker = L.circleMarker([c.lat, c.lng], {
        radius,
        fillColor: color,
        color: '#fff',
        weight: 2,
        fillOpacity: 0.75,
      })
      marker.bindPopup(`<b>${c.count} 个点</b><br/>中心: ${c.lat.toFixed(4)}, ${c.lng.toFixed(4)}`)
      marker.on('click', () => {
        const newZoom = zoom + 2
        map.setView([c.lat, c.lng], newZoom > 18 ? 18 : newZoom)
      })
      marker.bindTooltip(`${c.count}`, {
        permanent: true,
        direction: 'center',
        className: 'cluster-tooltip',
      })
      clusterLayer.addLayer(marker)
    }
  })
}

/** 添加聚合图层 */
function addClusterLayer(points, opts = {}) {
  clearClusterLayer()
  clusterPoints = points.map((p) => ({
    lat: p.lat ?? p.latitude ?? p[0],
    lng: p.lng ?? p.longitude ?? p[1],
    props: p.props || p.properties || p,
  }))
  clusterLayer = L.layerGroup().addTo(map)
  clusterActive = true
  renderClusters()

  clusterZoomHandler = () => renderClusters()
  map.on('zoomend', clusterZoomHandler)
  map.on('moveend', clusterZoomHandler)
}

/** 清除聚合图层 */
function clearClusterLayer() {
  if (clusterLayer) {
    clusterLayer.clearLayers()
    map.removeLayer(clusterLayer)
    clusterLayer = null
  }
  if (clusterZoomHandler) {
    map.off('zoomend', clusterZoomHandler)
    map.off('moveend', clusterZoomHandler)
    clusterZoomHandler = null
  }
  clusterPoints = []
  clusterActive = false
}

/** 获取聚合状态 */
function getClusterState() { return { active: clusterActive, count: clusterPoints.length } }

defineExpose({
  setCenter, addMarker, addCircle, fitBounds, getMap, getViewState,
  setTileSource, getTileSources, locateMe,
  loadGeoJSON, clearGeoJSON,
  dismissError,
  addPOI, addPOICollection, clearPOIs, getDemoPOIData,
  applyChoropleth, clearChoropleth, getChoroProperties, getChoroState,
  applyProportionalSymbols, clearProportionalSymbols, getSymState,
  setGeoJSONFilter, clearGeoJSONFilter, getFilterState, getPointCategories, getRawData,
  setStylePreset, getStylePreset, getStylePresets,
  addClusterLayer, clearClusterLayer, getClusterState,
})

watch(() => props.center, (v) => map?.setView(v, props.zoom), { deep: true })
watch(() => props.zoom, (v) => map?.setZoom(v))
watch(() => props.tileSource, setTileSource)
watch(() => props.cursor, (v) => {
  if (v && map) map.getContainer().style.cursor = v
})
</script>

<template>
  <div class="map-shell">
    <div v-if="loading" class="map-overlay">
      <div class="spinner"></div>
      <span>地图加载中...</span>
    </div>
    <div v-if="error && !loading" class="map-banner">
      <span>{{ error }}</span>
      <button class="map-banner-close" @click="dismissError">&times;</button>
    </div>
    <div ref="mapContainer" class="leaflet-map"></div>
  </div>
</template>

<style scoped>
.map-shell {
  position: relative;
  width: 100%;
  height: 100%;
}

.leaflet-map {
  width: 100%;
  height: 100%;
}

/* 瓦片加载失败时仍显示深色背景，而非空白 */
.leaflet-map :deep(.leaflet-container) {
  background: #1a1a2e;
}

.map-overlay {
  position: absolute;
  inset: 0;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  background: rgba(255, 255, 255, 0.92);
  color: #555;
  font-size: 14px;
}

.spinner {
  width: 32px;
  height: 32px;
  border: 3px solid #e0e0e0;
  border-top-color: #2c3e50;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.map-banner {
  position: absolute;
  top: 10px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1001;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 12px 6px 16px;
  background: rgba(231, 76, 60, 0.92);
  color: #fff;
  font-size: 13px;
  border-radius: 6px;
  pointer-events: auto;
}

.map-banner-close {
  width: 20px;
  height: 20px;
  border: none;
  border-radius: 50%;
  background: rgba(255,255,255,0.2);
  color: #fff;
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s;
}

.map-banner-close:hover {
  background: rgba(255,255,255,0.35);
}
</style>

<style>
/* 聚合标签样式（全局，Leaflet tooltip 不在 scoped 范围） */
.cluster-tooltip {
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  font-size: 12px !important;
  font-weight: 700 !important;
  color: #fff !important;
  text-shadow: 0 1px 2px rgba(0,0,0,0.4);
  pointer-events: none;
}
</style>