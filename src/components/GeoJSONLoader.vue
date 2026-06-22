<script setup>
import { ref } from 'vue'
import { fetchGeoJSON, readGeoJSONFile, geojsonSummary } from '../utils/geo.js'
import demoData from '../data/demo-geojson.js'
import beijingData from '../data/beijing-districts.js'
import pointData from '../data/demo-points.js'

const emit = defineEmits(['loaded'])

const urlInput = ref('')
const loading = ref(false)
const error = ref('')
const summary = ref(null)
const lastData = ref(null)

// -- URL 加载 --
async function loadFromURL() {
  const url = urlInput.value.trim()
  if (!url) {
    error.value = '请输入 URL'
    return
  }
  loading.value = true
  error.value = ''
  summary.value = null

  const result = await fetchGeoJSON(url)
  loading.value = false

  if (!result.ok) {
    error.value = result.error
    return
  }

  lastData.value = result.data
  summary.value = geojsonSummary(result.data)
  emit('loaded', result.data)
}

// -- 文件加载 --
function onFileChange(e) {
  const file = e.target.files?.[0]
  if (!file) return
  error.value = ''
  summary.value = null
  loading.value = true

  readGeoJSONFile(file).then((result) => {
    loading.value = false
    if (!result.ok) {
      error.value = result.error
      return
    }
    lastData.value = result.data
    summary.value = geojsonSummary(result.data)
    emit('loaded', result.data)
  })
}

// -- 演示数据（内嵌，零网络依赖） --
function loadDemo() {
  loading.value = true
  error.value = ''
  summary.value = null

  // 模拟异步加载，展示加载状态
  setTimeout(() => {
    lastData.value = demoData
    summary.value = geojsonSummary(demoData)
    emit('loaded', demoData)
    loading.value = false
  }, 300)
}

/** 加载北京行政区划演示数据 */
function loadBeijing() {
  loading.value = true
  error.value = ''
  summary.value = null
  setTimeout(() => {
    lastData.value = beijingData
    summary.value = geojsonSummary(beijingData)
    emit('loaded', beijingData)
    loading.value = false
  }, 300)
}

/** 加载点要素演示数据 */
function loadPoints() {
  loading.value = true
  error.value = ''
  summary.value = null
  setTimeout(() => {
    lastData.value = pointData
    summary.value = geojsonSummary(pointData)
    emit('loaded', pointData)
    loading.value = false
  }, 300)
}

function clearError() {
  error.value = ''
}

defineExpose({ lastData })
</script>

<template>
  <div class="geojson-loader">
    <!-- 文件上传 -->
    <div class="gj-section">
      <label class="gj-file-btn">
        <input type="file" accept=".json,.geojson" @change="onFileChange" hidden />
        选择文件
      </label>
      <span class="gj-or">或</span>
    </div>

    <!-- URL 输入 -->
    <div class="gj-url-row">
      <input
        v-model="urlInput"
        class="gj-url-input"
        placeholder="输入 GeoJSON URL..."
        @keyup.enter="loadFromURL"
        @input="error = ''"
      />
      <button class="gj-load-btn" :disabled="loading || !urlInput.trim()" @click="loadFromURL">
        {{ loading ? '加载中...' : '加载' }}
      </button>
    </div>

    <!-- 演示按钮 -->
    <div class="gj-demo-row">
      <button class="gj-demo-btn" :disabled="loading" @click="loadDemo">
        世界国家简图
      </button>
      <button class="gj-demo-btn" :disabled="loading" @click="loadBeijing">
        北京行政区划
      </button>
      <button class="gj-demo-btn" :disabled="loading" @click="loadPoints">
        全国城市(点)
      </button>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading" class="gj-status">
      <span class="gj-spinner" />
      加载中...
    </div>

    <!-- 错误 -->
    <div v-if="error" class="gj-error">
      {{ error }}
      <button class="gj-error-close" @click="clearError">×</button>
    </div>

    <!-- 摘要 -->
    <div v-if="summary" class="gj-summary">
      <div class="gj-summary-item">
        <span class="gj-summary-label">类型</span>
        <span class="gj-summary-val">{{ summary.type }}</span>
      </div>
      <div class="gj-summary-item">
        <span class="gj-summary-label">要素</span>
        <span class="gj-summary-val">{{ summary.count }}</span>
      </div>
      <div class="gj-summary-item">
        <span class="gj-summary-label">坐标点</span>
        <span class="gj-summary-val">{{ summary.coordCount }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.geojson-loader {
  font-size: 11px;
}

/* 文件上传 */
.gj-section {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}

.gj-file-btn {
  display: inline-block;
  padding: 4px 8px;
  border: 1px solid var(--color-border-light);
  border-radius: 4px;
  background: var(--color-tile-btn-bg);
  color: var(--color-tile-btn-text);
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s;
}

.gj-file-btn:hover {
  background: var(--color-tile-btn-hover);
  border-color: var(--color-text-muted);
}

.gj-or {
  color: var(--color-text-muted);
  font-size: 10px;
}

/* URL 输入 */
.gj-url-row {
  display: flex;
  gap: 4px;
  margin-bottom: 6px;
}

.gj-url-input {
  flex: 1;
  min-width: 0;
  padding: 4px 6px;
  border: 1px solid var(--color-input-border);
  border-radius: 4px;
  font-size: 11px;
  background: var(--color-input-bg);
  color: var(--color-input-text);
  outline: none;
  transition: border-color 0.2s;
}

.gj-url-input:focus {
  border-color: var(--color-accent);
}

.gj-load-btn {
  padding: 4px 8px;
  border: none;
  border-radius: 4px;
  background: var(--color-accent-bg);
  color: var(--color-accent);
  font-size: 11px;
  cursor: pointer;
  white-space: nowrap;
  transition: opacity 0.2s;
}

.gj-load-btn:hover:not(:disabled) {
  opacity: 0.85;
}

.gj-load-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* 演示按钮 */
.gj-demo-row {
  display: flex;
  gap: 4px;
  margin-bottom: 6px;
}
.gj-demo-btn {
  flex: 1;
  padding: 4px 0;
  border: 1px dashed var(--color-border-light);
  border-radius: 4px;
  background: transparent;
  color: var(--color-text-muted);
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s;
}

.gj-demo-btn:hover:not(:disabled) {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.gj-demo-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* 加载状态 */
.gj-status {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
  color: var(--color-text-muted);
  font-size: 11px;
}

.gj-spinner {
  display: inline-block;
  width: 12px;
  height: 12px;
  border: 2px solid var(--color-border);
  border-top-color: var(--color-accent);
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 错误 */
.gj-error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 6px;
  padding: 4px 6px;
  background: rgba(231, 76, 60, 0.1);
  border: 1px solid rgba(231, 76, 60, 0.3);
  border-radius: 4px;
  color: #e74c3c;
  font-size: 10px;
}

.gj-error-close {
  width: 16px;
  height: 16px;
  border: none;
  border-radius: 50%;
  background: rgba(231, 76, 60, 0.15);
  color: inherit;
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

/* 摘要 */
.gj-summary {
  margin-top: 6px;
  display: flex;
  gap: 4px;
}

.gj-summary-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 3px 4px;
  background: var(--color-zoom-hover);
  border-radius: 4px;
}

.gj-summary-label {
  font-size: 9px;
  color: var(--color-text-muted);
}

.gj-summary-val {
  font-size: 12px;
  font-weight: 600;
  color: var(--color-accent);
}
</style>