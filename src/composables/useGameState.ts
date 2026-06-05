import { ref, computed } from 'vue'
import type { GameState, MotorcycleState, RaceResult } from '@/data/constants'

export function useGameState() {
  const gameState = ref<GameState>('menu')
  const selectedTrackId = ref<string>('city')
  const playerState = ref<MotorcycleState | null>(null)
  const opponents = ref<MotorcycleState[]>([])
  const totalTime = ref(0)
  const totalPenalty = ref(0)
  const currentLap = ref(1)
  const totalLaps = ref(3)
  const rank = ref(1)
  const optimalLean = ref(0)
  const raceResults = ref<RaceResult[]>([])

  const formattedTime = computed(() => formatTime(totalTime.value))
  const formattedPenalty = computed(() => `+${totalPenalty.value.toFixed(1)}s`)
  const formattedBestLap = computed(() => {
    if (!playerState.value || playerState.value.bestLapTime === Infinity) return '--:--.---'
    return formatTime(playerState.value.bestLapTime)
  })

  const sortedOpponents = computed(() => {
    return [...opponents.value].sort((a, b) => {
      if (a.lap !== b.lap) return b.lap - a.lap
      return b.distanceAlongTrack - a.distanceAlongTrack
    })
  })

  function formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    const ms = Math.floor((seconds % 1) * 1000)
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`
  }

  function updateState(data: {
    player: MotorcycleState
    opponents: MotorcycleState[]
    totalTime: number
    totalPenalty: number
    currentLap: number
    totalLaps: number
    rank: number
    optimalLean: number
  }) {
    playerState.value = data.player
    opponents.value = data.opponents
    totalTime.value = data.totalTime
    totalPenalty.value = data.totalPenalty
    currentLap.value = data.currentLap
    totalLaps.value = data.totalLaps
    rank.value = data.rank
    optimalLean.value = data.optimalLean
  }

  function setGameState(state: GameState) {
    gameState.value = state
  }

  function setResults(results: RaceResult[]) {
    raceResults.value = results
  }

  function selectTrack(trackId: string) {
    selectedTrackId.value = trackId
  }

  function reset() {
    playerState.value = null
    opponents.value = []
    totalTime.value = 0
    totalPenalty.value = 0
    currentLap.value = 1
    rank.value = 1
    optimalLean.value = 0
    raceResults.value = []
  }

  return {
    gameState,
    selectedTrackId,
    playerState,
    opponents,
    totalTime,
    totalPenalty,
    currentLap,
    totalLaps,
    rank,
    optimalLean,
    raceResults,
    formattedTime,
    formattedPenalty,
    formattedBestLap,
    sortedOpponents,
    updateState,
    setGameState,
    setResults,
    selectTrack,
    reset,
    formatTime,
  }
}
