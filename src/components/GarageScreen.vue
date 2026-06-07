<script setup lang="ts">
import { ref, computed } from 'vue'
import { usePlayerProfile } from '@/composables/usePlayerProfile'
import { MOTORCYCLES, getMotorcycleById } from '@/data/motorcycles'
import type { MotorcycleSpec } from '@/data/constants'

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
  navigate: [screen: 'menu' | 'tuning' | 'career']
}>()

const { playerProfile, buyMotorcycle, selectMotorcycle } = usePlayerProfile()

const activeTab = ref<'owned' | 'shop'>('owned')
const message = ref<{ type: 'success' | 'error'; text: string } | null>(null)

const ownedBikes = computed(() => {
  return MOTORCYCLES.filter(m => playerProfile.value.ownedMotorcycles.includes(m.id))
})

const shopBikes = computed(() => {
  return MOTORCYCLES.filter(m => !playerProfile.value.ownedMotorcycles.includes(m.id))
})

const categoryLabel = (category: string) => {
  const map: Record<string, string> = {
    sport: '跑车',
    naked: '街车',
    cruiser: '巡航车',
  }
  return map[category] || category
}

const getCategoryColor = (category: string) => {
  const map: Record<string, string> = {
    sport: 'text-warning-red',
    naked: 'text-neon-green',
    cruiser: 'text-neon-orange',
  }
  return map[category] || 'text-white'
}

const handleSelect = (bike: MotorcycleSpec) => {
  if (selectMotorcycle(bike.id)) {
    showMessage('success', `已选择 ${bike.name}`)
  }
}

const handleBuy = (bike: MotorcycleSpec) => {
  if (playerProfile.value.level < bike.unlockLevel) {
    showMessage('error', `需要等级 ${bike.unlockLevel} 才能解锁`)
    return
  }
  if (buyMotorcycle(bike.id, bike.price, bike.unlockLevel)) {
    showMessage('success', `成功购买 ${bike.name}！`)
  } else {
    showMessage('error', '金币不足')
  }
}

const showMessage = (type: 'success' | 'error', text: string) => {
  message.value = { type, text }
  setTimeout(() => {
    message.value = null
  }, 3000)
}

const isSelected = (bikeId: string) => {
  return playerProfile.value.currentMotorcycle === bikeId
}

const canAfford = (price: number) => {
  return playerProfile.value.credits >= price
}

const isLevelUnlocked = (level: number) => {
  return playerProfile.value.level >= level
}

const formatCredits = (credits: number) => {
  return credits.toLocaleString()
}
</script>

