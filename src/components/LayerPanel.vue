<script setup>
import { ref, computed } from 'vue'

const emit = defineEmits(['visibility-change', 'layer-changed'])

const props = defineProps({
  manager: { type: Object, required: true },
  layers:  { type: Array, default: () => [] },
})

const searchQuery = ref('')          // 图层搜索关键词
const expandedId = ref(null)         // 当前展开的图层 id
const filterKey = ref('')
const filterValue = ref('')
const filterMode = ref('exact')

const colors = [
  '#e94560', '#2980b9', '#27ae60', '#f39c12',
  '#8e44ad', '#1abc9c', '#e74c3c', '#3498db',
]

function layerColor(index) {
  return colors[index % colors.length]
}

// -- computed：搜索过滤后的图层列表 --
const filteredLayers = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return props.layers
  return props.layers.filter((layer) =>
    layer.name.toLowerCase().includes(q),
  )
})

function onVisibilityChange(layer) {
  emit('visibility-change', layer)
}

function onRemove(layer) {
  props.manager.remove(layer.id)
  if (expandedId.value === layer.id) expandedId.value = null
  emit('layer-changed', { type: 'remove', layer })
}

function onMoveUp(layer) {
  props.manager.moveUp(layer.id)
  emit('layer-changed', { type: 'move', layer })
}

function onMoveDown(layer) {
  props.manager.moveDown(layer.id)
  emit('layer-changed', { type: 'move', layer })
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

function toggleExpand(layer) {
  expandedId.value = expandedId.value === layer.id ? null : layer.id
}
</script>

<template>
  <div class="lp">
    <!-- ====== 图层搜索栏 ====== -->
    <div v-if="layers.length > 0" class="lp-search">
      <span class="lp-search-icon">&#x1F50D;</span>
      <input
        v-model="searchQuery"
        class="lp-search-input"
        placeholder="搜索图层..."
        autocomplete="off"
      />
      <button
        v-if="searchQuery"
        class="lp-search-clear"
        @click="searchQuery = ''"
        title="清除"
      >&#x2715;</button>
    </div>

    <div v-if="layers.length === 0" class="lp-empty">
      暂无图层，加载 GeoJSON 数据后自动创建
    </div>

    <div v-else-if="filteredLayers.length === 0" class="lp-empty">
      无匹配图层 "{{ searchQuery }}"
    </div>

    <!-- ====== v-for 图层列表 ====== -->
    <div
      v-for="(layer, i) in filteredLayers"
      :key="layer.id"
      class="lp-layer"
      :class="{
        hidden: !layer.visible,
        expanded: expandedId === layer.id,
      }"
    >
      <!-- 图层行：复选框(v-model) + 颜色 + 名称 + 数量 + 展开 -->
      <div class="lp-row" @click="toggleExpand(layer)">
        <!-- v-model 显隐控制 -->
        <label class="lp-checkbox" @click.stop>
          <input
            type="checkbox"
            v-model="layer.visible"
            @change="onVisibilityChange(layer)"
          />
          <span class="lp-checkmark" />
        </label>

        <span class="lp-color" :style="{ background: layerColor(i) }" />
        <span class="lp-name">{{ layer.name }}</span>
        <span class="lp-count">{{ layer.count }}</span>
        <span class="lp-arrow" :class="{ open: expandedId === layer.id }">&#x25B8;</span>
      </div>

      <!-- 展开详情 -->
      <div v-if="expandedId === layer.id" class="lp-detail">
        <!-- 几何类型标签 -->
        <div class="lp-info">
          <span
            v-for="(v, k) in layer.geometryTypes"
            :key="k"
            class="lp-type-tag"
          >
            {{ k.replace('Multi', '') }}:{{ v }}
          </span>
        </div>

        <!-- 坐标点数 -->
        <div class="lp-meta">
          坐标点 {{ layer.coordCount }} &middot;
          中心 {{ layer.center?.[0]?.toFixed(4) }}, {{ layer.center?.[1]?.toFixed(4) }}
        </div>

        <!-- 操作按钮 -->
        <div class="lp-actions">
          <button class="lp-btn" @click.stop="onZoomTo(layer)" title="缩放到图层">
            &#x1F50D;
          </button>
          <button class="lp-btn" @click.stop="onMoveUp(layer)" title="上移">
            &#x25B2;
          </button>
          <button class="lp-btn" @click.stop="onMoveDown(layer)" title="下移">
            &#x25BC;
          </button>
          <button class="lp-btn" @click.stop="onClone(layer)" title="克隆">
            &#x1F4CB;
          </button>
          <button class="lp-btn lp-btn-danger" @click.stop="onRemove(layer)" title="删除">
            &#x2715;
          </button>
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
            :list="`lp-keys-${layer.id}`"
          />
          <datalist :id="`lp-keys-${layer.id}`">
            <option v-for="k in layer.propertyKeys()" :key="k" :value="k" />
          </datalist>
          <input
            v-model="filterValue"
            class="lp-input"
            placeholder="值"
            @keyup.enter="onFilter(layer)"
          />
          <button class="lp-btn lp-btn-filter" @click.stop="onFilter(layer)">+</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.lp { font-size: 11px; }

