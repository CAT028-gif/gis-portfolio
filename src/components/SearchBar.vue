<script setup>
import { ref } from 'vue'

const emit = defineEmits(['select'])

const query = ref('')
const results = ref([])
const loading = ref(false)
const error = ref('')
let controller = null

async function search() {
  const q = query.value.trim()
  if (!q) return

  loading.value = true
  error.value = ''
  results.value = []
  controller?.abort()
  controller = new AbortController()

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=5`,
      { signal: controller.signal }
    )
    const data = await res.json()
    if (!data.length) {
      error.value = '未找到匹配结果'
      return
    }
    results.value = data.map((item) => ({
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
      name: item.display_name,
    }))
  } catch (e) {
    if (e.name !== 'AbortError') {
      error.value = `搜索失败: ${e.message}`
    }
  } finally {
    loading.value = false
  }
}

function select(result) {
  emit('select', result)
  results.value = []
  query.value = ''
}
</script>

<template>
  <div class="search-bar">
    <div class="search-input">
      <input
        v-model="query"
        placeholder="搜索地名..."
        @keyup.enter="search"
        @input="error = ''"
      />
      <button :disabled="loading || !query.trim()" @click="search">
        {{ loading ? '搜索中...' : '搜索' }}
      </button>
    </div>
    <div v-if="error" class="search-error">{{ error }}</div>
    <ul v-if="results.length" class="search-results">
      <li v-for="(r, i) in results" :key="i" @click="select(r)">
        <span class="result-name">{{ r.name }}</span>
        <span class="result-coord">{{ r.lat.toFixed(4) }}, {{ r.lng.toFixed(4) }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.search-bar {
  position: relative;
  width: 280px;
}

.search-input {
  display: flex;
  gap: 6px;
}

.search-input input {
  flex: 1;
  padding: 6px 10px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 14px;
}

.search-input button {
  padding: 6px 14px;
  border: none;
  border-radius: 4px;
  background: #2c3e50;
  color: #fff;
  cursor: pointer;
  white-space: nowrap;
}

.search-input button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.search-error {
  color: #c0392b;
  font-size: 13px;
  margin-top: 4px;
}

.search-results {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: #fff;
  border: 1px solid #ddd;
  border-radius: 4px;
  list-style: none;
  margin: 4px 0 0;
  padding: 0;
  z-index: 2000;
  max-height: 240px;
  overflow-y: auto;
}

.search-results li {
  padding: 8px 12px;
  cursor: pointer;
  border-bottom: 1px solid #eee;
  display: flex;
  flex-direction: column;
}

.search-results li:hover {
  background: #f0f4f8;
}

.result-name {
  font-size: 13px;
  color: #333;
}

.result-coord {
  font-size: 11px;
  color: #999;
}
</style>