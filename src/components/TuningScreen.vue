<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { usePlayerProfile } from '@/composables/usePlayerProfile'
import { MOTORCYCLES, DEFAULT_TUNING } from '@/data/motorcycles'
import type { TuningSetup } from '@/data/constants'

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
}>()

const { playerProfile, updateTuning, resetTuning } = usePlayerProfile()

const message = ref<{ type: 'success' | 'error'; text: string } | null>(null)

const localTuning = reactive<TuningSetup>(JSON.parse(JSON.stringify(playerProfile.value.currentTuning)))

const currentBike = computed(() => {
  return MOTORCYCLES.find(m => m.id === playerProfile.value.currentMotorcycle)
})

const compoundOptions = [
  { value: 'soft', label: '软胎', desc: '高抓地力，磨损快' },
  { value: 'medium', label: '中性胎', desc: '平衡选择' },
  { value: 'hard', label: '硬胎', desc: '耐磨，抓地力稍低' },
]

const calcTuningEffects = (tuning: TuningSetup) => {
  const base = currentBike.value
  if (!base) return null

  const suspensionBonus = (tuning.suspension.hardness - 0.5) * 0.05
  const dampingBonus = (tuning.suspension.damping - 0.5) * 0.03
  const preloadBonus = (tuning.suspension.preload - 0.5) * 0.02

  const compoundGripMap: Record<string, number> = { soft: 0.08, medium: 0, hard: -0.05 }
  const tireGripBonus = compoundGripMap[tuning.tires.compound] || 0
  const pressureBonus = (tuning.tires.pressure - 0.5) * 0.04

  const finalDriveAccel = (tuning.gearRatio.finalDrive - 0.5) * 0.12
  const finalDriveSpeed = (0.5 - tuning.gearRatio.finalDrive) * 0.08
  const shiftPointBonus = (tuning.gearRatio.shiftPoint - 0.5) * 0.04

  return {
    maxSpeed: Math.round(base.maxSpeed * (1 + finalDriveSpeed + dampingBonus * 0.5)),
    acceleration: Math.round(base.acceleration * (1 + finalDriveAccel + shiftPointBonus)),
    brakeForce: Math.round(base.brakeForce * (1 + preloadBonus + suspensionBonus * 0.3)),
    maxLeanAngle: Math.round((base.maxLeanAngle + tireGripBonus * 30 + pressureBonus * 10) * 10) / 10,
    grip: Math.round((base.grip + tireGripBonus + pressureBonus * 0.5 + suspensionBonus * 0.5) * 100) / 100,
    stability: Math.round((50 + (tuning.suspension.damping - 0.5) * 40 + (tuning.tires.pressure - 0.5) * 20) * 10) / 10,
  }
}

const originalEffects = computed(() => calcTuningEffects(DEFAULT_TUNING))
const currentEffects = computed(() => calcTuningEffects(localTuning))

const getDeltaClass = (original: number | undefined, current: number | undefined) => {
  if (original === undefined || current === undefined) return ''
  if (current > original) return 'text-neon-green'
  if (current < original) return 'text-warning-red'
  return 'text-gray-400'
}

const getDeltaSign = (original: number | undefined, current: number | undefined) => {
  if (original === undefined || current === undefined) return ''
  const delta = current - original
  if (delta > 0) return '+'
  if (delta < 0) return ''
  return ''
}

const formatDelta = (original: number | undefined, current: number | undefined, decimals = 0) => {
  if (original === undefined || current === undefined) return ''
  const delta = current - original
  if (delta === 0) return '0'
  const sign = delta > 0 ? '+' : ''
  return sign + delta.toFixed(decimals)
}

const handleReset = () => {
  Object.assign(localTuning, JSON.parse(JSON.stringify(DEFAULT_TUNING)))
  showMessage('success', '已重置为默认调校')
}

const handleSave = () => {
  updateTuning(JSON.parse(JSON.stringify(localTuning)))
  showMessage('success', '调校设置已保存！')
}

const showMessage = (type: 'success' | 'error', text: string) => {
  message.value = { type, text }
  setTimeout(() => {
    message.value = null
  }, 3000)
}

