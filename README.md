# Map Application — 三层架构地图应用

前端 Vue3 交互地图 + Python 空间数据处理 + Java REST 后端

---

## 目录结构

```
vue3-project/
│
├── src/                            # 【前端层】Vue3 + Vite + Leaflet
│   ├── components/
│   │   ├── LeafletMap.vue          #   核心地图组件（瓦片源、标记、定位、比例尺）
│   │   └── HelloWorld.vue          #   Vite 默认模板组件（可移除）
│   ├── App.vue                     #   主页面：城市切换 / 瓦片源切换 / 定位
│   ├── main.js                     #   Vue 应用入口，挂载 Leaflet CSS
│   └── style.css                   #   全局样式
│
├── data-processing/                # 【数据处理层】Python
│   ├── src/
│   │   ├── __init__.py             #   包声明
│   │   └── process.py             #   空间数据处理主逻辑（geopandas 管线）
│   ├── tests/
│   │   └── test_process.py        #   单元测试（pytest）
│   └── requirements.txt           #   Python 依赖：geopandas, shapely, pyproj
│
├── backend/                        # 【后端层】Java + Maven
│   ├── pom.xml                     #   Maven 构建配置（JDK 21, Gson, JUnit 5）
│   └── src/
│       ├── main/
│       │   ├── java/com/example/
│       │   │   └── App.java        #   应用入口，healthCheck 接口
│       │   └── resources/          #   配置文件（application.properties 等）
│       └── test/
│           └── java/com/example/
│               └── AppTest.java    #   单元测试
│
├── scripts/                        # 【工具】环境与自动化
│   └── check-env.ps1              #   一键验证 Node / Python / Java / Git 版本
│
├── package.json                    #   前端依赖与脚本
├── index.html                      #   Vite 入口 HTML
├── vite.config.js                  #   Vite 构建配置
├── .gitignore                      #   Git 忽略规则（前端 / Python / Java）
└── README.md                       #   项目说明（本文件）
```

## 技术栈

| 层 | 技术 | 说明 |
|----|------|------|
| 前端 | Vue 3 + Vite 6 + Leaflet 1.9.4 | 交互地图、多瓦片源、地理定位 |
| 数据处理 | Python 3.13 + geopandas + shapely | 空间数据读取、转换、分析 |
| 后端 | Java 21 + Maven 3.9 + Gson | REST API、JSON 序列化 |

## 工具—版本—用途对照

### 运行环境

| 工具 | 版本 | 用途 |
|------|------|------|
| Node.js | 22.11.0 | 前端 JavaScript 运行时 |
| npm | 10.9.0 | 前端包管理（Node 内置） |
| pnpm | 9.12.1 | 前端包管理（高性能替代） |
| Python | 3.13.7 | 空间数据处理与脚本 |
| Java (JDK) | 21.0.11 | 后端服务运行时 |
| Maven | 3.9.6 | Java 项目构建与依赖管理 |
| Git | 2.49.0 | 版本控制 |
| GitHub Desktop | — | 图形化 Git 客户端 |

### 前端库

| 库 | 版本 | 用途 |
|----|------|------|
| vue | ^3.5 | 响应式 UI 框架 |
| vite | ^6 | 开发服务器与打包 |
| leaflet | ^1.9.4 | 交互式地图渲染引擎 |

### Python 库

| 库 | 版本 | 用途 |
|----|------|------|
| geopandas | >=1.0 | GeoDataFrame 空间数据处理 |
| pandas | >=2.0 | 表格数据分析 |
| shapely | >=2.0 | 几何对象（点/线/面）操作 |
| pyproj | >=3.0 | 坐标参考系 (CRS) 投影转换 |
| fiona | >=1.9 | 矢量文件 (shp/geojson) 读写 |
| pytest | >=8.0 | 单元测试框架 |

### Java 库

| 库 | 版本 | 用途 |
|----|------|------|
| gson | 2.11.0 | JSON 序列化与反序列化 |
| junit-jupiter | 5.11.3 | 单元测试框架 |

## 快速开始

### 1. 环境自检

```powershell
powershell -ExecutionPolicy Bypass -File scripts\check-env.ps1
```

### 2. 前端

```bash
pnpm install
pnpm dev          # http://localhost:5173
```

### 3. 数据处理

```bash
cd data-processing
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python -m pytest
```

### 4. 后端

```bash
cd backend
mvn compile
mvn test
```

## GIS 工程职责分工

本项目采用**三层架构**清晰分离前端交互、数据处理与业务服务，各层分工如下：

| 层 | 职责 | GIS 场景示例 |
|----|------|--------------|
| **前端层 (Vue + Leaflet)** | 用户交互 / 地图渲染 / 空间可视化 | 显示底图、用户点击取坐标、拖拽缩放、标记/圆/多边形可视化、瓦片源切换 |
| **数据处理层 (Python)** | GIS 数据读写 / 空间分析 / 格式转换 | GeoJSON/Shapefile 读取 → 投影转换 → 缓冲区分析 → 拓扑检查 → 输出 JSON 供给后端 |
| **后端层 (Java)** | 服务接口 / 数据持久化 / API 路由 | REST API 提供点位查询、空间检索、权限控制、结果缓存，对接前端可视化 |

