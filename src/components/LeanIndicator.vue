<script setup lang="ts">
import { computed } from 'vue'
import { GAME_CONSTANTS } from '@/data/constants'

const props = defineProps<{
  currentLean: number
  optimalLean: number
}>()

const leanPercent = computed(() => (props.currentLean / GAME_CONSTANTS.MAX_LEAN_ANGLE) * 100)
const optimalPercent = computed(() => (props.optimalLean / GAME_CONSTANTS.MAX_LEAN_ANGLE) * 100)

const leanColor = computed(() => {
  const diff = Math.abs(props.currentLean - props.optimalLean)
  if (diff < 10) return '#00ff88'
  if (diff < 20) return '#ffcc00'
  return '#ff3366'
})
</script>

<template>
  <div class="glass-panel p-4">
    <div class="text-xs text-gray-400 font-body mb-2">压弯角度</div>
    <div class="relative h-16">
      <svg viewBox="-100 -30 200 60" class="w-full h-full">
        <path
          d="M -90 0 A 90 90 0 0 1 90 0"
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          stroke-width="8"
          stroke-linecap="round"
        />
        <path
          :d="`M ${-90 + Math.abs(optimalPercent) * 0.9} 0 A 90 90 0 0 1 ${90 - Math.abs(optimalPercent) * 0.9} 0`"
          fill="none"
          stroke="rgba(0,255,136,0.3)"
          stroke-width="8"
          stroke-linecap="round"
        />
        <circle
          :cx="leanPercent * 0.9"
          cy="0"
          r="10"
          :fill="leanColor"
          :stroke="leanColor"
          stroke-width="3"
          class="transition-all duration-75"
        />
        <circle
          :cx="optimalPercent * 0.9"
          cy="0"
          r="6"
          fill="none"
          stroke="#00ff88"
          stroke-width="2"
          stroke-dasharray="4 2"
        />
        <text x="-90" y="20" text-anchor="middle" fill="#888" font-size="10" class="font-body">左</text>
        <text x="0" y="20" text-anchor="middle" fill="#888" font-size="10" class="font-body">0</text>
        <text x="90" y="20" text-anchor="middle" fill="#888" font-size="10" class="font-body">右</text>
      </svg>
      <div class="absolute bottom-0 left-1/2 -translate-x-1/2 flex items-center gap-2">
        <span
          class="hud-text font-bold text-lg"
          :style="{ color: leanColor }"
        >
          {{ currentLean.toFixed(1) }}°
        </span>
        <span class="text-xs text-neon-green font-body">
          最佳: {{ optimalLean.toFixed(1) }}°
        </span>
      </div>
    </div>
  </div>
</template>