const pct = (v: number) => Math.round(v * 100)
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
            ⚙️ 调校中心
          </h1>
        </div>
        <div class="flex items-center gap-3">
          <div
            class="w-10 h-10 rounded-lg flex items-center justify-center text-xl"
            :style="{ backgroundColor: (currentBike?.color || '#ff6b35') + '30', border: `2px solid ${currentBike?.color || '#ff6b35'}` }"
          >
            🏍️
          </div>
          <div>
            <div class="text-gray-400 text-xs font-body">当前座驾</div>
            <div class="text-white font-racing">{{ currentBike?.name || '未知' }}</div>
          </div>
        </div>
      </div>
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
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="glass-panel p-5">
          <h2 class="text-xl font-racing text-neon-orange mb-5 flex items-center gap-2">
            <span>🔩</span> 悬挂调校
          </h2>

          <div class="mb-6">
            <div class="flex justify-between items-center mb-2">
              <label class="text-white font-body">硬度 Hardness</label>
              <span class="text-neon-orange font-racing">{{ pct(localTuning.suspension.hardness) }}%</span>
            </div>
            <input
              v-model.number="localTuning.suspension.hardness"
              type="range"
              min="0"
              max="1"
              step="0.01"
              class="w-full h-2 bg-track-gray rounded-lg appearance-none cursor-pointer accent-neon-orange"
            />
            <div class="flex justify-between text-xs text-gray-500 mt-1 font-body">
              <span>柔软</span>
              <span>坚硬</span>
            </div>
          </div>

          <div class="mb-6">
            <div class="flex justify-between items-center mb-2">
              <label class="text-white font-body">阻尼 Damping</label>
              <span class="text-neon-orange font-racing">{{ pct(localTuning.suspension.damping) }}%</span>
            </div>
            <input
              v-model.number="localTuning.suspension.damping"
              type="range"
              min="0"
              max="1"
              step="0.01"
              class="w-full h-2 bg-track-gray rounded-lg appearance-none cursor-pointer accent-neon-orange"
            />
            <div class="flex justify-between text-xs text-gray-500 mt-1 font-body">
              <span>快速</span>
              <span>缓慢</span>
            </div>
          </div>

          <div>
            <div class="flex justify-between items-center mb-2">
              <label class="text-white font-body">预载 Preload</label>
              <span class="text-neon-orange font-racing">{{ pct(localTuning.suspension.preload) }}%</span>
            </div>
            <input
              v-model.number="localTuning.suspension.preload"
              type="range"
              min="0"
              max="1"
              step="0.01"
              class="w-full h-2 bg-track-gray rounded-lg appearance-none cursor-pointer accent-neon-orange"
            />
            <div class="flex justify-between text-xs text-gray-500 mt-1 font-body">
              <span>低</span>
              <span>高</span>
            </div>
          </div>
        </div>

        <div class="glass-panel p-5">
          <h2 class="text-xl font-racing text-neon-orange mb-5 flex items-center gap-2">
            <span>🛞</span> 轮胎调校
          </h2>

          <div class="mb-6">
            <label class="text-white font-body block mb-3">胎面配方 Compound</label>
            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="opt in compoundOptions"
                :key="opt.value"
                class="p-3 rounded-lg border-2 transition-all duration-300 text-center"
                :class="localTuning.tires.compound === opt.value
                  ? 'border-neon-orange bg-neon-orange/20 text-white'
                  : 'border-white/10 bg-track-gray/50 text-gray-400 hover:border-white/30'"
                @click="localTuning.tires.compound = opt.value as 'soft' | 'medium' | 'hard'"
              >
                <div class="font-racing text-sm">{{ opt.label }}</div>
                <div class="text-xs mt-1 opacity-70 font-body">{{ opt.desc }}</div>
              </button>
            </div>
          </div>

          <div>
            <div class="flex justify-between items-center mb-2">
              <label class="text-white font-body">胎压 Pressure</label>
              <span class="text-neon-orange font-racing">{{ pct(localTuning.tires.pressure) }}%</span>
            </div>
            <input
              v-model.number="localTuning.tires.pressure"
              type="range"
              min="0"
              max="1"
              step="0.01"
              class="w-full h-2 bg-track-gray rounded-lg appearance-none cursor-pointer accent-neon-orange"
            />
            <div class="flex justify-between text-xs text-gray-500 mt-1 font-body">
              <span>低压</span>
              <span>高压</span>
            </div>
          </div>

          <div class="mt-8 pt-6 border-t border-white/10">
            <h2 class="text-xl font-racing text-neon-orange mb-5 flex items-center gap-2">
              <span>⚡</span> 齿比调校
            </h2>

            <div class="mb-6">
              <div class="flex justify-between items-center mb-2">
                <label class="text-white font-body">主减速比 Final Drive</label>
                <span class="text-neon-orange font-racing">{{ pct(localTuning.gearRatio.finalDrive) }}%</span>
              </div>
              <input
                v-model.number="localTuning.gearRatio.finalDrive"
                type="range"
                min="0"
                max="1"
                step="0.01"
                class="w-full h-2 bg-track-gray rounded-lg appearance-none cursor-pointer accent-neon-orange"
              />
              <div class="flex justify-between text-xs text-gray-500 mt-1 font-body">
                <span>偏向极速</span>
                <span>偏向加速</span>
              </div>
            </div>

            <div>
              <div class="flex justify-between items-center mb-2">
                <label class="text-white font-body">换挡点 Shift Point</label>
                <span class="text-neon-orange font-racing">{{ pct(localTuning.gearRatio.shiftPoint) }}%</span>
              </div>
              <input
                v-model.number="localTuning.gearRatio.shiftPoint"
                type="range"
                min="0"
                max="1"
                step="0.01"
                class="w-full h-2 bg-track-gray rounded-lg appearance-none cursor-pointer accent-neon-orange"
              />
              <div class="flex justify-between text-xs text-gray-500 mt-1 font-body">
                <span>早换挡</span>
                <span>晚换挡</span>
              </div>
            </div>
          </div>
        </div>

        <div class="glass-panel p-5">
          <h2 class="text-xl font-racing text-neon-orange mb-5 flex items-center gap-2">
            <span>📊</span> 参数变化预览
          </h2>

          <div class="space-y-4">
            <div class="p-3 rounded-lg bg-track-gray/50">
              <div class="flex justify-between items-center mb-1">
                <span class="text-gray-400 font-body">最高时速</span>
                <span class="text-white font-racing">{{ currentEffects?.maxSpeed }} km/h</span>
              </div>
              <div
                class="text-sm font-racing text-right"
                :class="getDeltaClass(originalEffects?.maxSpeed, currentEffects?.maxSpeed)"
              >
                {{ getDeltaSign(originalEffects?.maxSpeed, currentEffects?.maxSpeed) }}
                {{ formatDelta(originalEffects?.maxSpeed, currentEffects?.maxSpeed) }} km/h
              </div>
            </div>

            <div class="p-3 rounded-lg bg-track-gray/50">
              <div class="flex justify-between items-center mb-1">
                <span class="text-gray-400 font-body">加速性能</span>
                <span class="text-white font-racing">{{ currentEffects?.acceleration }}</span>
              </div>
              <div
                class="text-sm font-racing text-right"
                :class="getDeltaClass(originalEffects?.acceleration, currentEffects?.acceleration)"
              >
                {{ getDeltaSign(originalEffects?.acceleration, currentEffects?.acceleration) }}
                {{ formatDelta(originalEffects?.acceleration, currentEffects?.acceleration) }}
              </div>
            </div>

            <div class="p-3 rounded-lg bg-track-gray/50">
              <div class="flex justify-between items-center mb-1">
                <span class="text-gray-400 font-body">制动力</span>
                <span class="text-white font-racing">{{ currentEffects?.brakeForce }}</span>
              </div>
              <div
                class="text-sm font-racing text-right"
                :class="getDeltaClass(originalEffects?.brakeForce, currentEffects?.brakeForce)"
              >
                {{ getDeltaSign(originalEffects?.brakeForce, currentEffects?.brakeForce) }}
                {{ formatDelta(originalEffects?.brakeForce, currentEffects?.brakeForce) }}
              </div>
            </div>

            <div class="p-3 rounded-lg bg-track-gray/50">
              <div class="flex justify-between items-center mb-1">
                <span class="text-gray-400 font-body">最大倾角</span>
                <span class="text-white font-racing">{{ currentEffects?.maxLeanAngle }}°</span>
              </div>
              <div
                class="text-sm font-racing text-right"
                :class="getDeltaClass(originalEffects?.maxLeanAngle, currentEffects?.maxLeanAngle)"
              >
                {{ getDeltaSign(originalEffects?.maxLeanAngle, currentEffects?.maxLeanAngle) }}
                {{ formatDelta(originalEffects?.maxLeanAngle, currentEffects?.maxLeanAngle, 1) }}°
              </div>
            </div>

            <div class="p-3 rounded-lg bg-track-gray/50">
              <div class="flex justify-between items-center mb-1">
                <span class="text-gray-400 font-body">抓地力</span>
                <span class="text-white font-racing">{{ currentEffects?.grip }}</span>
              </div>
              <div
                class="text-sm font-racing text-right"
                :class="getDeltaClass(originalEffects?.grip, currentEffects?.grip)"
              >
                {{ getDeltaSign(originalEffects?.grip, currentEffects?.grip) }}
                {{ formatDelta(originalEffects?.grip, currentEffects?.grip, 2) }}
              </div>
            </div>

            <div class="p-3 rounded-lg bg-track-gray/50">
              <div class="flex justify-between items-center mb-1">
                <span class="text-gray-400 font-body">稳定性</span>
                <span class="text-white font-racing">{{ currentEffects?.stability }}</span>
              </div>
              <div
                class="text-sm font-racing text-right"
                :class="getDeltaClass(originalEffects?.stability, currentEffects?.stability)"
              >
                {{ getDeltaSign(originalEffects?.stability, currentEffects?.stability) }}
                {{ formatDelta(originalEffects?.stability, currentEffects?.stability, 1) }}
              </div>
            </div>
          </div>

          <div class="mt-6 text-xs text-gray-500 font-body">
            <p class="mb-1">💡 <span class="text-neon-green">绿色</span> = 性能提升</p>
            <p>💡 <span class="text-warning-red">红色</span> = 性能下降</p>
          </div>
        </div>
      </div>
    </div>

    <div class="relative z-10 p-4 md:p-6 flex gap-4 justify-center">
      <button class="neon-button-secondary px-8 py-3" @click="handleReset">
        🔄 重置
      </button>
      <button class="neon-button-secondary px-6 py-3" @click="emit('navigate', 'garage')">
        🔧 返回车库
      </button>
      <button class="neon-button px-8 py-3" @click="handleSave">
        💾 保存调校
      </button>
    </div>
  </div>
</template>
