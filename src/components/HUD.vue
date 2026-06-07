<script setup lang="ts">
import { computed } from 'vue'
import type { MotorcycleState } from '@/data/constants'
import Speedometer from './Speedometer.vue'
import LeanIndicator from './LeanIndicator.vue'

const props = defineProps<{
  player: MotorcycleState | null
  totalTime: string
  totalPenalty: string
  currentLap: number
  totalLaps: number
  rank: number
  optimalLean: number
  opponents: MotorcycleState[]
}>()

const emit = defineEmits<{
  pause: []
}>()

const getRankSuffix = (rank: number) => {
  if (rank === 1) return 'st'
  if (rank === 2) return 'nd'
  if (rank === 3) return 'rd'
  return 'th'
}

const rpmPercent = computed(() => {
  if (!props.player) return 0
  return Math.min(100, (props.player.rpm / 12000) * 100)
})

const rpmColor = computed(() => {
  if (!props.player) return '#ffffff'
  if (props.player.rpm > 10000) return '#ff3366'
  if (props.player.rpm > 8000) return '#ffcc00'
  return '#00ff88'
})

const statusText = computed(() => {
  if (!props.player) return ''
  if (props.player.isSpinning) return '⚠ 烧胎！'
  if (props.player.isSliding) return '⚠ 侧滑！'
  if (props.player.wheelieAngle > 5) return '↗ 抬头'
  if (props.player.stoppieAngle > 3) return '↘ 翘尾'
  if (!props.player.isOnTrack) return '⚠ 出赛道'
  return ''
})

const statusColor = computed(() => {
  if (!props.player) return '#ffffff'
  if (props.player.isSpinning || props.player.isSliding) return '#ff3366'
  if (!props.player.isOnTrack) return '#ff9900'
  return '#00ff88'
})
</script>

<template>
  <div class="absolute inset-0 pointer-events-none">
    <div class="absolute top-4 left-4 pointer-events-auto">
      <Speedometer v-if="player" :speed="player.speed" />
      
      <div v-if="player" class="glass-panel mt-2 p-3">
        <div class="text-xs text-gray-400 font-body mb-1">RPM / 档位</div>
        <div class="flex items-center gap-3">
          <div class="flex-1 h-4 bg-track-gray rounded-full overflow-hidden">
            <div
              class="h-full rounded-full transition-all duration-75"
              :style="{
                width: `${rpmPercent}%`,
                backgroundColor: rpmColor,
                boxShadow: `0 0 10px ${rpmColor}`,
              }"
            />
          </div>
          <span class="hud-text text-xl font-bold" :style="{ color: rpmColor }">
            {{ player.gear }}
          </span>
        </div>
        <div class="text-xs text-gray-400 font-body mt-1">
          {{ Math.round(player.rpm) }} RPM
        </div>
      </div>

      <div class="glass-panel mt-2 p-3">
        <div class="flex items-center gap-4">
          <div>
            <div class="text-xs text-gray-400 font-body">圈数</div>
            <div class="hud-text text-2xl font-bold text-white">
              {{ currentLap }}
              <span class="text-sm text-gray-400">/ {{ totalLaps }}</span>
            </div>
          </div>
          <div class="w-px h-10 bg-white/20" />
          <div>
            <div class="text-xs text-gray-400 font-body">排名</div>
            <div class="hud-text text-2xl font-bold" :class="rank === 1 ? 'text-neon-green' : 'text-white'">
              {{ rank }}<span class="text-sm">{{ getRankSuffix(rank) }}</span>
            </div>
          </div>
        </div>
      </div>

      <div v-if="statusText" class="glass-panel mt-2 p-2 text-center">
        <span class="hud-text font-bold" :style="{ color: statusColor }">
          {{ statusText }}
        </span>
      </div>
    </div>

    <div class="absolute top-4 right-4 pointer-events-auto">
      <div class="glass-panel p-4 text-right">
        <div class="text-xs text-gray-400 font-body">总时间</div>
        <div class="hud-text text-3xl font-bold text-white">{{ totalTime }}</div>
        <div v-if="totalPenalty !== '+0.0s'" class="text-warning-red text-sm font-body mt-1">
          {{ totalPenalty }}
        </div>
      </div>

      <div v-if="player" class="glass-panel mt-2 p-3 text-right">
        <div class="grid grid-cols-2 gap-x-4 gap-y-1 text-xs font-body">
          <span class="text-gray-400">前抓地力</span>
          <span :class="player.frontTireGrip > 0.7 ? 'text-neon-green' : 'text-warning-red'">
            {{ Math.round(player.frontTireGrip * 100) }}%
          </span>
          <span class="text-gray-400">后抓地力</span>
          <span :class="player.rearTireGrip > 0.7 ? 'text-neon-green' : 'text-warning-red'">
            {{ Math.round(player.rearTireGrip * 100) }}%
          </span>
        </div>
      </div>

      <button
        class="glass-panel mt-2 px-4 py-2 pointer-events-auto hover:bg-white/10 transition-colors w-full"
        @click="emit('pause')"
      >
        <span class="text-white font-body">⏸ 暂停</span>
      </button>
    </div>

    <div class="absolute bottom-4 left-4 pointer-events-auto">
      <LeanIndicator
        v-if="player"
        :current-lean="player.leanAngle"
        :optimal-lean="optimalLean"
      />
    </div>

    <div class="absolute bottom-4 right-4 pointer-events-auto">
      <div class="glass-panel p-3 min-w-[160px]">
        <div class="text-xs text-gray-400 font-body mb-2">对手</div>
        <div class="space-y-1">
          <div
            v-for="opponent in opponents.slice(0, 4)"
            :key="opponent.id"
            class="flex items-center gap-2"
          >
            <div
              class="w-3 h-3 rounded-full"
              :style="{ backgroundColor: opponent.color }"
            />
            <span class="text-sm text-white font-body flex-1">{{ opponent.name }}</span>
            <span class="text-xs text-gray-400 font-body">
              {{ opponent.lap }}/{{ totalLaps }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
