<script setup>
import { ref, computed, watch } from 'vue'
import {
  toPropertyTable, aggregate, groupBy, whereLike,
  sortBy, countByGeometryType, pluck,
} from '../utils/geo.js'

const props = defineProps({
  data: { type: Object, default: null },
})

const filterText = ref('')
const groupKey = ref('')
const sortKey = ref('')
const sortOrder = ref('asc')
const statKey = ref('')
const activeTab = ref('table') // 'table' | 'group' | 'stats' | 'types'

// -- 基础属性表 --
const table = computed(() => {
  if (!props.data) return []
  const tableData = toPropertyTable(props.data)
  return sortKey.value
    ? sortBy(tableData, sortKey.value, sortOrder.value)
    : tableData
})

// -- 过滤后的表 --
const filtered = computed(() => {
  if (!filterText.value.trim()) return table.value
  const kw = filterText.value
  return table.value.filter((row) =>
    Object.values(row).some((v) =>
      String(v ?? '').toLowerCase().includes(kw.toLowerCase())
    )
  )
})

// -- 属性列名 --
const columns = computed(() => {
  if (!filtered.value.length) return []
  const keys = new Set()
  filtered.value.forEach((row) => Object.keys(row).forEach((k) => keys.add(k)))
  return [...keys]
})

// -- 分组结果 --
const grouped = computed(() => {
  if (!groupKey.value || !props.data) return {}
  const list = props.data?.features ?? props.data ?? []
  return groupBy(list, groupKey.value)
})

// -- 分组键列表 --
const groupKeys = computed(() => Object.keys(grouped.value))

// -- 可用分组键 --
const availableKeys = computed(() => pluck(props.data?.features ?? [], groupKey.value || ''))

// -- 统计结果 --
const stats = computed(() => {
  if (!statKey.value || !props.data) return null
  return aggregate(props.data, statKey.value)
})

// -- 几何类型统计 --
const geoTypeCounts = computed(() => {
  if (!props.data) return {}
  return countByGeometryType(props.data)
})

// -- 总览 --
const overview = computed(() => {
  if (!props.data) return null
  const count = props.data?.features?.length ?? 0
  const types = countByGeometryType(props.data)
  return { count, types }
})

function toggleSort(key) {
  if (sortKey.value === key) {
    sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortKey.value = key
    sortOrder.value = 'asc'
  }
}
</script>

