import { GAME_CONSTANTS } from '@/data/constants'

export class Physics {
  static degToRad(deg: number): number {
    return deg * Math.PI / 180
  }

  static radToDeg(rad: number): number {
    return rad * 180 / Math.PI
  }

  static calculateMaxSpeed(leanAngle: number): number {
    const leanFactor = Math.cos(this.degToRad(leanAngle))
    const optimalLean = GAME_CONSTANTS.MAX_LEAN_ANGLE * GAME_CONSTANTS.OPTIMAL_LEAN_FACTOR
    const efficiency = Math.max(0.3, 1 - Math.abs(leanAngle - optimalLean) / GAME_CONSTANTS.MAX_LEAN_ANGLE)
    return GAME_CONSTANTS.MAX_SPEED * leanFactor * efficiency
  }

  static calculateSpeedReduction(leanAngle: number, curvature: number): number {
    const leanFactor = Math.cos(this.degToRad(Math.abs(leanAngle)))
    const curvatureFactor = Math.max(0.3, 1 - Math.abs(curvature) * 2)
    return leanFactor * curvatureFactor
  }

  static calculateFriction(speed: number, isOffTrack: boolean): number {
    const baseFriction = isOffTrack ? GAME_CONSTANTS.OFF_TRACK_FRICTION : GAME_CONSTANTS.FRICTION
    const speedFactor = 1 - (speed / GAME_CONSTANTS.MAX_SPEED) * 0.1
    return baseFriction * speedFactor
  }

  static calculateTurnRadius(leanAngle: number): number {
    const leanRad = this.degToRad(Math.abs(leanAngle))
    if (leanRad < 0.01) return Infinity
    return 9.8 / Math.tan(leanRad) * 10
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

  static isFinite(value: number): boolean {
    return Number.isFinite(value)
  }
}
