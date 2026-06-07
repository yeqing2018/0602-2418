import { ref, watch } from 'vue'
import type { PlayerProfile, GhostLap, TuningSetup, RaceResult } from '@/data/constants'
import { DEFAULT_TUNING } from '@/data/motorcycles'
import { CAREER_STAGES } from '@/data/tracks'

const STORAGE_KEY = 'moto_race_player_profile'
const GHOST_KEY = 'moto_race_ghost_laps'

const defaultProfile: PlayerProfile = {
  name: '玩家',
  level: 1,
  experience: 0,
  credits: 50000,
  ownedMotorcycles: ['sport-r1', 'naked-z900'],
  currentMotorcycle: 'sport-r1',
  currentTuning: { ...DEFAULT_TUNING },
  careerProgress: {
    currentStage: 'amateur-local',
    stageWins: {},
  },
  bestTimes: {},
}

function loadFromStorage<T>(key: string, defaultValue: T): T {
  try {
    const stored = localStorage.getItem(key)
    if (stored) {
      return JSON.parse(stored) as T
    }
  } catch (e) {
    console.warn('Failed to load from storage:', e)
  }
  return defaultValue
}

function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (e) {
    console.warn('Failed to save to storage:', e)
  }
}

const playerProfile = ref<PlayerProfile>(loadFromStorage(STORAGE_KEY, defaultProfile))
const ghostLaps = ref<GhostLap[]>(loadFromStorage(GHOST_KEY, []))

watch(playerProfile, (val) => {
  saveToStorage(STORAGE_KEY, val)
}, { deep: true })

watch(ghostLaps, (val) => {
  saveToStorage(GHOST_KEY, val.slice(0, 100))
}, { deep: true })

export function usePlayerProfile() {
  const getExpForLevel = (level: number): number => {
    return level * level * 500
  }

  const addExperience = (exp: number): void => {
    playerProfile.value.experience += exp
    while (playerProfile.value.experience >= getExpForLevel(playerProfile.value.level + 1)) {
      playerProfile.value.level++
      playerProfile.value.credits += 10000
    }
  }

  const addCredits = (amount: number): void => {
    playerProfile.value.credits += amount
  }

  const spendCredits = (amount: number): boolean => {
    if (playerProfile.value.credits >= amount) {
      playerProfile.value.credits -= amount
      return true
    }
    return false
  }

  const buyMotorcycle = (motorcycleId: string, price: number, unlockLevel: number): boolean => {
    if (playerProfile.value.ownedMotorcycles.includes(motorcycleId)) return false
    if (playerProfile.value.level < unlockLevel) return false
    if (!spendCredits(price)) return false
    playerProfile.value.ownedMotorcycles.push(motorcycleId)
    return true
  }

  const selectMotorcycle = (motorcycleId: string): boolean => {
    if (!playerProfile.value.ownedMotorcycles.includes(motorcycleId)) return false
    playerProfile.value.currentMotorcycle = motorcycleId
    return true
  }

  const updateTuning = (tuning: Partial<TuningSetup>): void => {
    playerProfile.value.currentTuning = {
      ...playerProfile.value.currentTuning,
      ...tuning,
      suspension: {
        ...playerProfile.value.currentTuning.suspension,
        ...(tuning.suspension || {}),
      },
      tires: {
        ...playerProfile.value.currentTuning.tires,
        ...(tuning.tires || {}),
      },
      gearRatio: {
        ...playerProfile.value.currentTuning.gearRatio,
        ...(tuning.gearRatio || {}),
      },
    }
  }

  const resetTuning = (): void => {
    playerProfile.value.currentTuning = { ...DEFAULT_TUNING }
  }

  const saveBestTime = (trackId: string, totalTime: number, bestLap: number): void => {
    const current = playerProfile.value.bestTimes[trackId]
    if (!current || totalTime < current.totalTime) {
      playerProfile.value = {
        ...playerProfile.value,
        bestTimes: {
          ...playerProfile.value.bestTimes,
          [trackId]: { totalTime, bestLap },
        },
      }
    }
  }

  const getBestTime = (trackId: string): { totalTime: number; bestLap: number } | null => {
    return playerProfile.value.bestTimes[trackId] || null
  }

  const recordStageWin = (stageId: string): void => {
    const currentWins = (playerProfile.value.careerProgress.stageWins[stageId] || 0) + 1

    const newStageWins = {
      ...playerProfile.value.careerProgress.stageWins,
      [stageId]: currentWins,
    }

    let newCurrentStage = playerProfile.value.careerProgress.currentStage

    const currentStage = CAREER_STAGES.find(s => s.id === stageId)
    const stageIndex = CAREER_STAGES.findIndex(s => s.id === stageId)

    const prevWins = currentWins - 1
    if (currentStage && prevWins < currentStage.requiredWins && currentWins >= currentStage.requiredWins) {
      addCredits(currentStage.reward)
      addExperience(currentStage.reward / 10)

      if (stageIndex < CAREER_STAGES.length - 1) {
        const nextStage = CAREER_STAGES[stageIndex + 1]
        newCurrentStage = nextStage.id
      }
    }

    playerProfile.value = {
      ...playerProfile.value,
      careerProgress: {
        ...playerProfile.value.careerProgress,
        stageWins: newStageWins,
        currentStage: newCurrentStage,
      },
    }
  }

  const getUnlockedStages = (): typeof CAREER_STAGES => {
    return CAREER_STAGES.map((stage, index) => {
      if (index === 0) return { ...stage, unlocked: true }
      const prevStage = CAREER_STAGES[index - 1]
      const prevWins = playerProfile.value.careerProgress.stageWins[prevStage.id] || 0
      return {
        ...stage,
        unlocked: prevWins >= prevStage.requiredWins,
      }
    })
  }

  const saveGhostLap = (ghost: Omit<GhostLap, 'id' | 'timestamp'>): void => {
    const newGhost: GhostLap = {
      ...ghost,
      id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
      timestamp: Date.now(),
    }
    ghostLaps.value.unshift(newGhost)
    if (ghostLaps.value.length > 100) {
      ghostLaps.value = ghostLaps.value.slice(0, 100)
    }
  }

  const getGhostLapsForTrack = (trackId: string): GhostLap[] => {
    return ghostLaps.value
      .filter(g => g.trackId === trackId)
      .sort((a, b) => a.totalTime - b.totalTime)
      .slice(0, 10)
  }

  const getBestGhostForTrack = (trackId: string): GhostLap | null => {
    const laps = getGhostLapsForTrack(trackId)
    return laps.length > 0 ? laps[0] : null
  }

  const deleteGhostLap = (ghostId: string): void => {
    ghostLaps.value = ghostLaps.value.filter(g => g.id !== ghostId)
  }

  const resetProfile = (): void => {
    playerProfile.value = { ...defaultProfile }
    ghostLaps.value = []
  }

  return {
    playerProfile,
    ghostLaps,
    addExperience,
    addCredits,
    spendCredits,
    buyMotorcycle,
    selectMotorcycle,
    updateTuning,
    resetTuning,
    saveBestTime,
    getBestTime,
    recordStageWin,
    getUnlockedStages,
    saveGhostLap,
    getGhostLapsForTrack,
    getBestGhostForTrack,
    deleteGhostLap,
    resetProfile,
    getExpForLevel,
  }
}
