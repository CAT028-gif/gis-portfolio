import { ref, computed, watch } from 'vue'

/**
 * useTools — 工具栏工具状态管理
 *
 * 管理当前激活的工具（平移/测距/测面积/标记），
 * 并同步修改地图 DOM 元素的光标样式。
 *
 * @param {import('vue').Ref} mapRef — LeafletMap 组件引用
 * @returns {Object} 工具状态与操作方法
 */
export function useTools(mapRef) {
  const activeTool = ref('pan')   // 'pan' | 'distance' | 'area' | 'marker'

  // 工具 → 光标映射
  const CURSOR_MAP = {
    pan:      'grab',
    distance: 'crosshair',
    area:     'crosshair',
    marker:   'crosshair',
  }

  /** 当前光标样式 */
  const cursor = computed(() => CURSOR_MAP[activeTool.value] || 'default')

  // 监听 activeTool 变化 → 同步到地图 DOM
  watch(activeTool, (tool) => {
    const mapEl = mapRef.value?.getMap()?.getContainer()
    if (mapEl) {
      mapEl.style.cursor = CURSOR_MAP[tool] || 'default'
    }
  })

  /** 切换工具（同工具再点则回到平移） */
  function setTool(tool) {
    if (activeTool.value === tool) {
      activeTool.value = 'pan'
    } else {
      activeTool.value = tool
    }
  }

  /** 是否为测量模式 */
  const isMeasuring = computed(() =>
    activeTool.value === 'distance' || activeTool.value === 'area',
  )

  return {
    activeTool,
    cursor,
    setTool,
    isMeasuring,
  }
}