<script setup lang="ts">
import { ref, computed } from 'vue'
import { usePlayerProfile } from '@/composables/usePlayerProfile'
import { TRACKS } from '@/data/tracks'
import { MOTORCYCLES } from '@/data/motorcycles'
import type { GhostLap } from '@/data/constants'

type DecorationLine = {
  left: string
  top: string
  transform: string
  opacity: number
  animation: string
  animationDelay: string
}

const decorations: DecorationLine[] = Array.from({ length: 15 }, () => ({
  left: `${Math.random() * 100}%`,
  top: `${Math.random() * 100}%`,
  transform: `rotate(${Math.random() * 360}deg)`,
  opacity: Math.random() * 0.5 + 0.2,
  animation: `pulse-neon ${2 + Math.random() * 3}s ease-in-out infinite`,
  animationDelay: `${Math.random() * 2}s`,
}))

const emit = defineEmits<{
  navigate: [screen: 'menu']
  raceGhost: [trackId: string, ghostId: string]
}>()

const { playerProfile, getGhostLapsForTrack, getBestTime } = usePlayerProfile()

const selectedTrackId = ref<string>(TRACKS[0]?.id || '')

const selectedTrack = computed(() => {
  return TRACKS.find(t => t.id === selectedTrackId.value)
})

const ghostLaps = computed(() => {
  return getGhostLapsForTrack(selectedTrackId.value)
})

const playerBest = computed(() => {
  return getBestTime(selectedTrackId.value)
})

const formatTime = (seconds: number): string => {
  if (!seconds || isNaN(seconds) || !isFinite(seconds)) return '--:--.---'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  const ms = Math.floor((seconds % 1) * 1000)
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`
}

const getMotorcycleName = (motorcycleId: string): string => {
  const bike = MOTORCYCLES.find(m => m.id === motorcycleId)
  return bike?.name || '未知车型'
}

const getMotorcycleColor = (motorcycleId: string): string => {
  const bike = MOTORCYCLES.find(m => m.id === motorcycleId)
  return bike?.color || '#ff6b35'
}

const getRankClass = (rank: number): string => {
  if (rank === 1) return 'text-yellow-400'
  if (rank === 2) return 'text-gray-300'
  if (rank === 3) return 'text-orange-400'
  return 'text-gray-500'
}

const getRankBg = (rank: number): string => {
  if (rank === 1) return 'bg-yellow-400/10 border-yellow-400/30'
  if (rank === 2) return 'bg-gray-400/10 border-gray-400/30'
  if (rank === 3) return 'bg-orange-400/10 border-orange-400/30'
  return 'bg-track-gray/50 border-white/10'
}

const getRankIcon = (rank: number): string => {
  if (rank === 1) return '🥇'
  if (rank === 2) return '🥈'
  if (rank === 3) return '🥉'
  return `#${rank}`
}