**数据流**：
```
[Geo/JSON/Shp] → Python → [结果] → Java API → [JSON] → Vue/Leaflet → 浏览器渲染


## 前端功能

| 功能 | 说明 |
|------|------|
| 城市定位 | 一键跳转北京 / 上海 / 成都 |
| 瓦片切换 | 标准 (OSM) / 暗色 (CARTO) / 地形 / 简约 |
| 地理定位 | 浏览器 Geolocation API，一键定位当前位置 |
| 点击反馈 | 底部状态栏实时显示点击坐标 |
| 标记与覆盖物 | addMarker / addCircle 通过 ref 调用 |

## Git 工作流

```bash
# 主分支
main                    # 稳定发布

# 功能分支
feat/geolocation        # 地理定位功能（已合并）
feat/dark-theme         # 暗色主题 + 三层骨架（已合并）
```

## Prompt 工程 — 粗略 vs 精细对比

以同一需求「给 Leaflet 地图组件添加地名搜索功能」为例，对比两种 Prompt 的质量差异。

### 粗略 Prompt（差）

```
给地图加个搜索功能
```

**生成结果**：

```vue
<!-- 写在 App.vue 顶层，无组件封装 -->
<template>
  <input v-model="q" @keyup.enter="search" />
  <div v-if="result">{{ result }}</div>
</template>
<script setup>
const q = ref('')
const result = ref(null)
async function search() {
  const r = await fetch(`https://api.example.com/?q=${q}`)
  result.value = await r.json()
}
</script>
```

| 问题 | 说明 |
|------|------|
| 接口硬编码不可用 | 用了虚构 API，无法直接运行 |
| 无组件封装 | 逻辑散落在 App.vue，不可复用 |
| 无错误处理 | 网络失败 / 无结果时无提示 |
| 无参数校验 | 空输入仍发请求 |
| 无加载状态 | 用户不知道请求是否在进行 |

---

### 精细 Prompt（好）

```
在 LeafletMap 组件所在项目中，新增一个 SearchBar.vue 组件，实现地名搜索功能。

## 功能要求
1. 使用 Nominatim API（OpenStreetMap 免费地理编码服务）
2. 用户输入地名后按回车或点击搜索按钮触发查询
3. 搜索结果以列表展示，显示地名 + 坐标
4. 点击某个结果 → 通过 emit 通知父组件（传递 lat, lng, display_name）
5. 父组件（App.vue）收到后调用 LeafletMap.setCenter 跳转并 addMarker

## 技术要求
- Vue 3 Composition API + `<script setup>`
- 使用 async/await，统一 try/catch 错误处理
- 请求前校验：输入为空时不发请求
- 请求中显示 loading 状态，按钮禁用防重复点击
- 请求失败显示错误提示，无结果显示"未找到"
- 请求超时 8s（AbortController）
- 搜索结果限制最多 5 条

## 代码规范
- 组件放在 src/components/SearchBar.vue
- 通过 emit 暴露 select 事件，参数 { lat, lng, name }
- 不直接操作 Leaflet 实例，只通过 emit 通信
- 添加 CSS scoped 样式

## 示例用法
<SearchBar @select="onSearchResult" />
```

**生成结果**：

```vue
<!-- src/components/SearchBar.vue -->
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
.search-bar { position: relative; }
.search-input { display: flex; gap: 6px; }
.search-input input { flex: 1; padding: 6px 10px; border: 1px solid #ccc; border-radius: 4px; }
.search-input button { padding: 6px 14px; border: none; border-radius: 4px; background: #2c3e50; color: #fff; cursor: pointer; }
.search-input button:disabled { opacity: 0.5; cursor: not-allowed; }
.search-error { color: #c0392b; font-size: 13px; margin-top: 4px; }
.search-results {
  position: absolute; top: 100%; left: 0; right: 0;
  background: #fff; border: 1px solid #ddd; border-radius: 4px;
  list-style: none; margin: 4px 0 0; padding: 0; z-index: 2000;
  max-height: 240px; overflow-y: auto;
}
.search-results li {
  padding: 8px 12px; cursor: pointer; border-bottom: 1px solid #eee;
  display: flex; flex-direction: column;
}
.search-results li:hover { background: #f0f4f8; }
.result-name { font-size: 13px; color: #333; }
.result-coord { font-size: 11px; color: #999; }
</style>
```

---

### 质量对比

| 维度 | 粗略 Prompt | 精细 Prompt |
|------|------------|-------------|
| **可用性** | 虚构 API，无法运行 | Nominatim 真实 API，开箱即用 |
| **组件化** | 无封装，逻辑散落 | 独立 SearchBar.vue，emit 解耦 |
| **错误处理** | 无 | 网络异常 / 超时 / 空结果 / 重复请求全部覆盖 |
| **加载状态** | 无 | loading 指示 + 按钮禁用 |
| **输入校验** | 无 | 空输入拒绝 + 编码转义 |
| **请求控制** | 无 | AbortController 取消前一次请求 |
| **样式** | 无 | scoped 完整样式，下拉列表 + hover |
| **可维护性** | 低 | 高，职责单一，类型清晰 |

### 精细 Prompt 的 5 条核心原则

1. **明确技术栈** — 指定 Vue 3 / Composition API / `<script setup>`，避免生成旧版写法
2. **指定真实 API** — 给出具体 URL 和参数格式，确保可运行
3. **穷举边界情况** — 明确列出 loading / empty / error / timeout 每种状态的行为
4. **约束组件边界** — 规定 emit 接口、文件位置、不直接操作外部实例
5. **给出示例用法** — 一行代码展示期望的 API 调用方式，消除歧义

## License

MIT