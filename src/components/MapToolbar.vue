<script setup>
import { computed } from 'vue'

/**
 * MapToolbar — 浮动工具栏组件
 *
 * 左侧竖向排列的工具按钮，与地图光标和测量模式联动。
 *
 * Props:
 *   activeTool  — 当前激活工具 ID（'pan' | 'distance' | 'area' | 'marker'）
 *   measureMode — 测量模式（'none' | 'distance' | 'area'），来自 useMeasure
 *
 * Emits:
 *   @select-tool(id) — 用户点击工具按钮
 */

const props = defineProps({
  activeTool: { type: String, default: 'pan' },
  measureMode: { type: String, default: 'none' },
})

const emit = defineEmits(['select-tool'])

// 工具定义
const toolGroups = [
  {
    id: 'navigate',
    tools: [
      {
        id: 'pan',
        label: '平移',
        icon: 'M13 6v3h3v2h-3v3h-2v-3H8V9h3V6h2zM5 11h2v2H5zm0-7h2v2H5zm12 0h2v2h-2zm0 7h2v2h-2z',
        viewBox: '0 0 24 24',
      },
    ],
  },
  {
    id: 'measure',
    label: '测量',
    tools: [
      {
        id: 'distance',
        label: '测距',
        icon: 'M2 21L9 2l7 6 5-5v8h-8l-3-4-4 13-4 1z',
        viewBox: '0 0 24 24',
      },
      {
        id: 'area',
        label: '测面积',
        icon: 'M3 3h7v7H3V3zm11 0h7v7h-7V3zm0 11h7v7h-7v-7zM3 14h7v7H3v-7z',
        viewBox: '0 0 24 24',
      },
    ],
  },
  {
    id: 'mark',
    tools: [
      {
        id: 'marker',
        label: '标注',
        icon: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 1 0 5z',
        viewBox: '0 0 24 24',
      },
    ],
  },
]

// 每个工具是否激活
function isActive(toolId) {
  if (toolId === 'pan') return props.activeTool === 'pan'
  if (toolId === 'distance') return props.activeTool === 'distance' || (props.activeTool === 'pan' && props.measureMode === 'distance')
  if (toolId === 'area') return props.activeTool === 'area' || (props.activeTool === 'pan' && props.measureMode === 'area')
  if (toolId === 'marker') return props.activeTool === 'marker'
  return false
}

function selectTool(id) {
  emit('select-tool', id)
}
</script>

<template>
  <div class="mt">
    <div v-for="group in toolGroups" :key="group.id" class="mt-group">
      <span v-if="group.label" class="mt-label">{{ group.label }}</span>
      <button
        v-for="tool in group.tools"
        :key="tool.id"
        :class="['mt-btn', { active: isActive(tool.id) }]"
        :title="tool.label"
        @click="selectTool(tool.id)"
      >
        <svg :viewBox="tool.viewBox" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path :d="tool.icon" />
        </svg>
        <span class="mt-btn-label">{{ tool.label }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.mt {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px;
  background: var(--color-surface);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-radius: 10px;
  box-shadow: var(--shadow-md);
  transition: box-shadow 0.3s ease;
}

.mt:hover {
  box-shadow: var(--shadow-lg);
}

.mt-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.mt-label {
  font-size: 9px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: var(--color-text-muted);
  padding: 2px 6px 0;
}

.mt-btn {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 38px;
  height: 38px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--color-text-muted);
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  justify-content: center;
  overflow: hidden;
}

.mt-btn::before {
  content: '';
  position: absolute;
  inset: 2px;
  border-radius: 6px;
  background: var(--color-accent-bg);
  opacity: 0;
  transition: opacity 0.2s ease;
}

.mt-btn:hover {
  color: var(--color-text);
  background: var(--color-divider);
}

.mt-btn:active {
  transform: scale(0.94);
  transition: transform 0.08s ease;
}

.mt-btn.active {
  color: var(--color-accent);
  background: var(--color-accent-bg);
  box-shadow: 0 0 10px rgba(233, 69, 96, 0.3);
}

.mt-btn.active::before {
  opacity: 1;
}

.mt-btn-label {
  display: none;
}

/* 响应式：小屏隐藏文字标签 */
@media (max-width: 576px) {
  .mt {
    padding: 4px;
    border-radius: 8px;
  }

  .mt-btn {
    width: 32px;
    height: 32px;
    border-radius: 6px;
  }

  .mt-btn svg {
    width: 16px;
    height: 16px;
  }
}
</style>