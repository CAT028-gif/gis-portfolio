import { useMapStore } from '../stores/mapStore.js'
import demoData from '../data/demo-geojson.js'

/**
 * useLayers — 图层操作组合式函数
 *
 * 封装图层加载、显隐同步、排序、克隆、删除等操作。
 * 内部通过 store 管理状态，通过 mapRef 同步地图渲染。
 *
 * @param {import('vue').Ref} mapRef — LeafletMap 组件引用
 * @returns {Object} 图层操作方法
 */
export function useLayers(mapRef) {
  const store = useMapStore()

  /** 加载 GeoJSON 数据 → 创建图层 + 同步到地图 */
  function loadGeoJSON(data) {
    store.addLayer(data)
    mapRef.value?.loadGeoJSON(data)
  }

  /** 加载演示数据 */
  function loadDemoData() {
    loadGeoJSON(demoData)
  }

  /** 把可见图层同步到地图（清除旧图层 → 重新加载） */
  function syncToMap() {
    mapRef.value?.clearGeoJSON()
    store.visibleLayers.forEach((l) => {
      mapRef.value?.loadGeoJSON(l.data)
    })
  }

  /** 图层变化时触发 */
  function onLayerChanged() {
    syncToMap()
  }

  /** 图层可见性切换时触发 */
  function onLayerVisibilityChange() {
    syncToMap()
  }

  /** 缩放至图层中心 */
  function onLayerZoomTo({ lng, lat }) {
    mapRef.value?.setCenter(lat, lng, 10)
  }

  return {
    loadGeoJSON,
    loadDemoData,
    syncToMap,
    onLayerChanged,
    onLayerVisibilityChange,
    onLayerZoomTo,
    store,
  }
}