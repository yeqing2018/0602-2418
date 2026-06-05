<script setup lang="ts">
const emit = defineEmits<{
  resume: []
  restart: []
  quit: []
}>()
</script>

<template>
  <div class="absolute inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
    <div class="glass-panel p-8 w-full max-w-md text-center transform animate-[fadeIn_0.3s_ease-out]">
      <h2 class="title-glow text-5xl font-black text-neon-orange mb-8">游戏暂停</h2>
      
      <div class="space-y-4">
        <button
          class="neon-button w-full"
          @click="emit('resume')"
        >
          继续游戏
        </button>
        <button
          class="neon-button-secondary w-full"
          @click="emit('restart')"
        >
          重新开始
        </button>
        <button
          class="px-8 py-3 font-racing font-bold text-lg rounded-lg transition-all duration-300 cursor-pointer w-full bg-transparent text-gray-400 border-2 border-gray-600 hover:border-gray-400 hover:text-white"
          @click="emit('quit')"
        >
          返回主菜单
        </button>
      </div>

      <div class="mt-6 text-gray-500 text-sm font-body">
        按 <kbd class="px-2 py-1 bg-track-gray rounded text-white font-mono text-xs border border-white/20">ESC</kbd> 继续
      </div>
    </div>
  </div>
</template>
