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