import { GAME_CONSTANTS } from '@/data/constants'
import type { MotorcycleSpec, TuningSetup } from '@/data/constants'

export class Physics {
  static degToRad(deg: number): number {
    return deg * Math.PI / 180
  }

  static radToDeg(rad: number): number {
    return rad * 180 / Math.PI
  }

  static isFinite(value: number): boolean {
    return Number.isFinite(value)
  }

  static calculateEffectiveSpec(
    baseSpec: MotorcycleSpec,
    tuning: TuningSetup
  ): MotorcycleSpec {
    const result = { ...baseSpec }

    const suspensionFactor = 1 + (tuning.suspension.hardness - 0.5) * 0.1
    result.maxLeanAngle = baseSpec.maxLeanAngle * suspensionFactor
    result.leanSpeed = baseSpec.leanSpeed * (1 + (tuning.suspension.damping - 0.5) * 0.15)

    const compoundMultipliers: Record<string, number> = {
      soft: 1.15,
      medium: 1.0,
      hard: 0.9,
    }
    const tireFactor = compoundMultipliers[tuning.tires.compound]
    const pressureFactor = 1 - Math.abs(tuning.tires.pressure - 0.5) * 0.15
    result.grip = baseSpec.grip * tireFactor * pressureFactor

    result.acceleration = baseSpec.acceleration * (0.7 + tuning.gearRatio.finalDrive * 0.6)
    result.maxSpeed = baseSpec.maxSpeed * (1.3 - tuning.gearRatio.finalDrive * 0.6)

    return result
  }

  static calculateLeanGripFactor(leanAngle: number, maxLeanAngle: number): number {
    const leanRatio = Math.abs(leanAngle) / maxLeanAngle
    if (leanRatio < 0.7) return 1.0
    if (leanRatio > 1.0) return 0.3
    return 1.0 - (leanRatio - 0.7) * 2.33
  }

  static calculateTireLoadTransfer(
    acceleration: number,
    braking: number,
    weight: number,
    wheelbase: number,
    cogHeight: number
  ): { front: number; rear: number } {
    const totalLoad = weight * GAME_CONSTANTS.GRAVITY
    const longitudinalAccel = (acceleration - braking) * 0.278
    const loadTransfer = (weight * longitudinalAccel * cogHeight) / wheelbase
    return {
      front: totalLoad / 2 + loadTransfer,
      rear: totalLoad / 2 - loadTransfer,
    }
  }

  static calculateWheelieAngle(
    acceleration: number,
    wheelieResistance: number,
    currentAngle: number,
    deltaTime: number
  ): number {
    const wheelieForce = acceleration * (1 - wheelieResistance) * 0.002
    const damping = currentAngle * 0.95
    let newAngle = currentAngle + (wheelieForce - damping) * deltaTime * 60
    return this.clamp(newAngle, 0, 25 * (1 - wheelieResistance))
  }

  static calculateStoppieAngle(
    brakeForce: number,
    stoppieResistance: number,
    currentAngle: number,
    deltaTime: number
  ): number {
    const stoppieForce = brakeForce * (1 - stoppieResistance) * 0.0015
    const damping = currentAngle * 0.95
    let newAngle = currentAngle + (stoppieForce - damping) * deltaTime * 60
    return this.clamp(newAngle, 0, 20 * (1 - stoppieResistance))
  }

  static calculateMaxSpeed(
    leanAngle: number,
    maxLeanAngle: number,
    baseMaxSpeed: number,
    curvature: number
  ): number {
    const leanFactor = Math.cos(this.degToRad(leanAngle))
    const optimalLean = maxLeanAngle * 0.85
    const efficiency = Math.max(0.3, 1 - Math.abs(Math.abs(leanAngle) - optimalLean) / maxLeanAngle)
    const curvatureFactor = Math.max(0.2, 1 - Math.abs(curvature) * 3)
    return baseMaxSpeed * leanFactor * efficiency * curvatureFactor
  }

  static calculateAcceleration(
    rpm: number,
    gear: number,
    powerCurve: number[],
    baseAcceleration: number,
    isAccelerating: boolean
  ): number {
    if (!isAccelerating) return 0
    const rpmIndex = Math.floor(rpm / 1500)
    const index = this.clamp(rpmIndex, 0, powerCurve.length - 1)
    const powerMultiplier = powerCurve[index] || 0.5
    const gearMultiplier = Math.max(0.3, 1 - gear * 0.1)
    return baseAcceleration * powerMultiplier * gearMultiplier
  }

  static calculateFriction(
    speed: number,
    isOffTrack: boolean,
    gripLevel: number,
    leanAngle: number,
    maxLeanAngle: number
  ): number {
    const baseFriction = isOffTrack ? GAME_CONSTANTS.OFF_TRACK_FRICTION : GAME_CONSTANTS.FRICTION
    const gripFactor = 0.8 + gripLevel * 0.2
    const speedFactor = 1 - (speed / 400) * 0.1
    const leanGripFactor = this.calculateLeanGripFactor(leanAngle, maxLeanAngle)
    return baseFriction * gripFactor * speedFactor * leanGripFactor
  }

  static calculateTurnRadius(leanAngle: number): number {
    const leanRad = this.degToRad(Math.abs(leanAngle))
    if (leanRad < 0.01) return Infinity
    return GAME_CONSTANTS.GRAVITY / Math.tan(leanRad) * 10
  }

  static distance(x1: number, y1: number, x2: number, y2: number): number {
    return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2)
  }

  static normalizeAngle(angle: number): number {
    while (angle > Math.PI) angle -= Math.PI * 2
    while (angle < -Math.PI) angle += Math.PI * 2
    return angle
  }

  static lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t
  }

  static clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value))
  }

  static calculateSlipAngle(
    speed: number,
    leanAngle: number,
    turnRate: number,
    curvature: number
  ): number {
    const idealTurnRate = curvature * speed * 0.1
    return this.normalizeAngle(turnRate - idealTurnRate)
  }

  static isSliding(
    slipAngle: number,
    speed: number,
    grip: number
  ): boolean {
    const slipThreshold = 0.3 / grip
    return Math.abs(slipAngle) > slipThreshold && speed > 50
  }

  static isSpinning(
    rearLoad: number,
    acceleration: number,
    grip: number,
    speed: number
  ): boolean {
    if (speed < 30) return false
    const maxTraction = rearLoad * grip * 0.01
    return acceleration > maxTraction * 1.2
  }
}
