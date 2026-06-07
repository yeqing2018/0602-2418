<script setup lang="ts">
import { TRACKS } from '@/data/tracks'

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
  start: [trackId: string]
  back: []
}>()

const getDifficultyStars = (difficulty: number) => {
  return '★'.repeat(difficulty) + '☆'.repeat(5 - difficulty)
}

const getTrackIcon = (theme: string) => {
  switch (theme) {
    case 'city-night': return '🌃'
    case 'mountain': return '🏔️'
    case 'highway': return '🛣️'
    case 'street': return '🏙️'
    case 'motogp': return '🏁'
    default: return '🏍️'
  }
}
</script>

<template>
  <div class="absolute inset-0 bg-midnight flex flex-col items-center justify-center overflow-hidden">
    <div class="absolute inset-0 overflow-hidden opacity-30">
      <div
        v-for="(line, idx) in decorations"
        :key="idx"
        class="absolute bg-neon-orange"
        :style="{
          width: '2px',
          height: '100px',
          left: line.left,
          top: line.top,
          transform: line.transform,
          opacity: line.opacity,
          animation: line.animation,
          animationDelay: line.animationDelay,
        }"
      />
    </div>

    <div class="relative z-10 text-center mb-12">
      <h1 class="title-glow text-7xl font-black text-neon-orange mb-4">
        极速过弯
      </h1>
      <p class="text-2xl text-gray-400 font-body tracking-widest">
        MOTORCYCLE ROAD RACE
      </p>
    </div>

    <div class="relative z-10 w-full max-w-3xl px-8">
      <h2 class="text-xl text-white font-racing mb-6 text-center">选择赛道</h2>
      <div class="grid grid-cols-2 gap-6 mb-8">
        <div
          v-for="track in TRACKS"
          :key="track.id"
          class="glass-panel p-6 cursor-pointer transform transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(255,107,53,0.3)] group"
          @click="emit('start', track.id)"
        >
          <div
            class="h-32 rounded-lg mb-4 relative overflow-hidden"
            :style="{
              background: `linear-gradient(135deg, ${track.background.skyColor}, ${track.background.groundColor})`,
            }"
          >
            <div class="absolute inset-0 flex items-center justify-center">
              <div class="text-6xl">
                {{ getTrackIcon(track.theme) }}
              </div>
            </div>
            <div
              class="absolute bottom-0 left-0 right-0 h-1"
              :style="{ backgroundColor: track.background.accentColor }"
            />
          </div>
          <h3 class="text-xl font-bold text-white font-racing mb-2 group-hover:text-neon-orange transition-colors">
            {{ track.name }}
          </h3>
          <div class="flex items-center justify-between text-sm">
            <span class="text-gray-400 font-body">难度:</span>
            <span class="text-neon-orange">{{ getDifficultyStars(track.difficulty) }}</span>
          </div>
          <div class="flex items-center justify-between text-sm mt-1">
            <span class="text-gray-400 font-body">圈数:</span>
            <span class="text-white font-body">{{ track.laps }} 圈</span>
          </div>
        </div>
      </div>

      <div class="glass-panel p-6">
        <h3 class="text-lg font-bold text-white font-racing mb-4 text-center">操作说明</h3>
        <div class="grid grid-cols-2 gap-4">
          <div class="flex items-center gap-3">
            <div class="flex gap-1">
              <kbd class="px-3 py-2 bg-track-gray rounded text-white font-mono text-sm border border-white/20">↑</kbd>
              <span class="text-gray-500 font-body">或</span>
              <kbd class="px-3 py-2 bg-track-gray rounded text-white font-mono text-sm border border-white/20">W</kbd>
            </div>
            <span class="text-gray-300 font-body">加速</span>
          </div>
          <div class="flex items-center gap-3">
            <div class="flex gap-1">
              <kbd class="px-3 py-2 bg-track-gray rounded text-white font-mono text-sm border border-white/20">↓</kbd>
              <span class="text-gray-500 font-body">或</span>
              <kbd class="px-3 py-2 bg-track-gray rounded text-white font-mono text-sm border border-white/20">S</kbd>
            </div>
            <span class="text-gray-300 font-body">刹车</span>
          </div>
          <div class="flex items-center gap-3">
            <div class="flex gap-1">
              <kbd class="px-3 py-2 bg-track-gray rounded text-white font-mono text-sm border border-white/20">←</kbd>
              <span class="text-gray-500 font-body">或</span>
              <kbd class="px-3 py-2 bg-track-gray rounded text-white font-mono text-sm border border-white/20">A</kbd>
            </div>
            <span class="text-gray-300 font-body">向左压弯</span>
          </div>
          <div class="flex items-center gap-3">
            <div class="flex gap-1">
              <kbd class="px-3 py-2 bg-track-gray rounded text-white font-mono text-sm border border-white/20">→</kbd>
              <span class="text-gray-500 font-body">或</span>
              <kbd class="px-3 py-2 bg-track-gray rounded text-white font-mono text-sm border border-white/20">D</kbd>
            </div>
            <span class="text-gray-300 font-body">向右压弯</span>
          </div>
        </div>
        <div class="mt-4 pt-4 border-t border-white/10 text-center">
          <span class="text-neon-green font-body text-sm">
            💡 提示: 过弯时控制压弯角度，接近最佳角度可以保持更高速度！
          </span>
        </div>
      </div>
    </div>

    <div class="relative z-10 mt-8 flex gap-4 items-center">
      <button
        class="glass-panel px-6 py-2 hover:bg-white/10 transition-colors"
        @click="emit('back')"
      >
        <span class="text-white font-body">← 返回主菜单</span>
      </button>
      <span class="text-gray-500 text-sm font-body">
        按 <kbd class="px-2 py-1 bg-track-gray rounded text-white font-mono text-xs border border-white/20">ESC</kbd> 暂停游戏
      </span>
    </div>
  </div>
</template>
