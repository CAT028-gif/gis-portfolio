<template>
  <div class="ss-root">
    <h2 class="ss-title">样式预设</h2>
    <div class="ss-cards">
      <button
        v-for="(preset, key) in presets"
        :key="key"
        :class="['ss-card', { active: active === key }]"
        :style="{ '--preview': preset.preview }"
        @click="$emit('select', key)"
      >
        <span class="ss-card-preview"></span>
        <span class="ss-card-label">{{ preset.label }}</span>
        <span class="ss-card-desc">{{ preset.desc }}</span>
      </button>
    </div>
    <div class="ss-info">当前: {{ presets[active]?.label || active }}</div>
  </div>
</template>

<script setup>
defineProps({
  presets: { type: Object, required: true },
  active: { type: String, default: 'default' },
})
defineEmits(['select'])
</script>

<style scoped>
.ss-root { margin-bottom: 12px; }
.ss-title { font-size: 13px; font-weight: 600; color: #555; margin: 0 0 8px; }
.ss-cards { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.ss-card {
  display: flex; flex-direction: column; align-items: center; gap: 3px;
  padding: 8px 4px; border: 1.5px solid #e0e0e0; border-radius: 8px;
  background: #fff; cursor: pointer; transition: all 0.2s;
  font-family: inherit; outline: none;
}
.ss-card:hover { border-color: #4264fb; transform: translateY(-1px); box-shadow: 0 2px 8px rgba(66,100,251,0.12); }
.ss-card.active { border-color: #4264fb; box-shadow: 0 0 0 2px rgba(66,100,251,0.25); }
.ss-card-preview {
  width: 100%; height: 28px; border-radius: 4px;
  background: var(--preview);
}
.ss-card-label { font-size: 13px; font-weight: 600; color: #333; }
.ss-card-desc { font-size: 10px; color: #999; text-align: center; line-height: 1.3; }
.ss-info { font-size: 11px; color: #27ae60; margin-top: 6px; padding: 3px 6px; background: rgba(39,174,96,0.08); border-radius: 3px; }
</style>