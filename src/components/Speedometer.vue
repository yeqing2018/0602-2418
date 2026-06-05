<script setup lang="ts">
import { computed } from 'vue'
import { GAME_CONSTANTS } from '@/data/constants'

const props = defineProps<{
  speed: number
}>()

const speedPercent = computed(() => Math.min(100, (props.speed / GAME_CONSTANTS.MAX_SPEED) * 100))
const speedAngle = computed(() => -120 + (speedPercent.value / 100) * 240)
</script>

<template>
  <div class="glass-panel p-4 relative">
    <div class="relative w-32 h-32">
      <svg viewBox="0 0 100 100" class="w-full h-full">
        <circle
          cx="50"
          cy="50"
          r="40"
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          stroke-width="6"
          stroke-dasharray="251.2"
          stroke-dashoffset="62.8"
          stroke-linecap="round"
          transform="rotate(150 50 50)"
        />
        <circle
          cx="50"
          cy="50"
          r="40"
          fill="none"
          stroke="url(#speedGradient)"
          stroke-width="6"
          :stroke-dasharray="251.2"
          :stroke-dashoffset="251.2 - (speedPercent / 100) * 188.4"
          stroke-linecap="round"
          transform="rotate(150 50 50)"
          class="transition-all duration-100"
        />
        <defs>
          <linearGradient id="speedGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#00ff88" />
            <stop offset="50%" stop-color="#ffcc00" />
            <stop offset="100%" stop-color="#ff3366" />
          </linearGradient>
        </defs>
        <line
          x1="50"
          y1="50"
          x2="50"
          y2="18"
          stroke="#ff6b35"
          stroke-width="3"
          stroke-linecap="round"
          :transform="`rotate(${speedAngle} 50 50)`"
          class="transition-transform duration-100"
        />
        <circle cx="50" cy="50" r="6" fill="#ff6b35" />
        <circle cx="50" cy="50" r="3" fill="#0a0e27" />
      </svg>
      <div class="absolute inset-0 flex flex-col items-center justify-center">
        <span class="hud-text text-3xl font-bold text-white">{{ Math.round(speed) }}</span>
        <span class="text-xs text-gray-400 font-body">km/h</span>
      </div>
    </div>
  </div>
</template>
