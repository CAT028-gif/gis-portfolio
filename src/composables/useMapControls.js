/**
 * useMapControls — 地图控件操作组合式函数
 *
 * 封装缩放、复位正北、全屏、定位等地图控件操作。
 * 通过 mapRef 间接操作 Leaflet 地图实例。
 *
 * @param {import('vue').Ref} mapRef — LeafletMap 组件引用
 * @returns {Object} 地图控件操作方法
 */
export function useMapControls(mapRef) {
  /** 放大 */
  function zoomIn() {
    const map = mapRef.value?.getMap()
    if (map) map.setZoom(map.getZoom() + 1)
  }

  /** 缩小 */
  function zoomOut() {
    const map = mapRef.value?.getMap()
    if (map) map.setZoom(map.getZoom() - 1)
  }

  /** 复位正北 */
  function resetNorth() {
    const map = mapRef.value?.getMap()
    if (map) map.setView(map.getCenter(), map.getZoom(), { animate: true })
  }

  /** 全屏切换 */
  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen()
    } else {
      document.documentElement.requestFullscreen()
    }
  }

  /** 定位当前位置 */
  function locateMe() {
    mapRef.value?.locateMe()
  }

  return { zoomIn, zoomOut, resetNorth, toggleFullscreen, locateMe }
}