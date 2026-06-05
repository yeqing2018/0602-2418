import { onMounted, onUnmounted, ref } from 'vue'
import type { InputState } from '@/data/constants'

export function useInput() {
  const input = ref<InputState>({
    accelerate: false,
    brake: false,
    leanLeft: false,
    leanRight: false,
  })

  const keyMap: Record<string, keyof InputState> = {
    'ArrowUp': 'accelerate',
    'KeyW': 'accelerate',
    'ArrowDown': 'brake',
    'KeyS': 'brake',
    'ArrowLeft': 'leanLeft',
    'KeyA': 'leanLeft',
    'ArrowRight': 'leanRight',
    'KeyD': 'leanRight',
  }

  const handleKeyDown = (e: KeyboardEvent) => {
    const key = e.code
    if (key in keyMap) {
      e.preventDefault()
      input.value[keyMap[key]] = true
    }
  }

  const handleKeyUp = (e: KeyboardEvent) => {
    const key = e.code
    if (key in keyMap) {
      e.preventDefault()
      input.value[keyMap[key]] = false
    }
  }

  onMounted(() => {
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
  })

  onUnmounted(() => {
    window.removeEventListener('keydown', handleKeyDown)
    window.removeEventListener('keyup', handleKeyUp)
  })

  const resetInput = () => {
    input.value = {
      accelerate: false,
      brake: false,
      leanLeft: false,
      leanRight: false,
    }
  }

  return {
    input,
    resetInput,
  }
}
