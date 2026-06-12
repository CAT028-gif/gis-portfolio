/**
 * GIS 数据处理工具函数（ES6+）
 * 距离计算、坐标格式化、面积统计、坐标转换等
 */

const EARTH_RADIUS_M = 6_371_000   // 地球半径（米）
const EARTH_RADIUS_KM = 6_371      // 地球半径（千米）

// ============================================================
//  距离计算
// ============================================================

/** 角度转弧度 */
const toRad = (deg) => (deg * Math.PI) / 180

/** 弧度转角度 */
const toDeg = (rad) => (rad * 180) / Math.PI

/**
 * Haversine 公式 — 计算两点间球面距离
 * @param {[number,number]} a  [lat, lng]
 * @param {[number,number]} b  [lat, lng]
 * @param {'m'|'km'} unit      单位，默认 'm'
 * @returns {number}
 */
export function distance([lat1, lng1], [lat2, lng2], unit = 'm') {
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  const m = EARTH_RADIUS_M * c
  return unit === 'km' ? m / 1000 : m
}

/**
 * 计算折线总长度
 * @param {Array<[number,number]>} coords  [[lat,lng], ...]
 * @param {'m'|'km'} unit
 * @returns {number}
 */
export function polylineLength(coords, unit = 'm') {
  let total = 0
  for (let i = 1; i < coords.length; i++) {
    total += distance(coords[i - 1], coords[i], unit)
  }
  return total
}

// ============================================================
//  面积计算
// ============================================================

/**
 * Shoelace 公式 — 多边形面积（适用于小区域平面近似）
 * @param {Array<[number,number]>} ring 封闭多边形 [[lng,lat], ...]（注意经纬度顺序）
 * @returns {number} 平方米
 */
export function planarArea(ring) {
  const n = ring.length
  if (n < 3) return 0
  // 经纬度 → 米（近似，以第一个点纬度为准）
  const refLat = toRad(ring[0][1])
  const toM = (lng, lat) => ({
    x: lng * 111_320 * Math.cos(refLat),
    y: lat * 110_540,
  })
  let sum = 0
  for (let i = 0; i < n; i++) {
    const { x: x1, y: y1 } = toM(ring[i][0], ring[i][1])
    const { x: x2, y: y2 } = toM(ring[(i + 1) % n][0], ring[(i + 1) % n][1])
    sum += x1 * y2 - x2 * y1
  }
  return Math.abs(sum) / 2
}

/**
 * 球面多边形面积（高精度）
 * @param {Array<[number,number]>} ring  [[lng,lat], ...]
 * @returns {number} 平方米
 */
export function sphericalArea(ring) {
  const n = ring.length
  if (n < 3) return 0
  const rads = ring.map(([lng, lat]) => [toRad(lng), toRad(lat)])
  let sum = 0
  for (let i = 0; i < n; i++) {
    const [lng1, lat1] = rads[i]
    const [lng2, lat2] = rads[(i + 1) % n]
    sum += (lng2 - lng1) * (2 + Math.sin(lat1) + Math.sin(lat2))
  }
  return Math.abs((sum * EARTH_RADIUS_M ** 2) / 2)
}

/**
 * 多边形面积（自动选择算法）
 * @param {Array<[number,number]>} ring  [[lng,lat], ...]
 * @param {'spherical'|'planar'} mode
 * @returns {{ m2: number, km2: number, mu: number, ha: number }}
 */
export function polygonArea(ring, mode = 'spherical') {
  const m2 = mode === 'planar' ? planarArea(ring) : sphericalArea(ring)
  return {
    m2,
    km2: m2 / 1_000_000,
    mu: m2 / 666.667,     // 亩
    ha: m2 / 10_000,       // 公顷
  }
}

// ============================================================
//  坐标格式化
// ============================================================

/**
 * 十进制度 → 度分秒 (DMS)
 * @param {number} dd  十进制度数
 * @param {'lat'|'lng'} type
 * @returns {string}  如 "39°54′15.12″N"
 */
