<script setup>
import { ref } from 'vue'

const emit = defineEmits(['visibility-change', 'layer-changed'])

const props = defineProps({
  manager: { type: Object, required: true },
  layers:  { type: Array, default: () => [] },
})

const filterKey = ref('')
const filterValue = ref('')
const filterMode = ref('exact') // 'exact' | 'like'

// -- 颜色方案（循环使用） --
const colors = [
  '#e94560', '#2980b9', '#27ae60', '#f39c12',
  '#8e44ad', '#1abc9c', '#e74c3c', '#3498db',
]

function layerColor(index) {
  return colors[index % colors.length]
}

function onToggle(layer) {
  layer.visible = !layer.visible
  emit('visibility-change', layer)
}

function onRemove(layer) {
  props.manager.remove(layer.id)
  emit('layer-changed', { type: 'remove', layer })
}

function onMoveUp(layer) {
  props.manager.moveUp(layer.id)
}

function onMoveDown(layer) {
  props.manager.moveDown(layer.id)
}

function onClone(layer) {
  const clone = layer.clone(`${layer.name} (副本)`)
  props.manager.add(clone)
  emit('layer-changed', { type: 'add', layer: clone })
}

function onFilter(layer) {
  const key = filterKey.value.trim()
  const val = filterValue.value.trim()
  if (!key || !val) return

  let filtered
  if (filterMode.value === 'exact') {
    filtered = layer.filterWhere(key, val)
  } else {
    filtered = layer.filterLike(key, val)
  }
  if (filtered.count > 0) {
    props.manager.add(filtered)
    emit('layer-changed', { type: 'add', layer: filtered })
  }
  filterValue.value = ''
}

function onZoomTo(layer) {
  const c = layer.center
  if (!c) return
  emit('zoom-to', { lng: c[0], lat: c[1] })
}
</script>

<template>
  <div class="lp">
    <div v-if="layers.length === 0" class="lp-empty">暂无图层，加载 GeoJSON 数据后自动创建</div>

    <div
      v-for="(layer, i) in layers"
      :key="layer.id"
      class="lp-layer"
      :class="{ hidden: !layer.visible }"
    >
      <!-- 图层头部 -->
      <div class="lp-header">
        <span class="lp-color" :style="{ background: layerColor(i) }" />
        <span class="lp-name">{{ layer.name }}</span>
        <span class="lp-count">{{ layer.count }}</span>
        <button
          class="lp-btn lp-toggle"
          :title="layer.visible ? '隐藏' : '显示'"
          @click="onToggle(layer)"
        >
          {{ layer.visible ? '&#x1F441;' : '&#x1F576;' }}
        </button>
      </div>

      <!-- 图层信息 -->
      <div class="lp-info">
        <span v-for="(v, k) in layer.geometryTypes" :key="k" class="lp-type-tag">
          {{ k.replace('Multi', '') }}:{{ v }}
        </span>
      </div>

      <!-- 操作按钮 -->
      <div class="lp-actions">
        <button class="lp-btn" @click="onZoomTo(layer)" title="缩放到图层">&#x1F50D;</button>
        <button class="lp-btn" @click="onMoveUp(layer)" title="上移">&#x25B2;</button>
        <button class="lp-btn" @click="onMoveDown(layer)" title="下移">&#x25BC;</button>
        <button class="lp-btn" @click="onClone(layer)" title="克隆">&#x1F4CB;</button>
        <button class="lp-btn lp-btn-danger" @click="onRemove(layer)" title="删除">&#x2715;</button>
      </div>

      <!-- 过滤工具 -->
      <div class="lp-filter">
        <select v-model="filterMode" class="lp-select">
          <option value="exact">精确</option>
          <option value="like">模糊</option>
        </select>
        <input
          v-model="filterKey"
          class="lp-input"
          placeholder="字段"
          list="lp-prop-keys"
        />
        <datalist id="lp-prop-keys">
          <option v-for="k in layer.propertyKeys()" :key="k" :value="k" />
        </datalist>
        <input
          v-model="filterValue"
          class="lp-input"
          placeholder="值"
          @keyup.enter="onFilter(layer)"
        />
        <button class="lp-btn lp-btn-filter" @click="onFilter(layer)">+</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.lp { font-size: 11px; }

.lp-empty {
  color: var(--color-text-muted);
  font-size: 10px;
  text-align: center;
  padding: 8px 0;
}

/* 图层卡片 */
.lp-layer {
  padding: 6px;
  margin-bottom: 6px;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background: var(--color-surface);
  transition: opacity 0.3s, border-color 0.2s;
}
.lp-layer.hidden {
  opacity: 0.5;
  border-color: var(--color-border-light);
}

.lp-header {
  display: flex;
  align-items: center;
  gap: 6px;
}
.lp-color {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}
.lp-name {
  flex: 1;
  font-weight: 600;
  color: var(--color-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.lp-count {
  font-size: 10px;
  color: var(--color-text-muted);
  background: var(--color-zoom-hover);
  padding: 0 5px;
  border-radius: 3px;
}

.lp-info {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
  margin: 4px 0;
}
.lp-type-tag {
  font-size: 9px;
  padding: 1px 4px;
  border-radius: 3px;
  background: var(--color-accent-bg);
  color: var(--color-accent);
}

.lp-actions {
  display: flex;
  gap: 2px;
  margin-bottom: 4px;
}

.lp-btn {
  width: 22px;
  height: 22px;
  border: 1px solid var(--color-border-light);
  border-radius: 4px;
  background: var(--color-tile-btn-bg);
  color: var(--color-text-secondary);
  font-size: 10px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s;
  padding: 0;
}
.lp-btn:hover {
  background: var(--color-tile-btn-hover);
  border-color: var(--color-text-muted);
}
.lp-btn-danger:hover {
  background: rgba(231, 76, 60, 0.15);
  border-color: #e74c3c;
  color: #e74c3c;
}
.lp-btn-filter {
  background: var(--color-accent-bg);
  color: var(--color-accent);
  border-color: var(--color-accent-bg);
  font-weight: 700;
  font-size: 14px;
  line-height: 1;
}

.lp-toggle {
  font-size: 12px;
  border: none;
  background: transparent;
}

.lp-filter {
  display: flex;
  gap: 2px;
  align-items: center;
}
.lp-select {
  width: 40px;
  padding: 2px;
  border: 1px solid var(--color-input-border);
  border-radius: 3px;
  font-size: 9px;
  background: var(--color-input-bg);
  color: var(--color-input-text);
}
.lp-input {
  flex: 1;
  min-width: 0;
  padding: 2px 4px;
  border: 1px solid var(--color-input-border);
  border-radius: 3px;
  font-size: 9px;
  background: var(--color-input-bg);
  color: var(--color-input-text);
  outline: none;
}
.lp-input:focus { border-color: var(--color-accent); }
</style>