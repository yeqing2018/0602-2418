<script setup lang="ts">
import type { RaceResult } from '@/data/constants'

const props = defineProps<{
  results: RaceResult[]
  formatTime: (seconds: number) => string
}>()

const emit = defineEmits<{
  restart: []
  quit: []
}>()

const playerResult = props.results.find(r => r.isPlayer)
</script>

<template>
  <div class="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 overflow-y-auto py-8">
    <div class="glass-panel p-8 w-full max-w-2xl mx-4 transform animate-[fadeIn_0.5s_ease-out]">
      <div class="text-center mb-8">
        <div v-if="playerResult" class="mb-4">
          <div
            class="text-8xl mb-4"
            :class="{
              'animate-bounce': playerResult.rank === 1,
            }"
          >
            {{ playerResult.rank === 1 ? '🏆' : playerResult.rank === 2 ? '🥈' : playerResult.rank === 3 ? '🥉' : '🏁' }}
          </div>
          <h2
            class="title-glow text-5xl font-black mb-2"
            :class="playerResult.rank === 1 ? 'text-neon-green' : playerResult.rank <= 3 ? 'text-neon-orange' : 'text-white'"
          >
            第 {{ playerResult.rank }} 名
          </h2>
          <p class="text-gray-400 font-body text-lg">
            {{ playerResult.rank === 1 ? '冠军！恭喜你！' : playerResult.rank <= 3 ? '表现不错！' : '继续努力！' }}
          </p>
        </div>

        <div v-if="playerResult" class="grid grid-cols-3 gap-4 mt-6">
          <div class="glass-panel p-4">
            <div class="text-gray-400 text-sm font-body mb-1">总时间</div>
            <div class="hud-text text-2xl font-bold text-white">
              {{ formatTime(playerResult.totalTime) }}
            </div>
          </div>
          <div class="glass-panel p-4">
            <div class="text-gray-400 text-sm font-body mb-1">最佳圈速</div>
            <div class="hud-text text-2xl font-bold text-neon-green">
              {{ formatTime(playerResult.bestLap) }}
            </div>
          </div>
          <div class="glass-panel p-4">
            <div class="text-gray-400 text-sm font-body mb-1">圈数</div>
            <div class="hud-text text-2xl font-bold text-white">
              {{ playerResult.lapTimes.length }}
            </div>
          </div>
        </div>

        <div v-if="playerResult && playerResult.lapTimes.length > 0" class="mt-6 glass-panel p-4">
          <div class="text-gray-400 text-sm font-body mb-3 text-left">各圈成绩</div>
          <div class="grid grid-cols-3 gap-2">
            <div
              v-for="(time, index) in playerResult.lapTimes"
              :key="index"
              class="text-center p-2 rounded"
              :class="time === playerResult.bestLap ? 'bg-neon-green/20' : 'bg-white/5'"
            >
              <div class="text-xs text-gray-400 font-body">第 {{ index + 1 }} 圈</div>
              <div class="text-lg font-mono" :class="time === playerResult.bestLap ? 'text-neon-green' : 'text-white'">
                {{ formatTime(time) }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="glass-panel p-4 mb-6">
        <div class="text-gray-400 text-sm font-body mb-3">最终排名</div>
        <div class="space-y-2 max-h-64 overflow-y-auto">
          <div
            v-for="result in results"
            :key="result.name"
            class="flex items-center gap-4 p-3 rounded-lg transition-colors"
            :class="result.isPlayer ? 'bg-neon-orange/20' : 'hover:bg-white/5'"
          >
            <div
              class="w-10 h-10 rounded-full flex items-center justify-center font-bold font-racing"
              :class="{
                'bg-yellow-500 text-black': result.rank === 1,
                'bg-gray-400 text-black': result.rank === 2,
                'bg-amber-700 text-white': result.rank === 3,
                'bg-white/10 text-white': result.rank > 3,
              }"
            >
              {{ result.rank }}
            </div>
            <div class="flex-1">
              <div class="font-bold text-white font-body">
                {{ result.name }}
                <span v-if="result.isPlayer" class="text-neon-orange text-xs ml-2">(你)</span>
              </div>
              <div class="text-xs text-gray-400 font-body">
                最佳圈速: {{ formatTime(result.bestLap) }}
              </div>
            </div>
            <div class="text-right">
              <div class="hud-text font-bold text-white">
                {{ formatTime(result.totalTime) }}
              </div>
              <div v-if="result.rank > 1 && playerResult" class="text-xs text-gray-400 font-body">
                +{{ formatTime(result.totalTime - results[0].totalTime) }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="flex gap-4">
        <button
          class="neon-button flex-1"
          @click="emit('restart')"
        >
          再来一局
        </button>
        <button
          class="neon-button-secondary flex-1"
          @click="emit('quit')"
        >
          返回主菜单
        </button>
      </div>
    </div>
  </div>
</template>