export function toDMS(dd, type) {
  const abs = Math.abs(dd)
  const d = Math.floor(abs)
  const m = Math.floor((abs - d) * 60)
  const s = ((abs - d - m / 60) * 3600).toFixed(2)
  const dir =
    type === 'lat' ? (dd >= 0 ? 'N' : 'S') : dd >= 0 ? 'E' : 'W'
  return `${d}°${String(m).padStart(2, '0')}′${s}″${dir}`
}

/**
 * 度分秒 (DMS) → 十进制度
 * @param {string} dms  如 "39°54′15.12″N"
 * @returns {number}
 */
export function fromDMS(dms) {
  const m = dms.match(/(\d+)°(\d+)′([\d.]+)″([NSEW])/i)
  if (!m) throw new Error(`Invalid DMS: ${dms}`)
  let dd = +m[1] + +m[2] / 60 + +m[3] / 3600
  if (/[SW]/i.test(m[4])) dd = -dd
  return dd
}

/**
 * 坐标对 → 格式化字符串
 * @param {[number,number]} coord  [lat, lng]
 * @param {'dd'|'dms'|'array'} fmt
 * @returns {string}
 */
export function formatCoord([lat, lng], fmt = 'dd') {
  switch (fmt) {
    case 'dms':
      return `${toDMS(lat, 'lat')}, ${toDMS(lng, 'lng')}`
    case 'array':
      return `[${lat.toFixed(6)}, ${lng.toFixed(6)}]`
    default:
      return `${lat.toFixed(6)}, ${lng.toFixed(6)}`
  }
}

// ============================================================
//  方位角（Bearing）
// ============================================================

/**
 * 计算从 a 到 b 的初始方位角
 * @param {[number,number]} a
 * @param {[number,number]} b
 * @returns {number} 0-360 度
 */
export function bearing([lat1, lng1], [lat2, lng2]) {
  const dLng = toRad(lng2 - lng1)
  const y = Math.sin(dLng) * Math.cos(toRad(lat2))
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLng)
  let brng = toDeg(Math.atan2(y, x))
  return (brng + 360) % 360
}

/** 方位角 → 方向中文 */
const DIRS = ['北', '东北', '东', '东南', '南', '西南', '西', '西北']

/**
 * 方位角 → 方向描述
 * @param {number} deg  0-360
 * @returns {string}
 */
export function bearingToDirection(deg) {
  return DIRS[Math.round(deg / 45) % 8]
}

// ============================================================
//  中点
// ============================================================

/**
 * 计算两坐标中点
 * @param {[number,number]} a
 * @param {[number,number]} b
 * @returns {[number,number]} [lat, lng]
 */
export function midpoint([lat1, lng1], [lat2, lng2]) {
  const dLng = toRad(lng2 - lng1)
  const Bx = Math.cos(toRad(lat2)) * Math.cos(dLng)
  const By = Math.cos(toRad(lat2)) * Math.sin(dLng)
  const lat = toDeg(
    Math.atan2(
      Math.sin(toRad(lat1)) + Math.sin(toRad(lat2)),
      Math.sqrt((Math.cos(toRad(lat1)) + Bx) ** 2 + By ** 2)
    )
  )
  const lng = toDeg(toRad(lng1) + Math.atan2(By, Math.cos(toRad(lat1)) + Bx))
  return [lat, lng]
}

// ============================================================
//  包围盒 (Bounding Box)
// ============================================================

/**
 * 计算多点包围盒
 * @param {Array<[number,number]>} coords  [[lat,lng], ...]
 * @returns {{ sw: [number,number], ne: [number,number], center: [number,number] }}
 */
export function bbox(coords) {
  let latMin = Infinity, latMax = -Infinity
  let lngMin = Infinity, lngMax = -Infinity
  for (const [lat, lng] of coords) {
    if (lat < latMin) latMin = lat
    if (lat > latMax) latMax = lat
    if (lng < lngMin) lngMin = lng
    if (lng > lngMax) lngMax = lng
  }
  return {
    sw: [latMin, lngMin],
    ne: [latMax, lngMax],
    center: [(latMin + latMax) / 2, (lngMin + lngMax) / 2],
  }
}

