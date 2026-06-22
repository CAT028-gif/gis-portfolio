import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { LayerManager, Layer } from '../models/Layer.js'
import demoData from '../data/demo-geojson.js'

/**
 * 全局地图与图层状态管理
 * 用 Pinia 管理 map 实例、图层列表、瓦片源等跨组件共享状态
 */
export const useMapStore = defineStore('map', () => {
  // ============================================================
  // -- State --
  // ============================================================

  /** 真实的 Leaflet L.map 实例 */
  const mapInstance = ref(null)

  /** 响应式图层列表（Layer 实例数组） */
  const layers = ref([])

  /** 当前瓦片源 key */
  const activeTile = ref('gaode')

  /** 当前 GeoJSON 原始数据 */
  const geojsonData = ref(null)

  // 内部 LayerManager 实例（eager 初始化，避免模板访问 null）
  const _manager = new LayerManager([], _syncLayers)

  // ============================================================
  // -- Getters --
  // ============================================================

  /** 可见图层列表 */
  const visibleLayers = computed(() => layers.value.filter((l) => l.visible))

  /** 可见图层数量 */
  const visibleCount = computed(() => visibleLayers.value.length)

  /** 总图层数量 */
  const totalCount = computed(() => layers.value.length)

  /** 图层管理器引用 */
  const manager = computed(() => _manager)

  // ============================================================
  // -- 内部方法 --
  // ============================================================

  function _syncLayers() {
    layers.value = [..._manager.layers]
  }

  // ============================================================
  // -- Actions --
  // ============================================================

  /**
   * 设置 map 实例（由 LeafletMap @ready 事件调用）
   */
  function setMapInstance(map) {
    mapInstance.value = map
  }

  /**
   * 加载 GeoJSON 数据 → 创建 Layer → 加入管理器
   */
  function addLayer(data, name) {
    const layerName = name || `图层 ${_manager.count + 1}`
    const layer = _manager.add(data, layerName)
    geojsonData.value = data
    _syncLayers()
    return layer
  }

  /**
   * 移除图层
   */
  function removeLayer(id) {
    _manager.remove(id)
    _syncLayers()
  }

  /**
   * 切换图层可见性
   */
  function toggleLayerVisibility(id) {
    _manager.toggle(id)
    _syncLayers()
  }

  /**
   * 按 ID 获取图层
   */
  function getLayer(id) {
    return _manager?.get(id)
  }

  /**
   * 切换瓦片源
   */
  function setTileSource(key) {
    activeTile.value = key
  }

  /**
   * 加载演示数据
   */
  function loadDemoData() {
    return addLayer(demoData, '演示数据')
  }

  /**
   * 移动图层层级
   */
  function moveLayerUp(id) {
    _manager?.moveUp(id)
    _syncLayers()
  }
  function moveLayerDown(id) {
    _manager?.moveDown(id)
    _syncLayers()
  }

  /**
   * 克隆图层
   */
  function cloneLayer(id) {
    const layer = _manager.get(id)
    if (layer) {
      const clone = layer.clone(`${layer.name} (副本)`)
      _manager.add(clone)
      _syncLayers()
      return clone
    }
  }

  /**
   * 清空所有图层
   */
  function clearLayers() {
    _manager?.clear()
    _syncLayers()
    geojsonData.value = null
  }

  return {
    // persist 配置 (被 persistPlugin 读取)
    persist: {
      key: 'map',
      omit: ['mapInstance', 'layers', '_manager', 'manager', 'visibleLayers', 'visibleCount', 'totalCount'],
    },
    // State
    mapInstance,
    layers,
    activeTile,
    geojsonData,
    // Getters
    visibleLayers,
    visibleCount,
    totalCount,
    manager,
    // Actions
    setMapInstance,
    addLayer,
    removeLayer,
    toggleLayerVisibility,
    getLayer,
    setTileSource,
    loadDemoData,
    moveLayerUp,
    moveLayerDown,
    cloneLayer,
    clearLayers,
  }
})