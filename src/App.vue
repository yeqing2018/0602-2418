<script setup lang="ts">
import { ref } from 'vue'
import type { TuningSetup } from '@/data/constants'
import MainMenuScreen from './components/MainMenuScreen.vue'
import GarageScreen from './components/GarageScreen.vue'
import TuningScreen from './components/TuningScreen.vue'
import CareerScreen from './components/CareerScreen.vue'
import LeaderboardScreen from './components/LeaderboardScreen.vue'
import StartScreen from './components/StartScreen.vue'
import GameScreen from './components/GameScreen.vue'
import { usePlayerProfile } from './composables/usePlayerProfile'

type Screen = 'menu' | 'garage' | 'tuning' | 'career' | 'leaderboard' | 'quickrace' | 'game'

const { playerProfile } = usePlayerProfile()

const currentScreen = ref<Screen>('menu')
const selectedTrackId = ref<string>('city-night')
const selectedMotorcycleId = ref<string>(playerProfile.value.currentMotorcycle)
const selectedTuning = ref<TuningSetup>({ ...playerProfile.value.currentTuning })
const selectedCareerStageId = ref<string | undefined>(undefined)

const goToScreen = (screen: Screen) => {
  currentScreen.value = screen
}

const handleQuickRace = () => {
  selectedMotorcycleId.value = playerProfile.value.currentMotorcycle
  selectedTuning.value = { ...playerProfile.value.currentTuning }
  currentScreen.value = 'quickrace'
}

const handleStartRace = (trackId: string) => {
  selectedTrackId.value = trackId
  selectedMotorcycleId.value = playerProfile.value.currentMotorcycle
  selectedTuning.value = { ...playerProfile.value.currentTuning }
  selectedCareerStageId.value = undefined
  currentScreen.value = 'game'
}

const handleCareerRace = (trackId: string, stageId?: string) => {
  selectedTrackId.value = trackId
  selectedMotorcycleId.value = playerProfile.value.currentMotorcycle
  selectedTuning.value = { ...playerProfile.value.currentTuning }
  selectedCareerStageId.value = stageId
  currentScreen.value = 'game'
}

const handleQuitToMenu = () => {
  currentScreen.value = 'menu'
}
</script>

<template>
  <div class="w-full h-full relative">
    <MainMenuScreen
      v-if="currentScreen === 'menu'"
      @navigate="(screen: string) => screen === 'quick-race' ? handleQuickRace() : goToScreen(screen as Screen)"
    />

    <GarageScreen
      v-else-if="currentScreen === 'garage'"
      @navigate="(screen: string) => goToScreen(screen as Screen)"
    />

    <TuningScreen
      v-else-if="currentScreen === 'tuning'"
      @navigate="(screen: string) => goToScreen(screen as Screen)"
    />

    <CareerScreen
      v-else-if="currentScreen === 'career'"
      @navigate="(screen: string) => goToScreen(screen as Screen)"
      @start-race="handleCareerRace"
    />

    <LeaderboardScreen
      v-else-if="currentScreen === 'leaderboard'"
      @navigate="(screen: string) => goToScreen(screen as Screen)"
      @race-ghost="(trackId: string) => handleStartRace(trackId)"
    />

    <StartScreen
      v-else-if="currentScreen === 'quickrace'"
      @start="handleStartRace"
      @back="goToScreen('menu')"
    />

    <GameScreen
      v-else-if="currentScreen === 'game'"
      :track-id="selectedTrackId"
      :motorcycle-id="selectedMotorcycleId"
      :tuning="selectedTuning"
      :career-stage-id="selectedCareerStageId"
      @quit="handleQuitToMenu"
    />
  </div>
</template>

<style>
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
</style>