<template>
  <div class="absolute inset-0 bg-midnight flex flex-col overflow-hidden">
    <div class="absolute inset-0 overflow-hidden opacity-20 pointer-events-none">
      <div
        v-for="(line, idx) in decorations"
        :key="idx"
        class="absolute bg-neon-orange"
        :style="{ width: '2px', height: '80px', ...line }"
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
            🔧 车库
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

    <div class="relative z-10 px-4 md:px-6 flex gap-4 mb-4">
      <button
        class="px-6 py-2 font-racing rounded-lg transition-all duration-300"
        :class="activeTab === 'owned' ? 'bg-neon-orange text-white shadow-[0_0_20px_rgba(255,107,53,0.6)]' : 'bg-track-gray text-gray-400 hover:text-white'"
        @click="activeTab = 'owned'"
      >
        我的车库 ({{ ownedBikes.length }})
      </button>
      <button
        class="px-6 py-2 font-racing rounded-lg transition-all duration-300"
        :class="activeTab === 'shop' ? 'bg-neon-orange text-white shadow-[0_0_20px_rgba(255,107,53,0.6)]' : 'bg-track-gray text-gray-400 hover:text-white'"
        @click="activeTab = 'shop'"
      >
        商店 ({{ shopBikes.length }})
      </button>
    </div>

    <div v-if="message" class="relative z-20 px-4 md:px-6 mb-4">
      <div
        class="glass-panel p-3 text-center font-body"
        :class="message.type === 'success' ? 'border-neon-green text-neon-green' : 'border-warning-red text-warning-red'"
      >
        {{ message.text }}
      </div>
    </div>

    <div class="relative z-10 flex-1 overflow-y-auto px-4 md:px-6 pb-4">
      <div v-if="activeTab === 'owned'" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div
          v-for="bike in ownedBikes"
          :key="bike.id"
          class="glass-panel p-5 transform transition-all duration-300 hover:scale-[1.02] cursor-pointer"
          :class="isSelected(bike.id) ? 'ring-2 ring-neon-orange shadow-[0_0_30px_rgba(255,107,53,0.3)]' : ''"
          @click="handleSelect(bike)"
        >
          <div class="flex items-start justify-between mb-3">
            <div
              class="w-20 h-20 rounded-lg flex items-center justify-center text-4xl shrink-0"
              :style="{ backgroundColor: bike.color + '30', border: `2px solid ${bike.color}` }"
            >
              🏍️
            </div>
            <div v-if="isSelected(bike.id)" class="px-3 py-1 bg-neon-orange text-white text-xs font-racing rounded">
              当前座驾
            </div>
          </div>
          <h3 class="text-xl font-racing text-white mb-1">{{ bike.name }}</h3>
          <p :class="['font-body text-sm mb-3', getCategoryColor(bike.category)]">
            {{ categoryLabel(bike.category) }}
          </p>
          <p class="text-gray-400 font-body text-sm mb-4 line-clamp-2">{{ bike.description }}</p>
          <div class="grid grid-cols-2 gap-2 text-sm font-body mb-4">
            <div class="flex justify-between">
              <span class="text-gray-400">极速</span>
              <span class="text-white">{{ bike.maxSpeed }} km/h</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-400">加速</span>
              <span class="text-white">{{ bike.acceleration }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-400">刹车</span>
              <span class="text-white">{{ bike.brakeForce }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-400">倾角</span>
              <span class="text-white">{{ bike.maxLeanAngle }}°</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-400">抓地力</span>
              <span class="text-white">{{ bike.grip.toFixed(2) }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-400">重量</span>
              <span class="text-white">{{ bike.weight }} kg</span>
            </div>
          </div>
          <button
            class="w-full neon-button py-2 text-base"
            :class="isSelected(bike.id) ? 'opacity-50 cursor-default' : ''"
            :disabled="isSelected(bike.id)"
            @click.stop="handleSelect(bike)"
          >
            {{ isSelected(bike.id) ? '已选择' : '选择此车' }}
          </button>
        </div>

        <div v-if="ownedBikes.length === 0" class="col-span-full glass-panel p-8 text-center">
          <p class="text-gray-400 font-body text-lg">你还没有任何摩托车，去商店看看吧！</p>
        </div>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div
          v-for="bike in shopBikes"
          :key="bike.id"
          class="glass-panel p-5 transform transition-all duration-300"
          :class="!isLevelUnlocked(bike.unlockLevel) ? 'opacity-60' : 'hover:scale-[1.02]'"
        >
          <div class="flex items-start justify-between mb-3">
            <div
              class="w-20 h-20 rounded-lg flex items-center justify-center text-4xl shrink-0"
              :style="{ backgroundColor: bike.color + '30', border: `2px solid ${bike.color}` }"
            >
              🏍️
            </div>
            <div v-if="!isLevelUnlocked(bike.unlockLevel)" class="px-3 py-1 bg-warning-red/20 text-warning-red text-xs font-racing rounded border border-warning-red/50">
              🔒 Lv.{{ bike.unlockLevel }}
            </div>
          </div>
          <h3 class="text-xl font-racing text-white mb-1">{{ bike.name }}</h3>
          <p :class="['font-body text-sm mb-3', getCategoryColor(bike.category)]">
            {{ categoryLabel(bike.category) }}
          </p>
          <p class="text-gray-400 font-body text-sm mb-4 line-clamp-2">{{ bike.description }}</p>
          <div class="grid grid-cols-2 gap-2 text-sm font-body mb-4">
            <div class="flex justify-between">
              <span class="text-gray-400">极速</span>
              <span class="text-white">{{ bike.maxSpeed }} km/h</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-400">加速</span>
              <span class="text-white">{{ bike.acceleration }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-400">刹车</span>
              <span class="text-white">{{ bike.brakeForce }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-400">倾角</span>
              <span class="text-white">{{ bike.maxLeanAngle }}°</span>
            </div>
          </div>
          <div class="flex items-center justify-between mb-4">
            <span class="text-gray-400 font-body">价格</span>
            <span
              class="font-racing text-lg"
              :class="canAfford(bike.price) ? 'text-neon-green' : 'text-warning-red'"
            >
              💰 {{ formatCredits(bike.price) }}
            </span>
          </div>
          <button
            class="w-full neon-button py-2 text-base"
            :class="(!isLevelUnlocked(bike.unlockLevel) || !canAfford(bike.price)) ? 'opacity-50 cursor-not-allowed' : ''"
            :disabled="!isLevelUnlocked(bike.unlockLevel) || !canAfford(bike.price)"
            @click="handleBuy(bike)"
          >
            {{ !isLevelUnlocked(bike.unlockLevel) ? '等级不足' : !canAfford(bike.price) ? '金币不足' : '购买' }}
          </button>
        </div>

        <div v-if="shopBikes.length === 0" class="col-span-full glass-panel p-8 text-center">
          <p class="text-neon-green font-body text-lg">🎉 恭喜！你已经拥有所有摩托车！</p>
        </div>
      </div>
    </div>

    <div class="relative z-10 p-4 md:p-6 flex gap-4 justify-center">
      <button class="neon-button-secondary px-6 py-3" @click="emit('navigate', 'tuning')">
        ⚙️ 进入调校
      </button>
      <button class="neon-button px-6 py-3" @click="emit('navigate', 'career')">
        🏆 生涯模式
      </button>
    </div>
  </div>
</template>
