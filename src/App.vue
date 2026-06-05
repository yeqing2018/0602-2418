<script setup lang="ts">
import { ref } from 'vue'
import StartScreen from './components/StartScreen.vue'
import GameScreen from './components/GameScreen.vue'

const currentScreen = ref<'menu' | 'game'>('menu')
const selectedTrackId = ref<string>('city')

const handleStartGame = (trackId: string) => {
  selectedTrackId.value = trackId
  currentScreen.value = 'game'
}

const handleQuitToMenu = () => {
  currentScreen.value = 'menu'
}
</script>

<template>
  <div class="w-full h-full relative">
    <StartScreen
      v-if="currentScreen === 'menu'"
      @start="handleStartGame"
    />
    <GameScreen
      v-else
      :track-id="selectedTrackId"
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
