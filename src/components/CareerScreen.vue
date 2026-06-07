<script setup lang="ts">
import { ref, computed } from 'vue'
import { usePlayerProfile } from '@/composables/usePlayerProfile'
import { CAREER_STAGES, TRACKS } from '@/data/tracks'
import { MOTORCYCLES } from '@/data/motorcycles'
import type { CareerStage } from '@/data/constants'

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
  navigate: [screen: 'menu' | 'garage']
  startRace: [trackId: string, stageId?: string]
}>()

const { playerProfile, getUnlockedStages } = usePlayerProfile()

const selectedStage = ref<CareerStage | null>(null)
const selectedTrackId = ref<string>('')

const stagesWithProgress = computed(() => {
  const unlocked = getUnlockedStages()
  return unlocked.map(stage => {
    const wins = playerProfile.value.careerProgress.stageWins[stage.id] || 0
    const isCompleted = wins >= stage.requiredWins
    const isCurrent = playerProfile.value.careerProgress.currentStage === stage.id
    const isLevelLocked = playerProfile.value.level < stage.level
    return {
      ...stage,
      wins,
      isCompleted,
      isCurrent,
      isLevelLocked,
    }
  })
})

const getStageIcon = (index: number) => {
  const icons = ['🌱', '🏃', '🏅', '🌍', '👑', '🏆']
  return icons[index] || '🏁'
}

const getStageTracks = (stage: CareerStage) => {
  return TRACKS.filter(t => stage.tracks.includes(t.id))
}

const formatCredits = (credits: number) => {
  return credits.toLocaleString()
}

const getDifficultyStars = (difficulty: number) => {
  return '★'.repeat(difficulty) + '☆'.repeat(5 - difficulty)
}

const handleSelectStage = (stage: any) => {
  if (stage.unlocked && !stage.isLevelLocked) {
    selectedStage.value = stage
    selectedTrackId.value = ''
  }
}

const handleBackToStages = () => {
  selectedStage.value = null
  selectedTrackId.value = ''
}

const handleStartRace = () => {
  if (selectedStage.value && selectedTrackId.value) {
    emit('startRace', selectedTrackId.value, selectedStage.value.id)
  }
}

const categoryLabel = (category: string) => {
  const map: Record<string, string> = {
    sport: '跑车',
    naked: '街车',
    cruiser: '巡航车',
  }
  return map[category] || category
}

