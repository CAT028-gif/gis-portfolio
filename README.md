# Vue 3 + Leaflet 地图应用

基于 Vite + Vue 3 Composition API 构建的 Leaflet 交互地图。

## 技术栈

| 技术 | 版本 |
|------|------|
| Vue | 3.5 |
| Vite | 6 |
| Leaflet | 1.9.4 |
| pnpm | 包管理器 |

## 快速开始

```bash
pnpm install
pnpm dev
```

浏览器打开 `http://localhost:5173/`

## 功能

- 多城市快速定位（北京 / 上海 / 成都）
- 多瓦片源切换（标准 / 暗色 / 地形 / 简约）
- 浏览器地理定位（locateMe）
- 地图比例尺
- 标记与圆形覆盖物
- 点击坐标反馈
- 加载状态与错误提示

## 组件 API — LeafletMap

### Props

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `center` | `[lat, lng]` | `[39.9042, 116.4074]` | 地图中心点 |
| `zoom` | `Number` | `13` | 缩放级别 |
| `minZoom` / `maxZoom` | `Number` | `3` / `18` | 缩放范围 |
| `showScale` | `Boolean` | `false` | 显示比例尺 |
| `tileSource` | `String` | `'osm'` | 瓦片源：osm / dark / topo / gray |

### 暴露方法

| 方法 | 说明 |
|------|------|
| `setCenter(lat, lng, zoom?)` | 平移地图 |
| `addMarker(lat, lng, opts?)` | 添加标记 |
| `addCircle(lat, lng, radius, opts?)` | 添加圆 |
| `fitBounds(bounds, opts?)` | 自适应边界 |
| `setTileSource(name)` | 切换瓦片源 |
| `locateMe()` | 浏览器地理定位 |
| `getMap()` | 获取 Leaflet 实例 |

### 事件

| 事件 | 参数 | 说明 |
|------|------|------|
| `@ready` | `map` | 地图初始化完成 |
| `@click` | `{ latlng }` | 点击地图 |
| `@error` | `Error` | 初始化异常 |

### 使用示例

```vue
<LeafletMap
  ref="mapRef"
  :center="[39.9, 116.4]"
  :zoom="13"
  :show-scale="true"
  tile-source="dark"
  @ready="onReady"
/>
```

## 目录结构

```
src/
├── components/
│   ├── LeafletMap.vue    # 核心地图组件
│   └── HelloWorld.vue    # Vue 模板组件
├── App.vue               # 主页面
├── main.js               # 入口
└── style.css             # 全局样式
```