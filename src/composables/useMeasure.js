import { ref } from 'vue'
import L from 'leaflet'
import { formatCoord } from '../utils/geo.js'

/**
 * useMeasure — 测量工具组合式函数
 *
 * 封装距离/面积测量模式及点位管理。
 * 通过 mapRef 间接操作 Leaflet 地图上的标记。
 *
 * @param {import('vue').Ref} mapRef — LeafletMap 组件引用
 * @returns {Object} 测量状态与操作方法
 */
export function useMeasure(mapRef) {
  const mode = ref('none')          // 'none' | 'distance' | 'area'
  const points = ref([])            // [[lat, lng], ...]
  const markers = ref([])           // Leaflet marker 引用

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
    points.value.push([lat, lng])
    const m = mapRef.value?.addMarker(lat, lng, {
      icon: L.divIcon({
        className: 'measure-marker',
        html: `<span>${points.value.length}</span>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      }),
    })
    if (m) {
      markers.value.push(m)
      m.bindPopup(`<b>P${points.value.length}</b><br/>${formatCoord([lat, lng])}`)
    }
  }

  // -- 移除测量点 --
  function removePoint(idx) {
    markers.value[idx]?.remove?.()
    markers.value.splice(idx, 1)
    points.value.splice(idx, 1)
    // 重新编号
    markers.value.forEach((mk, i) => {
      mk.setIcon(L.divIcon({
        className: 'measure-marker',
        html: `<span>${i + 1}</span>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      }))
    })
  }

  // -- 清空所有测量 --
  function clear() {
    markers.value.forEach((m) => m.remove?.())
    markers.value = []
    points.value = []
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