/**
 * 包围盒扩边
 * @param {{ sw: [number,number], ne: [number,number] }} box
 * @param {number} ratio  如 0.1 表示扩大 10%
 * @returns {{ sw: [number,number], ne: [number,number] }}
 */
export function expandBbox({ sw, ne }, ratio = 0.1) {
  const dLat = (ne[0] - sw[0]) * ratio
  const dLng = (ne[1] - sw[1]) * ratio
  return {
    sw: [sw[0] - dLat, sw[1] - dLng],
    ne: [ne[0] + dLat, ne[1] + dLng],
  }
}

// ============================================================
//  点与多边形关系
// ============================================================

/**
 * 射线法 — 判断点是否在多边形内
 * @param {[number,number]} point  [lng, lat]
 * @param {Array<[number,number]>} ring  [[lng,lat], ...]
 * @returns {boolean}
 */
export function pointInPolygon([px, py], ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
      inside = !inside
    }
  }
  return inside
}

// ============================================================
//  缓冲区（简化版）
// ============================================================

/**
 * 给定点生成近似圆形缓冲区
 * @param {[number,number]} center  [lat, lng]
 * @param {number} radiusM  半径（米）
 * @param {number} segments  分段数，默认 36
 * @returns {Array<[number,number]>}  [[lat,lng], ...]
 */
export function bufferCircle([lat, lng], radiusM, segments = 36) {
  const pts = []
  const d = radiusM / EARTH_RADIUS_M
  const rLat = toRad(lat)
  for (let i = 0; i < segments; i++) {
    const brng = (2 * Math.PI * i) / segments
    const pLat = Math.asin(
      Math.sin(rLat) * Math.cos(d) + Math.cos(rLat) * Math.sin(d) * Math.cos(brng)
    )
    const pLng =
      toRad(lng) +
      Math.atan2(
        Math.sin(brng) * Math.sin(d) * Math.cos(rLat),
        Math.cos(d) - Math.sin(rLat) * Math.sin(pLat)
      )
    pts.push([toDeg(pLat), toDeg(pLng)])
  }
  return pts
}

// ============================================================
//  WKT 解析/生成
// ============================================================

/**
 * 坐标数组 → WKT POINT
 * @param {[number,number]} coord  [lng, lat]
 * @returns {string}
 */
export function toWKTPoint([lng, lat]) {
  return `POINT(${lng} ${lat})`
}

/**
 * 坐标数组 → WKT POLYGON
 * @param {Array<[number,number]>} ring  [[lng,lat], ...]
 * @returns {string}
 */
export function toWKTPolygon(ring) {
  const pts = ring.map(([lng, lat]) => `${lng} ${lat}`).join(', ')
  return `POLYGON((${pts}))`
}

/**
 * WKT → 坐标数组（支持 POINT 和 POLYGON）
 * @param {string} wkt
 * @returns {{ type: 'Point'|'Polygon', coords: Array }}
 */
export function parseWKT(wkt) {
  const point = wkt.match(/POINT\s*\(([\d.\s]+)\)/i)
  if (point) {
    const [lng, lat] = point[1].trim().split(/\s+/).map(Number)
    return { type: 'Point', coords: [lng, lat] }
  }
  const poly = wkt.match(/POLYGON\s*\(\(([^)]+)\)\)/i)
  if (poly) {
    const coords = poly[1]
      .trim()
      .split(',')
      .map((s) => s.trim().split(/\s+/).map(Number))
    return { type: 'Polygon', coords }
  }
  throw new Error(`Unsupported WKT: ${wkt.slice(0, 50)}`)
}

// ============================================================
//  统计
// ============================================================

/**
 * 多点统计摘要
 * @param {Array<[number,number]>} coords  [[lat,lng], ...]
 * @returns {{ count, center, bbox, extentKm }}
 */
export function stats(coords) {
  const box = bbox(coords)
  const extentKm = distance(box.sw, [box.ne[0], box.sw[1]], 'km')
  return {
    count: coords.length,
    center: box.center,
    bbox: box,
    extentKm,
  }
}

