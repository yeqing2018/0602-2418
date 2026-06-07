<script setup lang="ts">
import { ref, computed } from 'vue'
import { usePlayerProfile } from '@/composables/usePlayerProfile'
import { MOTORCYCLES } from '@/data/motorcycles'

type DecorationLine = {
  left: string
  top: string
  transform: string
  opacity: number
  animation: string
  animationDelay: string
}

const decorations: DecorationLine[] = Array.from({ length: 20 }, () => ({
  left: `${Math.random() * 100}%`,
  top: `${Math.random() * 100}%`,
  transform: `rotate(${Math.random() * 360}deg)`,
  opacity: Math.random() * 0.5 + 0.2,
  animation: `pulse-neon ${2 + Math.random() * 3}s ease-in-out infinite`,
  animationDelay: `${Math.random() * 2}s`,
}))

const emit = defineEmits<{
  navigate: [screen: 'quick-race' | 'career' | 'garage' | 'tuning' | 'leaderboard']
}>()

const { playerProfile, getExpForLevel } = usePlayerProfile()

const currentBike = computed(() => {
  return MOTORCYCLES.find(m => m.id === playerProfile.value.currentMotorcycle)
})

const expProgress = computed(() => {
  const currentExp = playerProfile.value.experience
  const levelExp = getExpForLevel(playerProfile.value.level)
  const nextLevelExp = getExpForLevel(playerProfile.value.level + 1)
  return ((currentExp - levelExp) / (nextLevelExp - levelExp)) * 100
})

const formatCredits = (credits: number) => {
  return credits.toLocaleString()
}
</script>

<template>
  <div class="absolute inset-0 bg-midnight flex flex-col items-center justify-center overflow-hidden">
    <div class="absolute inset-0 overflow-hidden opacity-30">
      <div
        v-for="(line, idx) in decorations"
        :key="idx"
        class="absolute bg-neon-orange"
        :style="{ width: '2px', height: '100px', ...line }"
      />
    </div>

    <div class="relative z-10 text-center mb-8">
      <h1 class="title-glow text-6xl md:text-7xl font-black text-neon-orange mb-2">
        极速过弯
      </h1>
      <p class="text-xl md:text-2xl text-gray-400 font-body tracking-widest">
        MOTORCYCLE ROAD RACE
      </p>
    </div>

    <div class="relative z-10 w-full max-w-md mb-8">
      <div class="glass-panel p-5">
        <div class="flex items-center gap-4">
          <div
            class="w-16 h-16 rounded-full flex items-center justify-center text-3xl shrink-0"
            :style="{ backgroundColor: currentBike?.color || '#ff6b35' + '40', border: `2px solid ${currentBike?.color || '#ff6b35'}` }"
          >
            🏍️
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between mb-1">
              <span class="text-white font-racing text-lg">{{ playerProfile.name }}</span>
              <span class="text-neon-orange font-racing">Lv.{{ playerProfile.level }}</span>
            </div>
            <div class="w-full h-2 bg-track-gray rounded-full overflow-hidden mb-2">
              <div
                class="h-full bg-gradient-to-r from-neon-orange to-orange-400 transition-all duration-500"
                :style="{ width: `${Math.min(100, Math.max(0, expProgress))}%` }"
              />
            </div>
            <div class="flex items-center justify-between text-sm">
              <span class="text-gray-400 font-body truncate">
                当前座驾: <span class="text-white">{{ currentBike?.name || '未知' }}</span>
              </span>
              <span class="text-neon-green font-racing shrink-0 ml-2">
                💰 {{ formatCredits(playerProfile.credits) }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="relative z-10 w-full max-w-md px-4 flex flex-col gap-4">
      <button
        class="neon-button w-full py-4 text-xl"
        @click="emit('navigate', 'quick-race')"
      >
        🏁 快速比赛
      </button>
      <button
        class="neon-button w-full py-4 text-xl"
        @click="emit('navigate', 'career')"
      >
        🏆 生涯模式
      </button>
      <button
        class="neon-button-secondary w-full py-4 text-xl"
        @click="emit('navigate', 'garage')"
      >
        🔧 车库
      </button>
      <button
        class="neon-button-secondary w-full py-4 text-xl"
        @click="emit('navigate', 'tuning')"
      >
        ⚙️ 调校
      </button>
      <button
        class="neon-button-secondary w-full py-4 text-xl"
        @click="emit('navigate', 'leaderboard')"
      >
        📊 排行榜
      </button>
    </div>

    <div class="relative z-10 mt-8 text-gray-500 text-sm font-body">
      按 <kbd class="px-2 py-1 bg-track-gray rounded text-white font-mono text-xs border border-white/20">ESC</kbd> 暂停游戏
    </div>
  </div>
</template>
