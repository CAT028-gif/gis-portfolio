import {
  filterFeatures, where, whereLike, whereBetween,
  aggregate, countByGeometryType, collectionCenter,
  featuresToCoords, extractCoords, bbox,
} from '../utils/geo.js'

/**
 * 图层数据模型
 * 封装 GeoJSON 数据 + 样式 + 可见性 + 操作
 */
export class Layer {
  /** @type {string} */
  id
  /** @type {string} */
  name
  /** @type {'FeatureCollection'|'Feature'|'Geometry'} */
  type
  /** @type {object} GeoJSON 原始数据 */
  #raw
  /** @type {boolean} */
  #visible = true
  /** @type {number} 0-1 */
  opacity = 1.0
  /** @type {object} Leaflet 样式 */
  style = {
    color: '#e94560',
    weight: 2,
    fillColor: '#e94560',
    fillOpacity: 0.15,
  }
  /** @type {object} 元数据/标签 */
  meta = {}

  /**
   * @param {object} geojson  GeoJSON 数据
   * @param {string} [name]   图层名称
   * @param {object} [opts]   可选配置
   */
  constructor(geojson, name = '未命名图层', opts = {}) {
    this.id = opts.id ?? `layer_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
    this.name = name
    this.type = geojson?.type ?? 'unknown'
    this.#raw = geojson
    this.opacity = opts.opacity ?? 1.0
    this.style = { ...this.style, ...opts.style }
    this.meta = { ...opts.meta }
    this.#visible = opts.visible ?? true
  }

  // ========== 属性访问器 ==========

  /** 原始 GeoJSON 数据 */
  get data() { return this.#raw }

  /** 要素数组 */
  get features() {
    if (this.#raw?.type === 'FeatureCollection') return this.#raw.features ?? []
    if (this.#raw?.type === 'Feature') return [this.#raw]
    return []
  }

  /** 要素数量 */
  get count() { return this.features.length }

  /** 可见性 */
  get visible() { return this.#visible }
  set visible(v) { this.#visible = !!v }

  /** 坐标点数 */
  get coordCount() {
    return featuresToCoords(this.features).length
  }

  /** 几何类型分布 */
  get geometryTypes() {
    return countByGeometryType(this.features)
  }

  /** 包围盒 */
  get bounds() {
    const coords = featuresToCoords(this.features)
    if (!coords.length) return null
    const latlngs = coords.map(([lng, lat]) => [lat, lng])
    return bbox(latlngs)
  }

  /** 几何中心 */
  get center() {
    return collectionCenter(this.features)
  }

  // ========== 数据操作 ==========

  /**
   * 获取属性键列表
   * @returns {string[]}
   */
  propertyKeys() {
    const keys = new Set()
    this.features.forEach(({ properties }) => {
      Object.keys(properties ?? {}).forEach((k) => keys.add(k))
    })
    return [...keys]
  }

  /**
   * 精确匹配过滤，返回新 Layer
   * @param {string} key
   * @param {*} value
   * @returns {Layer}
   */
  filterWhere(key, value) {
    const filtered = where(this.features, key, value)
    return this.#cloneWithFeatures(filtered, `${this.name} (${key}=${value})`)
  }

  /**
   * 模糊匹配过滤，返回新 Layer
   * @param {string} key
   * @param {string} keyword
   * @returns {Layer}
   */
  filterLike(key, keyword) {
    const filtered = whereLike(this.features, key, keyword)
    return this.#cloneWithFeatures(filtered, `${this.name} (${key}~${keyword})`)
  }

  /**
   * 数值范围过滤，返回新 Layer
   * @param {string} key
   * @param {number} min
   * @param {number} max
   * @returns {Layer}
   */
  filterBetween(key, min, max) {
    const filtered = whereBetween(this.features, key, min, max)
    return this.#cloneWithFeatures(filtered, `${this.name} (${key} ${min}-${max})`)
  }

  /**
   * 自定义过滤，返回新 Layer
   * @param {(f, i) => boolean} predicate
   * @param {string} [suffix]
   * @returns {Layer}
   */
  filter(predicate, suffix = 'filtered') {
    const filtered = filterFeatures(this.features, predicate)
    return this.#cloneWithFeatures(filtered, `${this.name} (${suffix})`)
  }

  /**
   * 添加单个要素
   * @param {object} feature
   */
  addFeature(feature) {
    if (this.#raw?.type === 'FeatureCollection') {
      this.#raw.features.push(feature)
    } else {
      // 单 Feature → 升级为 FeatureCollection
      this.#raw = {
        type: 'FeatureCollection',
        features: [this.#raw, feature].filter(Boolean),
      }
    }
  }

  /**
   * 删除要素（按索引或属性匹配）
   * @param {number|object} target  索引 或 { key, value }
   * @returns {number} 删除数量
   */
  removeFeature(target) {
    const features = this.features
    if (typeof target === 'number') {
      features.splice(target, 1)
      return 1
    }
    if (target?.key && target?.value !== undefined) {
      const before = features.length
      this.#raw = { type: 'FeatureCollection', features: features.filter(
        ({ properties }) => properties?.[target.key] !== target.value
      )}
      return before - this.features.length
    }
    return 0
  }

  /**
   * 更新要素属性
   * @param {number} index
   * @param {object} props
   */
  updateFeatureProperties(index, props) {
    const f = this.features[index]
    if (f) {
      f.properties = { ...f.properties, ...props }
    }
  }

  /**
   * 聚合统计
   * @param {string} key  数值属性名
   * @returns {{ count, sum, avg, min, max }}
   */
  stats(key) {
    return aggregate(this.features, key)
  }

  // ========== 导出 ==========

  /** 导出为 GeoJSON 对象 */
  toGeoJSON() {
    return this.#raw
  }

  /** 导出为 JSON 字符串 */
  toJSON() {
    return JSON.stringify(this.#raw, null, 2)
  }

  /** 克隆 */
  clone(name) {
    return new Layer(structuredClone(this.#raw), name ?? this.name, {
      style: { ...this.style },
      opacity: this.opacity,
      visible: this.#visible,
      meta: { ...this.meta },
    })
  }

  // ========== 私有方法 ==========

  /** 用新要素数组创建 Layer */
  #cloneWithFeatures(features, name) {
    return new Layer(
      { type: 'FeatureCollection', features },
      name,
      {
        style: { ...this.style },
        opacity: this.opacity,
        visible: this.#visible,
        meta: { ...this.meta },
      }
    )
  }
}

// ============================================================
//  LayerManager — 多图层管理器
// ============================================================

export class LayerManager {
  /** @type {Layer[]} */
  #layers = []
  /** 变更回调 */
  #onChange = null

  /**
   * @param {Layer[]} [layers]  初始图层
   * @param {() => void} [onChange] 图层变更回调
   */
  constructor(layers = [], onChange) {
    this.#layers = [...layers]
    this.#onChange = onChange ?? null
  }

  // ========== 属性 ==========

  get layers() { return [...this.#layers] }
  get count() { return this.#layers.length }
  get visibleLayers() { return this.#layers.filter((l) => l.visible) }

  // ========== CRUD ==========

  /**
   * 添加图层
   * @param {Layer|object} layer  Layer 实例或 GeoJSON 对象
   * @param {string} [name]
   * @returns {Layer}
   */
  add(layer, name) {
    const l = layer instanceof Layer ? layer : new Layer(layer, name)
    this.#layers.push(l)
    this.#notify()
    return l
  }

  /**
   * 按 ID 移除图层
   * @param {string} id
   * @returns {boolean}
   */
  remove(id) {
    const idx = this.#layers.findIndex((l) => l.id === id)
    if (idx === -1) return false
    this.#layers.splice(idx, 1)
    this.#notify()
    return true
  }

  /**
   * 获取图层
   * @param {string} id
   * @returns {Layer|undefined}
   */
  get(id) {
    return this.#layers.find((l) => l.id === id)
  }

  /**
   * 按名称查找
   * @param {string} name
   * @returns {Layer[]}
   */
  findByName(name) {
    return this.#layers.filter((l) => l.name.includes(name))
  }

  /** 清空所有图层 */
  clear() {
    this.#layers = []
    this.#notify()
  }

  // ========== 层级操作 ==========

  /**
   * 上移一层
   * @param {string} id
   */
  moveUp(id) {
    const idx = this.#layers.findIndex((l) => l.id === id)
    if (idx <= 0) return
    [this.#layers[idx - 1], this.#layers[idx]] = [this.#layers[idx], this.#layers[idx - 1]]
    this.#notify()
  }

  /**
   * 下移一层
   * @param {string} id
   */
  moveDown(id) {
    const idx = this.#layers.findIndex((l) => l.id === id)
    if (idx === -1 || idx >= this.#layers.length - 1) return
    [this.#layers[idx], this.#layers[idx + 1]] = [this.#layers[idx + 1], this.#layers[idx]]
    this.#notify()
  }

  /**
   * 置顶
   * @param {string} id
   */
  bringToFront(id) {
    const idx = this.#layers.findIndex((l) => l.id === id)
    if (idx === -1) return
    const [layer] = this.#layers.splice(idx, 1)
    this.#layers.push(layer)
    this.#notify()
  }

  // ========== 可见性 ==========

  /**
   * 切换可见性
   * @param {string} id
   */
  toggle(id) {
    const layer = this.get(id)
    if (layer) {
      layer.visible = !layer.visible
      this.#notify()
    }
  }

  /** 全部显示 */
  showAll() {
    this.#layers.forEach((l) => (l.visible = true))
    this.#notify()
  }

  /** 全部隐藏 */
  hideAll() {
    this.#layers.forEach((l) => (l.visible = false))
    this.#notify()
  }

  // ========== 查询 ==========

  /**
   * 获取所有图层的属性键合集
   * @returns {string[]}
   */
  allPropertyKeys() {
    const keys = new Set()
    this.#layers.forEach((l) => l.propertyKeys().forEach((k) => keys.add(k)))
    return [...keys]
  }

  /**
   * 遍历所有图层
   * @param {(layer: Layer, index: number) => void} fn
   */
  forEach(fn) {
    this.#layers.forEach(fn)
  }

  // ========== 内部 ==========

  #notify() {
    this.#onChange?.()
  }
}