// ============================================================
//  GeoJSON 异步加载（Promise / async-await）
// ============================================================

/** GeoJSON 标准几何类型 */
const GEO_TYPES = ['Point', 'MultiPoint', 'LineString', 'MultiLineString', 'Polygon', 'MultiPolygon', 'GeometryCollection']

/**
 * 验证是否为合法 GeoJSON 对象
 * @param {object} obj
 * @returns {{ valid: boolean, error?: string, type?: string }}
 */
export function isValidGeoJSON(obj) {
  if (!obj || typeof obj !== 'object') return { valid: false, error: '不是有效的 JSON 对象' }
  if (obj.type === 'FeatureCollection' && Array.isArray(obj.features)) {
    return { valid: true, type: 'FeatureCollection' }
  }
  if (obj.type === 'Feature' && obj.geometry && typeof obj.geometry === 'object') {
    return { valid: true, type: 'Feature' }
  }
  if (obj.type && GEO_TYPES.includes(obj.type) && Array.isArray(obj.coordinates)) {
    return { valid: true, type: obj.type }
  }
  return { valid: false, error: `不支持的 GeoJSON 类型: ${obj.type || '未知'}` }
}

/**
 * 异步从 URL 获取 GeoJSON
 * @param {string} url
 * @param {object} [opts]  fetch 选项
 * @returns {Promise<{ ok: boolean, data?: object, error?: string, type?: string, count?: number }>}
 */