<template>
  <div class="ft" v-if="data">
    <!-- 概览 -->
    <div class="ft-overview" v-if="overview">
      <span class="ft-badge">{{ overview.count }} 个要素</span>
      <span class="ft-badge" v-for="(v, k) in overview.types" :key="k">{{ k }}: {{ v }}</span>
    </div>

    <!-- Tab 切换 -->
    <div class="ft-tabs">
      <button
        v-for="t in [
          { key: 'table', label: '属性表' },
          { key: 'group', label: '分组' },
          { key: 'stats', label: '统计' },
          { key: 'types', label: '类型' },
        ]"
        :key="t.key"
        :class="['ft-tab', { active: activeTab === t.key }]"
        @click="activeTab = t.key"
      >
        {{ t.label }}
      </button>
    </div>

    <!-- 属性表 -->
    <div v-if="activeTab === 'table'" class="ft-table-wrap">
      <input
        v-model="filterText"
        class="ft-filter"
        placeholder="搜索属性..."
      />
      <div class="ft-table-scroll">
        <table class="ft-table">
          <thead>
            <tr>
              <th v-for="col in columns" :key="col" @click="toggleSort(col)" class="ft-th">
                {{ col }}
                <span v-if="sortKey === col">{{ sortOrder === 'asc' ? '▲' : '▼' }}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, i) in filtered" :key="i">
              <td v-for="col in columns" :key="col">{{ row[col] ?? '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="ft-table-info">
        {{ filtered.length }} / {{ table.length }} 条
      </div>
    </div>

    <!-- 分组 -->
    <div v-if="activeTab === 'group'" class="ft-group-wrap">
      <select v-model="groupKey" class="ft-select">
        <option value="">-- 选择分组字段 --</option>
        <option v-for="k in availableKeys" :key="k" :value="k">{{ k }}</option>
      </select>
      <div class="ft-group-list" v-if="groupKey">
        <div
          v-for="(items, key) in grouped"
          :key="key"
          class="ft-group-item"
        >
          <span class="ft-group-key">{{ key }}</span>
          <span class="ft-group-count">{{ items.length }} 个</span>
        </div>
      </div>
    </div>

    <!-- 统计 -->
    <div v-if="activeTab === 'stats'" class="ft-stats-wrap">
      <select v-model="statKey" class="ft-select">
        <option value="">-- 选择数值字段 --</option>
        <option v-for="k in availableKeys" :key="k" :value="k">{{ k }}</option>
      </select>
      <div v-if="stats" class="ft-stats-grid">
        <div class="ft-stat-item">
          <span class="ft-stat-label">总数</span>
          <span class="ft-stat-val">{{ stats.count }}</span>
        </div>
        <div class="ft-stat-item">
          <span class="ft-stat-label">合计</span>
          <span class="ft-stat-val">{{ stats.sum.toFixed(2) }}</span>
        </div>
        <div class="ft-stat-item">
          <span class="ft-stat-label">均值</span>
          <span class="ft-stat-val">{{ stats.avg.toFixed(2) }}</span>
        </div>
        <div class="ft-stat-item">
          <span class="ft-stat-label">最小</span>
          <span class="ft-stat-val">{{ stats.min.toFixed(2) }}</span>
        </div>
        <div class="ft-stat-item">
          <span class="ft-stat-label">最大</span>
          <span class="ft-stat-val">{{ stats.max.toFixed(2) }}</span>
        </div>
      </div>
    </div>

    <!-- 几何类型 -->
    <div v-if="activeTab === 'types'" class="ft-types-wrap">
      <div
        v-for="(count, type) in geoTypeCounts"
        :key="type"
        class="ft-type-item"
      >
        <span class="ft-type-name">{{ type }}</span>
        <div class="ft-type-bar-wrap">
          <div
            class="ft-type-bar"
            :style="{ width: Math.max(count / overview.count * 100, 3) + '%' }"
          />
        </div>
        <span class="ft-type-count">{{ count }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ft { font-size: 11px; }

/* 概览 */
.ft-overview {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 6px;
}
.ft-badge {
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 10px;
  background: var(--color-accent-bg);
  color: var(--color-accent);
}

/* Tab */
.ft-tabs {
  display: flex;
  gap: 2px;
  margin-bottom: 6px;
}
.ft-tab {
  flex: 1;
  padding: 3px 0;
  border: 1px solid var(--color-border-light);
  border-radius: 4px;
  background: var(--color-tile-btn-bg);
  color: var(--color-tile-btn-text);
  font-size: 10px;
  cursor: pointer;
  transition: all 0.2s;
}
.ft-tab:hover { background: var(--color-tile-btn-hover); }
.ft-tab.active {
  background: var(--color-accent-bg);
  color: var(--color-accent);
  border-color: var(--color-accent-bg);
  font-weight: 600;
}

/* 过滤输入 */
.ft-filter {
  width: 100%;
  padding: 3px 6px;
  border: 1px solid var(--color-input-border);
  border-radius: 4px;
  font-size: 10px;
  background: var(--color-input-bg);
  color: var(--color-input-text);
  margin-bottom: 4px;
  outline: none;
}
.ft-filter:focus { border-color: var(--color-accent); }

/* 表格 */
.ft-table-scroll {
  max-height: 160px;
  overflow: auto;
}
.ft-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 10px;
}
.ft-th {
  position: sticky;
  top: 0;
  padding: 3px 4px;
  background: var(--color-tile-btn-hover);
  color: var(--color-text-secondary);
  text-align: left;
  cursor: pointer;
  white-space: nowrap;
  user-select: none;
}
.ft-th:hover { color: var(--color-accent); }
.ft-table td {
  padding: 2px 4px;
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text);
  max-width: 80px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ft-table-info {
  text-align: center;
  color: var(--color-text-muted);
  font-size: 9px;
  margin-top: 2px;
}

/* 分组 */
.ft-select {
  width: 100%;
  padding: 4px 6px;
  border: 1px solid var(--color-input-border);
  border-radius: 4px;
  font-size: 11px;
  background: var(--color-input-bg);
  color: var(--color-input-text);
  margin-bottom: 6px;
  outline: none;
}
.ft-group-list {
  max-height: 160px;
  overflow: auto;
}
.ft-group-item {
  display: flex;
  justify-content: space-between;
  padding: 3px 6px;
  border-bottom: 1px solid var(--color-border);
  font-size: 10px;
}
.ft-group-key { color: var(--color-text); }
.ft-group-count { color: var(--color-accent); font-weight: 600; }

/* 统计 */
.ft-stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
}
.ft-stat-item {
  display: flex;
  flex-direction: column;
  padding: 4px 6px;
  background: var(--color-zoom-hover);
  border-radius: 4px;
}
.ft-stat-label { font-size: 9px; color: var(--color-text-muted); }
.ft-stat-val { font-size: 13px; font-weight: 600; color: var(--color-accent); }

/* 类型统计 */
.ft-type-item {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
}
.ft-type-name {
  width: 50px;
  font-size: 9px;
  color: var(--color-text-secondary);
  text-align: right;
  flex-shrink: 0;
}
.ft-type-bar-wrap {
  flex: 1;
  height: 10px;
  background: var(--color-border);
  border-radius: 3px;
  overflow: hidden;
}
.ft-type-bar {
  height: 100%;
  background: var(--color-accent);
  border-radius: 3px;
  transition: width 0.4s ease;
}
.ft-type-count {
  width: 20px;
  font-size: 10px;
  font-weight: 600;
  color: var(--color-text);
  flex-shrink: 0;
}
</style>