/* ====== 搜索栏 ====== */
.lp-search {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 6px;
  padding: 3px 6px;
  border: 1px solid var(--color-input-border);
  border-radius: 5px;
  background: var(--color-input-bg);
  transition: border-color 0.2s;
}
.lp-search:focus-within {
  border-color: var(--color-accent);
}
.lp-search-icon {
  font-size: 12px;
  flex-shrink: 0;
  opacity: 0.5;
}
.lp-search-input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  color: var(--color-input-text);
  font-size: 10px;
  padding: 2px 0;
}
.lp-search-input::placeholder {
  color: var(--color-text-muted);
}
.lp-search-clear {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  border: none;
  border-radius: 50%;
  background: var(--color-text-muted);
  color: var(--color-surface);
  font-size: 9px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  line-height: 1;
  opacity: 0.5;
  transition: opacity 0.15s;
}
.lp-search-clear:hover {
  opacity: 1;
}

.lp-empty {
  color: var(--color-text-muted);
  font-size: 10px;
  text-align: center;
  padding: 8px 0;
}

/* ====== 图层卡片 ====== */
.lp-layer {
  margin-bottom: 4px;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background: var(--color-surface);
  transition: opacity 0.3s, border-color 0.2s;
  overflow: hidden;
}
.lp-layer.hidden {
  opacity: 0.5;
}
.lp-layer.expanded {
  border-color: var(--color-accent);
}

/* ====== 图层行 ====== */
.lp-row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 6px;
  cursor: pointer;
  user-select: none;
  transition: background 0.15s;
}
.lp-row:hover {
  background: var(--color-surface-hover);
}

/* v-model 复选框 */
.lp-checkbox {
  position: relative;
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  cursor: pointer;
}
.lp-checkbox input {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}
.lp-checkmark {
  position: absolute;
  inset: 0;
  border: 1.5px solid var(--color-text-muted);
  border-radius: 3px;
  background: var(--color-input-bg);
  transition: all 0.15s;
}
.lp-checkbox input:checked + .lp-checkmark {
  background: var(--color-accent);
  border-color: var(--color-accent);
}
.lp-checkbox input:checked + .lp-checkmark::after {
  content: '';
  position: absolute;
  left: 3px;
  top: 1px;
  width: 5px;
  height: 8px;
  border: solid #fff;
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
}

.lp-color {
  width: 8px;
  height: 8px;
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
  flex-shrink: 0;
}
.lp-arrow {
  font-size: 12px;
  color: var(--color-text-muted);
  transition: transform 0.2s;
  flex-shrink: 0;
}
.lp-arrow.open {
  transform: rotate(90deg);
}

/* ====== 展开详情 ====== */
.lp-detail {
  padding: 4px 6px 6px;
  border-top: 1px solid var(--color-border-light);
  animation: lp-slide 0.2s ease;
}
@keyframes lp-slide {
  from { opacity: 0; transform: translateY(-4px); }
  to   { opacity: 1; transform: translateY(0); }
}

.lp-info {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
  margin-bottom: 4px;
}
.lp-type-tag {
  font-size: 9px;
  padding: 1px 4px;
  border-radius: 3px;
  background: var(--color-accent-bg);
  color: var(--color-accent);
}

.lp-meta {
  font-size: 9px;
  color: var(--color-text-muted);
  margin-bottom: 4px;
}

/* 操作按钮 */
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

/* 过滤工具 */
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