const formatDate = (timestamp: number): string => {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

const handleRaceGhost = (ghost: GhostLap) => {
  emit('raceGhost', ghost.trackId, ghost.id)
}

const getDifficultyStars = (difficulty: number) => {
  return '★'.repeat(difficulty) + '☆'.repeat(5 - difficulty)
}
</script>

<template>
  <div class="absolute inset-0 bg-midnight flex flex-col overflow-hidden">
    <div class="absolute inset-0 overflow-hidden opacity-20 pointer-events-none">
      <div
        v-for="(line, idx) in decorations"
        :key="idx"
        class="absolute bg-neon-orange"
        :style="{
          width: '2px',
          height: '80px',
          left: line.left,
          top: line.top,
          transform: line.transform,
          opacity: line.opacity,
          animation: line.animation,
          animationDelay: line.animationDelay,
        }"
      />
    </div>

    <div class="relative z-10 p-4 md:p-6">
      <div class="glass-panel p-4 flex items-center justify-between flex-wrap gap-4">
        <div class="flex items-center gap-4">
          <button
            class="neon-button-secondary px-4 py-2 text-sm"
            @click="emit('navigate', 'menu')"
          >
            ← 返回主菜单
          </button>
          <h1 class="text-2xl md:text-3xl font-racing text-neon-orange title-glow">
            📊 幽灵车排行榜
          </h1>
        </div>
        <div class="flex items-center gap-3">
          <span class="text-gray-400 font-body">玩家:</span>
          <span class="text-white font-racing">{{ playerProfile.name }}</span>
        </div>
      </div>
    </div>

    <div class="relative z-10 px-4 md:px-6 mb-4">
      <div class="glass-panel p-4">
        <div class="flex flex-col md:flex-row md:items-center gap-4">
          <div class="flex items-center gap-3 shrink-0">
            <span class="text-gray-400 font-body">选择赛道:</span>
          </div>
          <div class="flex-1 flex gap-2 flex-wrap">
            <button
              v-for="track in TRACKS"
              :key="track.id"
              class="px-4 py-2 rounded-lg font-racing text-sm transition-all duration-300"
              :class="selectedTrackId === track.id
                ? 'bg-neon-orange text-white shadow-[0_0_15px_rgba(255,107,53,0.5)]'
                : 'bg-track-gray text-gray-400 hover:text-white hover:bg-track-gray/80'"
              @click="selectedTrackId = track.id"
            >
              {{ track.name }}
            </button>
          </div>
        </div>

        <div v-if="selectedTrack" class="mt-4 pt-4 border-t border-white/10 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <div class="text-gray-500 text-xs font-body">难度</div>
            <div class="text-neon-orange font-racing">{{ getDifficultyStars(selectedTrack.difficulty) }}</div>
          </div>
          <div>
            <div class="text-gray-500 text-xs font-body">圈数</div>
            <div class="text-white font-racing">{{ selectedTrack.laps }} 圈</div>
          </div>
          <div>
            <div class="text-gray-500 text-xs font-body">赛道长度</div>
            <div class="text-white font-racing">{{ selectedTrack.length }} m</div>
          </div>
          <div>
            <div class="text-gray-500 text-xs font-body">我的最佳成绩</div>
            <div class="text-neon-green font-racing">{{ formatTime(playerBest?.totalTime ?? 0) }}</div>
          </div>
        </div>
      </div>
    </div>

    <div class="relative z-10 flex-1 overflow-y-auto px-4 md:px-6 pb-4">
      <div class="max-w-3xl mx-auto">
        <div v-if="ghostLaps.length > 0" class="space-y-3">
          <div
            v-for="(ghost, index) in ghostLaps"
            :key="ghost.id"
            class="glass-panel p-4 transform transition-all duration-300 hover:scale-[1.01] border"
            :class="getRankBg(index + 1)"
          >
            <div class="flex items-center gap-4">
              <div
                class="w-14 h-14 rounded-xl flex items-center justify-center text-2xl shrink-0 font-racing"
                :class="getRankClass(index + 1)"
              >
                {{ getRankIcon(index + 1) }}
              </div>

              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-3 mb-2 flex-wrap">
                  <span class="text-white font-racing text-lg">{{ ghost.playerName }}</span>
                  <span
                    class="px-2 py-0.5 rounded text-xs font-body"
                    :style="{ backgroundColor: getMotorcycleColor(ghost.motorcycleId) + '30', color: getMotorcycleColor(ghost.motorcycleId), border: `1px solid ${getMotorcycleColor(ghost.motorcycleId)}50` }"
                  >
                    🏍️ {{ getMotorcycleName(ghost.motorcycleId) }}
                  </span>
                </div>
                <div class="grid grid-cols-3 gap-4">
                  <div>
                    <div class="text-gray-500 text-xs font-body">总时间</div>
                    <div class="text-white font-racing hud-text">{{ formatTime(ghost.totalTime) }}</div>
                  </div>
                  <div>
                    <div class="text-gray-500 text-xs font-body">最佳圈速</div>
                    <div class="text-neon-green font-racing hud-text">{{ formatTime(ghost.bestLap) }}</div>
                  </div>
                  <div>
                    <div class="text-gray-500 text-xs font-body">记录时间</div>
                    <div class="text-gray-400 font-body text-sm">{{ formatDate(ghost.timestamp) }}</div>
                  </div>
                </div>
              </div>

              <div class="shrink-0">
                <button
                  class="neon-button-secondary px-4 py-2 text-sm"
                  @click="handleRaceGhost(ghost)"
                >
                  👻 对决
                </button>
              </div>
            </div>
          </div>
        </div>

        <div v-else class="glass-panel p-12 text-center">
          <div class="text-6xl mb-4">🏁</div>
          <h3 class="text-xl font-racing text-white mb-2">暂无记录</h3>
          <p class="text-gray-400 font-body mb-6">
            在该赛道完成比赛后，你的最佳成绩将作为幽灵车记录保存到排行榜
          </p>
          <p class="text-gray-500 font-body text-sm">
            幽灵车可以让你与自己或其他玩家的最佳记录进行对决！
          </p>
        </div>

        <div v-if="ghostLaps.length > 0 && ghostLaps.length < 10" class="mt-6 glass-panel p-4 text-center">
          <p class="text-gray-400 font-body">
            显示 Top {{ ghostLaps.length }} / 最多 10 条记录 - 继续比赛解锁更多！
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