export async function fetchGeoJSON(url, opts = {}) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), opts.timeout ?? 15_000)

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'Accept': 'application/geo+json, application/json' },
      ...opts,
    })

    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}: ${res.statusText}` }
    }

    const text = await res.text()
    let data
    try {
      data = JSON.parse(text)
    } catch {
      return { ok: false, error: '响应不是合法 JSON' }
    }

    const validation = isValidGeoJSON(data)
    if (!validation.valid) {
      return { ok: false, error: validation.error }
    }

    const count = validation.type === 'FeatureCollection'
      ? data.features.length
      : validation.type === 'Feature' ? 1 : 0

    return { ok: true, data, type: validation.type, count }
  } catch (e) {
    if (e.name === 'AbortError') {
      return { ok: false, error: '请求超时' }
    }
    return { ok: false, error: `网络错误: ${e.message}` }
  } finally {
    clearTimeout(timeout)
  }
}

/**
 * 异步读取本地文件为 GeoJSON（FileReader 封装）
 * @param {File} file  来自 <input type="file">
 * @returns {Promise<{ ok: boolean, data?: object, error?: string, type?: string, count?: number }>}
 */
export function readGeoJSONFile(file) {
  return new Promise((resolve) => {
    if (!file.name.endsWith('.json') && !file.name.endsWith('.geojson')) {
      resolve({ ok: false, error: '请选择 .json 或 .geojson 文件' })
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result)
        const validation = isValidGeoJSON(data)
        if (!validation.valid) {
          resolve({ ok: false, error: validation.error })
          return
        }
        const count = validation.type === 'FeatureCollection'
          ? data.features.length
          : validation.type === 'Feature' ? 1 : 0
        resolve({ ok: true, data, type: validation.type, count })
      } catch {
        resolve({ ok: false, error: '文件内容不是合法 JSON' })
      }
    }
    reader.onerror = () => resolve({ ok: false, error: '文件读取失败' })
    reader.readAsText(file)
  })
}

/**
 * 提取 GeoJSON 中所有坐标点（展平）
 * @param {object} geojson
 * @returns {Array<[number,number]>}  [[lng,lat], ...]
 */
export function extractCoords(geojson) {
  const pts = []

  const extract = (coords) => {
    if (!coords || !coords.length) return
    if (typeof coords[0] === 'number') {
      // [lng, lat] 或 [lng, lat, alt]
      pts.push([coords[0], coords[1]])
      return
    }
    // 嵌套数组
    coords.forEach(extract)
  }

  const walk = (obj) => {
    if (!obj) return
    if (obj.type === 'FeatureCollection') {
      obj.features?.forEach(walk)
    } else if (obj.type === 'Feature') {
      walk(obj.geometry)
    } else if (obj.geometry) {
      walk(obj.geometry)
    } else if (obj.coordinates) {
      extract(obj.coordinates)
    }
  }

  walk(geojson)
  return pts
}

/**
 * 获取 GeoJSON 摘要信息
 * @param {object} geojson
 * @returns {{ type: string, count: number, coordCount: number, bbox: object|null }}
 */
export function geojsonSummary(geojson) {
  const validation = isValidGeoJSON(geojson)
  const coords = extractCoords(geojson)
  let box = null
  if (coords.length) {
    // 转换为 [lat,lng] 格式给 bbox()
    const latlngs = coords.map(([lng, lat]) => [lat, lng])
    box = bbox(latlngs)
  }
  return {
    type: validation.type || 'unknown',
    count: validation.type === 'FeatureCollection' ? geojson.features?.length ?? 0 : 1,
    coordCount: coords.length,
    bbox: box,
  }
}

// ============================================================
//  要素集合处理（解构 / 展开 / map / filter / reduce）
// ============================================================

/**
 * 按属性过滤要素
 * @param {Array} features  Feature[] 或 FeatureCollection
 * @param {(f, i) => boolean} predicate
 * @returns {Array}
 */
export const filterFeatures = (features, predicate) => {
  const list = features?.features ?? features ?? []
  return list.filter(predicate)
}

/**
 * 按属性值精确匹配过滤
 * @param {Array} features
 * @param {string} key   属性名
 * @param {*} value      匹配值
 * @returns {Array}
 */
export const where = (features, key, value) =>
  filterFeatures(features, ({ properties }) => properties?.[key] === value)

/**
 * 按属性范围过滤（数值）
 * @param {Array} features
 * @param {string} key
 * @param {number} min
 * @param {number} max
 * @returns {Array}
 */
export const whereBetween = (features, key, min, max) =>
  filterFeatures(features, ({ properties }) => {
    const v = properties?.[key]
    return typeof v === 'number' && v >= min && v <= max
  })

/**
 * 模糊匹配过滤（字符串包含）
 * @param {Array} features
 * @param {string} key
 * @param {string} keyword
 * @returns {Array}
 */
export const whereLike = (features, key, keyword) => {
  const kw = keyword.toLowerCase()
  return filterFeatures(features, ({ properties }) => {
    const v = properties?.[key]
    return typeof v === 'string' && v.toLowerCase().includes(kw)
  })
}

/**
 * 提取所有要素的某个属性值（去重）
 * @param {Array} features
 * @param {string} key
 * @returns {Array}
 */
export const pluck = (features, key) =>
  [...new Set(
    filterFeatures(features, ({ properties }) => properties?.[key] != null)
      .map(({ properties }) => properties[key])
  )]

/**
 * 按属性分组
 * @param {Array} features
 * @param {string} key
 * @returns {Record<string, Array>}
 */
export const groupBy = (features, key) =>
  filterFeatures(features, () => true).reduce((acc, f) => {
    const k = f.properties?.[key] ?? '__undefined__'
    return { ...acc, [k]: [...(acc[k] ?? []), f] }
  }, {})

/**
 * 转换要素为新数组（map）
 * @param {Array} features
 * @param {(f, i) => any} fn
 * @returns {Array}
 */
export const mapFeatures = (features, fn) => {
  const list = features?.features ?? features ?? []
  return list.map(fn)
}

/**
 * 要素集合 → 仅坐标数组（展平所有坐标点）
 * @param {Array} features
 * @returns {Array<[number,number]>}  [[lng,lat], ...]
 */
export const featuresToCoords = (features) => {
  const list = features?.features ?? features ?? []
  return list.flatMap(({ geometry }) => {
    if (!geometry?.coordinates) return []
    return extractCoords(geometry)
  })
}

/**
 * 要素集合 → 属性表 [{...properties, _id, _type}, ...]
 * @param {Array} features
 * @returns {Array<object>}
 */
export const toPropertyTable = (features, extraKeys = []) => {
  const list = features?.features ?? features ?? []
  return list.map(({ properties, geometry }, i) => ({
    _id: i,
    _type: geometry?.type ?? 'unknown',
    ...properties,
    ...Object.fromEntries(extraKeys.map((k) => [k, properties?.[k]]).filter(([, v]) => v !== undefined)),
  }))
}

/**
 * 要素集合统计聚合
 * @param {Array} features
 * @param {string} key  数值属性名
 * @returns {{ count, sum, avg, min, max }}
 */
export const aggregate = (features, key) => {
  const list = features?.features ?? features ?? []
  const values = list
    .map(({ properties }) => properties?.[key])
    .filter((v) => typeof v === 'number')

  if (!values.length) return { count: 0, sum: 0, avg: 0, min: 0, max: 0 }

  const sum = values.reduce((a, b) => a + b, 0)
  return {
    count: values.length,
    sum,
    avg: sum / values.length,
    min: Math.min(...values),
    max: Math.max(...values),
  }
}

/**
 * 要素集合 → 计算几何中心（所有坐标的算术平均值）
 * @param {Array} features
 * @returns {[number,number]|null}  [lng, lat]
 */
export const collectionCenter = (features) => {
  const coords = featuresToCoords(features)
  if (!coords.length) return null
  const [lngSum, latSum] = coords.reduce(
    ([l, a], [lng, lat]) => [l + lng, a + lat],
    [0, 0]
  )
  return [lngSum / coords.length, latSum / coords.length]
}

/**
 * 对要素集合排序
 * @param {Array} features
 * @param {string} key       属性名
 * @param {'asc'|'desc'} order
 * @returns {Array}
 */
export const sortBy = (features, key, order = 'asc') => {
  const list = [...(features?.features ?? features ?? [])]
  const dir = order === 'desc' ? -1 : 1
  return list.sort((a, b) => {
    const va = a.properties?.[key] ?? 0
    const vb = b.properties?.[key] ?? 0
    return (va > vb ? 1 : va < vb ? -1 : 0) * dir
  })
}

/**
 * 要素集合分页
 * @param {Array} features
 * @param {number} page  从 1 开始
 * @param {number} size  每页条数
 * @returns {{ items: Array, total: number, page: number, pages: number }}
 */
export const paginate = (features, page = 1, size = 10) => {
  const list = features?.features ?? features ?? []
  const total = list.length
  const pages = Math.ceil(total / size)
  const start = (page - 1) * size
  return {
    items: list.slice(start, start + size),
    total,
    page,
    pages,
  }
}

/**
 * 对比两个 FeatureCollection 的结构差异
 * @param {object} a
 * @param {object} b
 * @returns {{ sameType, aCount, bCount, keysOnlyA, keysOnlyB, commonKeys }}
 */
export const diffCollections = (a, b) => {
  const ka = pluck(a, null).length ? pluck(a, Object.keys(a?.features?.[0]?.properties ?? {})[0]) : []
  const keysA = new Set(Object.keys(a?.features?.[0]?.properties ?? {}))
  const keysB = new Set(Object.keys(b?.features?.[0]?.properties ?? {}))

  return {
    sameType: (a?.type === b?.type),
    aCount: a?.features?.length ?? 0,
    bCount: b?.features?.length ?? 0,
    keysOnlyA: [...keysA].filter((k) => !keysB.has(k)),
    keysOnlyB: [...keysB].filter((k) => !keysA.has(k)),
    commonKeys: [...keysA].filter((k) => keysB.has(k)),
  }
}

/**
 * 要素集合 → 按几何类型统计
 * @param {Array} features
 * @returns {Record<string, number>}
 */
export const countByGeometryType = (features) => {
  const list = features?.features ?? features ?? []
  return list.reduce((acc, { geometry }) => {
    const t = geometry?.type ?? 'Unknown'
    return { ...acc, [t]: (acc[t] ?? 0) + 1 }
  }, {})
}