const hasEligibleBike = (stage: CareerStage) => {
  return playerProfile.value.ownedMotorcycles.some(bikeId => {
    const bike = MOTORCYCLES.find(m => m.id === bikeId)
    return bike && stage.motorcycleClass.includes(bike.category)
  })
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
            v-if="selectedStage"
            class="neon-button-secondary px-4 py-2 text-sm"
            @click="handleBackToStages"
          >
            ← 返回阶段选择
          </button>
          <button
            v-else
            class="neon-button-secondary px-4 py-2 text-sm"
            @click="emit('navigate', 'menu')"
          >
            ← 返回主菜单
          </button>
          <h1 class="text-2xl md:text-3xl font-racing text-neon-orange title-glow">
            🏆 生涯模式
          </h1>
        </div>
        <div class="flex items-center gap-6">
          <div class="text-center">
            <div class="text-gray-400 text-xs font-body">等级</div>
            <div class="text-white font-racing text-lg">Lv.{{ playerProfile.level }}</div>
          </div>
          <div class="text-center">
            <div class="text-gray-400 text-xs font-body">金币</div>
            <div class="text-neon-green font-racing text-lg">💰 {{ formatCredits(playerProfile.credits) }}</div>
          </div>
        </div>
      </div>
    </div>

    <div class="relative z-10 flex-1 overflow-y-auto px-4 md:px-6 pb-4">
      <template v-if="!selectedStage">
        <div class="max-w-4xl mx-auto">
          <div class="glass-panel p-6 mb-6">
            <h2 class="text-xl font-racing text-white mb-2">职业生涯进度</h2>
            <p class="text-gray-400 font-body">从本地业余赛一路晋级到 MotoGP 王者之战，赢取奖金和经验！</p>
          </div>

          <div class="space-y-4">
            <div
              v-for="(stage, index) in stagesWithProgress"
              :key="stage.id"
              class="glass-panel p-5 transform transition-all duration-300 cursor-pointer"
              :class="[
                stage.unlocked && !stage.isLevelLocked
                  ? 'hover:scale-[1.01] hover:shadow-[0_0_20px_rgba(255,107,53,0.2)]'
                  : 'opacity-60 cursor-not-allowed',
                stage.isCurrent ? 'ring-2 ring-neon-orange' : '',
                stage.isCompleted ? 'ring-2 ring-neon-green' : '',
              ]"
              @click="handleSelectStage(stage)"
            >
              <div class="flex items-start gap-5">
                <div
                  class="w-16 h-16 rounded-xl flex items-center justify-center text-3xl shrink-0"
                  :class="[
                    stage.isCompleted
                      ? 'bg-neon-green/20 border-2 border-neon-green'
                      : stage.isCurrent
                        ? 'bg-neon-orange/20 border-2 border-neon-orange'
                        : 'bg-track-gray border-2 border-white/20',
                  ]"
                >
                  {{ stage.unlocked && !stage.isLevelLocked ? getStageIcon(index) : '🔒' }}
                </div>

                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-3 mb-2 flex-wrap">
                    <h3 class="text-xl font-racing text-white">{{ stage.name }}</h3>
                    <span
                      v-if="stage.isCompleted"
                      class="px-2 py-0.5 bg-neon-green/20 text-neon-green text-xs font-racing rounded border border-neon-green/50"
                    >
                      ✓ 已通关
                    </span>
                    <span
                      v-else-if="stage.isCurrent"
                      class="px-2 py-0.5 bg-neon-orange/20 text-neon-orange text-xs font-racing rounded border border-neon-orange/50 animate-pulse"
                    >
                      当前阶段
                    </span>
                    <span
                      v-if="stage.isLevelLocked"
                      class="px-2 py-0.5 bg-warning-red/20 text-warning-red text-xs font-racing rounded border border-warning-red/50"
                    >
                      需要 Lv.{{ stage.level }}
                    </span>
                  </div>

                  <p class="text-gray-400 font-body text-sm mb-4">{{ stage.description }}</p>

                  <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                    <div class="p-2 rounded bg-track-gray/50">
                      <div class="text-gray-500 text-xs font-body">需求等级</div>
                      <div class="text-white font-racing">Lv.{{ stage.level }}</div>
                    </div>
                    <div class="p-2 rounded bg-track-gray/50">
                      <div class="text-gray-500 text-xs font-body">胜场进度</div>
                      <div class="text-white font-racing">
                        <span :class="stage.wins >= stage.requiredWins ? 'text-neon-green' : ''">
                          {{ stage.wins }}
                        </span>
                        <span class="text-gray-500"> / {{ stage.requiredWins }}</span>
                      </div>
                    </div>
                    <div class="p-2 rounded bg-track-gray/50">
                      <div class="text-gray-500 text-xs font-body">通关奖励</div>
                      <div class="text-neon-green font-racing">💰 {{ formatCredits(stage.reward) }}</div>
                    </div>
                    <div class="p-2 rounded bg-track-gray/50">
                      <div class="text-gray-500 text-xs font-body">可用车型</div>
                      <div class="text-white font-racing text-sm">
                        {{ stage.motorcycleClass.map(c => categoryLabel(c)).join('/') }}
                      </div>
                    </div>
                  </div>

                  <div class="w-full h-2 bg-track-gray rounded-full overflow-hidden">
                    <div
                      class="h-full transition-all duration-500"
                      :class="stage.isCompleted ? 'bg-neon-green' : 'bg-gradient-to-r from-neon-orange to-orange-400'"
                      :style="{ width: `${Math.min(100, (stage.wins / stage.requiredWins) * 100)}%` }"
                    />
                  </div>

                  <div v-if="!hasEligibleBike(stage)" class="mt-3 text-warning-red font-body text-sm">
                    ⚠️ 你没有符合条件的摩托车，请先去车库购买！
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>

      <template v-else>
        <div class="max-w-4xl mx-auto">
          <div class="glass-panel p-6 mb-6">
            <div class="flex items-center gap-4 mb-4">
              <div
                class="w-14 h-14 rounded-xl flex items-center justify-center text-2xl bg-neon-orange/20 border-2 border-neon-orange"
              >
                {{ getStageIcon(CAREER_STAGES.findIndex(s => s.id === selectedStage!.id)) }}
              </div>
              <div>
                <h2 class="text-2xl font-racing text-white">{{ selectedStage!.name }}</h2>
                <p class="text-gray-400 font-body">{{ selectedStage!.description }}</p>
              </div>
            </div>
          </div>

          <h3 class="text-xl font-racing text-white mb-4">选择赛道</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div
              v-for="track in getStageTracks(selectedStage!)"
              :key="track.id"
              class="glass-panel p-5 transform transition-all duration-300 cursor-pointer"
              :class="selectedTrackId === track.id
                ? 'ring-2 ring-neon-orange shadow-[0_0_20px_rgba(255,107,53,0.3)] scale-[1.01]'
                : 'hover:scale-[1.01]'"
              @click="selectedTrackId = track.id"
            >
              <div
                class="h-28 rounded-lg mb-4 relative overflow-hidden"
                :style="{
                  background: `linear-gradient(135deg, ${track.background.skyColor}, ${track.background.groundColor})`,
                }"
              >
                <div class="absolute inset-0 flex items-center justify-center">
                  <div class="text-5xl">
                    {{ track.theme === 'city' ? '🏙️' : track.theme === 'mountain' ? '⛰️' : track.theme === 'street' ? '🌆' : '🛣️' }}
                  </div>
                </div>
                <div
                  class="absolute bottom-0 left-0 right-0 h-1"
                  :style="{ backgroundColor: track.background.accentColor }"
                />
              </div>
              <h4 class="text-lg font-racing text-white mb-2">{{ track.name }}</h4>
              <div class="flex items-center justify-between text-sm mb-2">
                <span class="text-gray-400 font-body">难度</span>
                <span class="text-neon-orange">{{ getDifficultyStars(track.difficulty) }}</span>
              </div>
              <div class="flex items-center justify-between text-sm mb-2">
                <span class="text-gray-400 font-body">圈数</span>
                <span class="text-white font-body">{{ track.laps }} 圈</span>
              </div>
              <div class="flex items-center justify-between text-sm">
                <span class="text-gray-400 font-body">赛道长度</span>
                <span class="text-white font-body">{{ track.length }} m</span>
              </div>
              <p class="text-gray-500 font-body text-xs mt-3">{{ track.description }}</p>
            </div>
          </div>
        </div>
      </template>
    </div>

    <div class="relative z-10 p-4 md:p-6 flex gap-4 justify-center flex-wrap">
      <template v-if="selectedStage">
        <button
          class="neon-button px-8 py-3"
          :class="!selectedTrackId ? 'opacity-50 cursor-not-allowed' : ''"
          :disabled="!selectedTrackId"
          @click="handleStartRace"
        >
          🏁 开始比赛
        </button>
      </template>
      <template v-else>
        <button class="neon-button-secondary px-6 py-3" @click="emit('navigate', 'garage')">
          🔧 去车库
        </button>
      </template>
    </div>
  </div>
</template>
