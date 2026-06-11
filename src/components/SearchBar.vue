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
  const timeoutId = setTimeout(() => controller.abort(), 10000)

  try {
    const url = import.meta.env.DEV
      ? `/api/nominatim/search?format=jsonv2&q=${encodeURIComponent(q)}&limit=5`
      : `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}&limit=5`

    const res = await fetch(url,
      {
        signal: controller.signal,
        headers: {
          'Accept': 'application/json',
          'Accept-Language': 'zh-CN,zh;q=0.9',
        },
      }
    )

    if (!res.ok) {
      if (res.status === 429) {
        error.value = '请求过于频繁，请稍后再试'
      } else {
        error.value = `服务异常 (HTTP ${res.status})`
      }
      return
    }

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
      const msg = e.message || ''
      if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
        error.value = '网络连接失败，Nominatim 服务不可达'
      } else {
        error.value = `搜索失败: ${msg}`
      }
    }
  } finally {
    clearTimeout(timeoutId)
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
  width: 100%;
}

.search-input {
  display: flex;
  gap: 4px;
}

.search-input input {
  flex: 1;
  min-width: 0;
  padding: 5px 8px;
  border: 1px solid var(--color-input-border, #ced4da);
  border-radius: 4px;
  font-size: 12px;
  background: var(--color-input-bg, #fff);
  color: var(--color-input-text, #212529);
  outline: none;
  transition: border-color 0.2s ease;
}

.search-input input:focus {
  border-color: var(--color-accent, #e94560);
}

.search-input button {
  padding: 5px 10px;
  border: none;
  border-radius: 4px;
  background: var(--color-accent-bg, #0f3460);
  color: var(--color-accent, #e94560);
  cursor: pointer;
  white-space: nowrap;
  font-size: 12px;
  transition: opacity 0.2s ease;
}

.search-input button:hover:not(:disabled) {
  opacity: 0.85;
}

.search-input button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.search-error {
  color: #e74c3c;
  font-size: 11px;
  margin-top: 4px;
}

.search-results {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: var(--color-surface, #fff);
  border: 1px solid var(--color-border, #ddd);
  border-radius: 4px;
  list-style: none;
  margin: 4px 0 0;
  padding: 0;
  z-index: 2000;
  max-height: 220px;
  overflow-y: auto;
  box-shadow: var(--shadow-md, 0 2px 12px rgba(0,0,0,0.12));
}

.search-results li {
  padding: 7px 10px;
  cursor: pointer;
  border-bottom: 1px solid var(--color-border, #eee);
  display: flex;
  flex-direction: column;
  transition: background 0.15s ease;
}

.search-results li:last-child {
  border-bottom: none;
}

.search-results li:hover {
  background: var(--color-zoom-hover, rgba(15, 52, 96, 0.06));
}

.result-name {
  font-size: 12px;
  color: var(--color-text, #333);
}

.result-coord {
  font-size: 10px;
  color: var(--color-text-muted, #999);
}
</style>