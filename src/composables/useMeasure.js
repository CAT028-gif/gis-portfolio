import { ref } from 'vue'
import L from 'leaflet'
import { formatCoord } from '../utils/geo.js'

/**
 * useMeasure — 测量工具组合式函数
 *
 * 封装距离/面积测量模式、点位管理及折线/多边形图形绘制。
 *
 * @param {import('vue').Ref} mapRef — LeafletMap 组件引用
 * @returns {Object} 测量状态与操作方法
 */
export function useMeasure(mapRef) {
  const mode = ref('none')          // 'none' | 'distance' | 'area'
  const points = ref([])            // [[lat, lng], ...]
  const markers = ref([])           // Leaflet marker 引用
  let overlayLayer = null           // L.polyline / L.polygon 实例

  // -- 获取 Leaflet 原生 map 实例 --
  function getLeafletMap() {
    return mapRef.value?.getMap?.() || null
  }

  // -- 更新地图上的折线/多边形 --
  function updateOverlay() {
    const map = getLeafletMap()
    // 移除旧图形
    if (overlayLayer) {
      overlayLayer.remove()
      overlayLayer = null
    }
    // 点数不足时不绘制
    if (points.value.length < 2) return

    const latlngs = points.value.map(([lat, lng]) => [lat, lng])

    if (mode.value === 'distance') {
      // 折线
      overlayLayer = L.polyline(latlngs, {
        color: '#e74c3c',
        weight: 3,
        opacity: 0.8,
        dashArray: '8, 6',
      }).addTo(map)
      // 显示每段距离
      for (let i = 1; i < latlngs.length; i++) {
        const mid = [(latlngs[i-1][0] + latlngs[i][0]) / 2,
                     (latlngs[i-1][1] + latlngs[i][1]) / 2]
        const d = distance(latlngs[i-1], latlngs[i])
        L.marker(mid, {
          icon: L.divIcon({
            className: 'measure-label',
            html: `<span class="measure-label-text">${fmtDist(d)}</span>`,
            iconSize: [0, 0],
            iconAnchor: [0, 0],
          }),
          interactive: false,
        }).addTo(overlayLayer)
      }
    } else if (mode.value === 'area' && points.value.length >= 3) {
      // 多边形
      overlayLayer = L.polygon(latlngs, {
        color: '#9b59b6',
        weight: 3,
        opacity: 0.8,
        fillColor: '#9b59b6',
        fillOpacity: 0.15,
      }).addTo(map)
    }
  }

  // -- 测量模式切换 --
  function setMode(m) {
    if (mode.value === m) {
      mode.value = 'none'
      clear()
    } else {
      mode.value = m
      clear()
    }
  }

  // -- 添加测量点 --
  function addPoint(lat, lng) {
    points.value = [...points.value, [lat, lng]]
    const m = mapRef.value?.addMarker(lat, lng, {
      icon: L.divIcon({
        className: 'measure-marker',
        html: `<span>${points.value.length}</span>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      }),
    })
    if (m) {
      markers.value = [...markers.value, m]
      m.bindPopup(`<b>P${points.value.length}</b><br/>${formatCoord([lat, lng])}`)
    }
    updateOverlay()
  }

  // -- 移除测量点 --
  function removePoint(idx) {
    markers.value[idx]?.remove?.()
    const mk = [...markers.value]
    mk.splice(idx, 1)
    markers.value = mk
    const pts = [...points.value]
    pts.splice(idx, 1)
    points.value = pts
    // 重新编号
    markers.value.forEach((mk, i) => {
      mk.setIcon(L.divIcon({
        className: 'measure-marker',
        html: `<span>${i + 1}</span>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      }))
    })
    updateOverlay()
  }

  // -- 清空所有测量 --
  function clear() {
    markers.value.forEach((m) => m.remove?.())
    markers.value = []
    points.value = []
    if (overlayLayer) {
      overlayLayer.remove()
      overlayLayer = null
    }
  }

  // -- 工具函数 --
  function distance(a, b) {
    const R = 6371000
    const dLat = (b[0] - a[0]) * Math.PI / 180
    const dLng = (b[1] - a[1]) * Math.PI / 180
    const sa = Math.sin(dLat / 2)
    const sc = Math.sin(dLng / 2)
    const aa = sa * sa + Math.cos(a[0] * Math.PI / 180) * Math.cos(b[0] * Math.PI / 180) * sc * sc
    return R * 2 * Math.atan2(Math.sqrt(aa), Math.sqrt(1 - aa))
  }

  function fmtDist(m) {
    if (m == null) return '--'
    if (m < 1) return `${(m * 100).toFixed(1)} cm`
    if (m < 1000) return `${m.toFixed(1)} m`
    return `${(m / 1000).toFixed(2)} km`
  }

  return {
    measureMode: mode,
    measurePoints: points,
    measureMarkers: markers,
    setMeasureMode: setMode,
    addMeasurePoint: addPoint,
    removeMeasurePoint: removePoint,
    clearMeasure: clear,
  }
}