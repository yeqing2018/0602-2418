<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import type { GameState, RaceResult, TuningSetup, GhostLap } from '@/data/constants'
import { TRACKS, getTrackById } from '@/data/tracks'
import { GameEngine } from '@/game/GameEngine'
import { useInput } from '@/composables/useInput'
import { useGameState } from '@/composables/useGameState'
import { usePlayerProfile } from '@/composables/usePlayerProfile'
import HUD from './HUD.vue'
import PauseMenu from './PauseMenu.vue'
import ResultScreen from './ResultScreen.vue'

const props = defineProps<{
  trackId: string
  motorcycleId?: string
  tuning?: TuningSetup
  careerStageId?: string
}>()

const emit = defineEmits<{
  quit: []
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
let gameEngine: GameEngine | null = null

const { input, resetInput } = useInput()
const {
  gameState,
  playerState,
  opponents,
  formattedTime,
  formattedPenalty,
  currentLap,
  totalLaps,
  rank,
  optimalLean,
  raceResults,
  updateState,
  setGameState,
  setResults,
  reset,
  formatTime,
} = useGameState()

const { saveBestTime, saveGhostLap, addExperience, addCredits, recordStageWin } = usePlayerProfile()

const handlePause = () => {
  if (gameEngine && gameState.value === 'racing') {
    gameEngine.pause()
  }
}

const handleResume = () => {
  if (gameEngine && gameState.value === 'paused') {
    gameEngine.resume()
  }
}

const handleRestart = () => {
  resetInput()
  reset()
  if (gameEngine) {
    gameEngine.restart()
  }
}

const handleQuit = () => {
  if (gameEngine) {
    gameEngine.destroy()
    gameEngine = null
  }
  resetInput()
  reset()
  emit('quit')
}

const handleFinish = (results: RaceResult[], ghostData?: GhostLap) => {
  const playerResult = results.find(r => r.isPlayer)
  if (playerResult) {
    saveBestTime(props.trackId, playerResult.totalTime, playerResult.bestLap)
    addExperience(Math.max(0, 500 - playerResult.rank * 50))
    if (playerResult.rank <= 3) {
      addCredits(Math.max(0, 10000 - (playerResult.rank - 1) * 3000))
    }
    if (props.careerStageId && playerResult.rank <= 3) {
      recordStageWin(props.careerStageId)
    }
    if (ghostData) {
      saveGhostLap(ghostData)
    }
  }
}

const handleKeyDown = (e: KeyboardEvent) => {
  if (e.code === 'Escape') {
    e.preventDefault()
    if (gameState.value === 'racing') {
      handlePause()
    } else if (gameState.value === 'paused') {
      handleResume()
    }
  }
}

const initGame = () => {
  if (!canvasRef.value) return

  const trackData = getTrackById(props.trackId) || TRACKS[0]
  if (!trackData) return

  const canvas = canvasRef.value
  const container = canvas.parentElement
  if (container) {
    canvas.width = container.clientWidth
    canvas.height = container.clientHeight
  }

  gameEngine = new GameEngine(
    canvas,
    trackData,
    props.motorcycleId,
    props.tuning
  )
  gameEngine.setCallbacks(
    (state: GameState) => setGameState(state),
    (data: any) => updateState(data),
    (results: RaceResult[], ghostData?: GhostLap) => {
      setResults(results)
      handleFinish(results, ghostData)
    }
  )
  gameEngine.startCountdown()
}

const handleResize = () => {
  if (!canvasRef.value || !gameEngine) return
  const container = canvasRef.value.parentElement
  if (container) {
    gameEngine.resize(container.clientWidth, container.clientHeight)
  }
}

watch(input, (newInput) => {
  if (gameEngine) {
    gameEngine.setInput(newInput)
  }
}, { deep: true })

onMounted(() => {
  initGame()
  window.addEventListener('keydown', handleKeyDown)
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  if (gameEngine) {
    gameEngine.destroy()
    gameEngine = null
  }
  window.removeEventListener('keydown', handleKeyDown)
  window.removeEventListener('resize', handleResize)
  resetInput()
})
</script>

<template>
  <div class="absolute inset-0 bg-midnight overflow-hidden">
    <canvas
      ref="canvasRef"
      class="w-full h-full"
    />

    <HUD
      v-if="gameState === 'racing' || gameState === 'countdown'"
      :player="playerState"
      :total-time="formattedTime"
      :total-penalty="formattedPenalty"
      :current-lap="currentLap"
      :total-laps="totalLaps"
      :rank="rank"
      :optimal-lean="optimalLean"
      :opponents="opponents"
      @pause="handlePause"
    />

    <PauseMenu
      v-if="gameState === 'paused'"
      @resume="handleResume"
      @restart="handleRestart"
      @quit="handleQuit"
    />

    <ResultScreen
      v-if="gameState === 'finished' && raceResults.length > 0"
      :results="raceResults"
      :format-time="formatTime"
      @restart="handleRestart"
      @quit="handleQuit"
    />

    <div
      v-if="gameState === 'countdown'"
      class="absolute inset-0 flex items-center justify-center pointer-events-none"
    >
      <div class="text-center">
        <div class="text-white/50 text-xl font-body mb-4">准备出发</div>
      </div>
    </div>
  </div>
</template>
