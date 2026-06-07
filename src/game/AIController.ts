import type { RidingStyle, InputState, MotorcycleState, AIOpponentProfile } from '@/data/constants'
import { GAME_CONSTANTS } from '@/data/constants'
import { Physics } from './Physics'
import type { Track } from './Track'
import type { Motorcycle } from './Motorcycle'

interface StyleConfig {
  brakeTiming: number
  cornerSpeedFactor: number
  racingLineAggression: number
  lookAheadMultiplier: number
  overtakeSpeedThreshold: number
  overtakeRiskTolerance: number
  defensiveBlocking: number
  mistakeBaseRate: number
  maxLeanUsage: number
}

const STYLE_CONFIGS: Record<RidingStyle, StyleConfig> = {
  aggressive: {
    brakeTiming: 0.55,
    cornerSpeedFactor: 1.08,
    racingLineAggression: 0.85,
    lookAheadMultiplier: 0.85,
    overtakeSpeedThreshold: 0.02,
    overtakeRiskTolerance: 0.85,
    defensiveBlocking: 0.2,
    mistakeBaseRate: 0.015,
    maxLeanUsage: 0.95,
  },
  smooth: {
    brakeTiming: 0.85,
    cornerSpeedFactor: 0.98,
    racingLineAggression: 0.55,
    lookAheadMultiplier: 1.1,
    overtakeSpeedThreshold: 0.12,
    overtakeRiskTolerance: 0.35,
    defensiveBlocking: 0.3,
    mistakeBaseRate: 0.004,
    maxLeanUsage: 0.82,
  },
  defensive: {
    brakeTiming: 1.0,
    cornerSpeedFactor: 0.88,
    racingLineAggression: 0.3,
    lookAheadMultiplier: 1.25,
    overtakeSpeedThreshold: 0.25,
    overtakeRiskTolerance: 0.1,
    defensiveBlocking: 0.9,
    mistakeBaseRate: 0.003,
    maxLeanUsage: 0.72,
  },
  crazy: {
    brakeTiming: 0.35,
    cornerSpeedFactor: 1.18,
    racingLineAggression: 1.0,
    lookAheadMultiplier: 0.65,
    overtakeSpeedThreshold: -0.1,
    overtakeRiskTolerance: 1.0,
    defensiveBlocking: 0.1,
    mistakeBaseRate: 0.05,
    maxLeanUsage: 1.0,
  },
}

type MistakeType = 'none' | 'suddenBrake' | 'wrongLean' | 'earlyBrake' | 'lateBrake'

export class AIController {
  private motorcycle: Motorcycle
  private track: Track
  private profile: AIOpponentProfile
  private styleConfig: StyleConfig
  private effectiveSkill: number
  private lookAheadDistance: number
  private currentMistake: MistakeType = 'none'
  private mistakeTimer: number = 0
  private mistakeLeanDirection: number = 0

  constructor(
    motorcycle: Motorcycle,
    track: Track,
    profile: AIOpponentProfile
  ) {
    this.motorcycle = motorcycle
    this.track = track
    this.profile = profile
    this.styleConfig = STYLE_CONFIGS[profile.ridingStyle]
    this.effectiveSkill = this.calculateEffectiveSkill()
    this.lookAheadDistance = (120 + this.effectiveSkill * 130) * this.styleConfig.lookAheadMultiplier
  }

  private calculateEffectiveSkill(): number {
    let skill = Physics.clamp(this.profile.skillLevel, 0.5, 0.98)
    const trackId = this.getTrackId()
    if (this.profile.preferredTracks.includes(trackId)) {
      skill = Physics.clamp(skill + 0.08, 0.5, 0.99)
    }
    return skill
  }

  private getTrackId(): string {
    try {
      const trackAny = this.track as any
      if (trackAny.data && trackAny.data.id) {
        return trackAny.data.id
      }
    } catch (e) {
    }
    return ''
  }

  update(opponents: MotorcycleState[], deltaTime: number): InputState {
    this.updateMistakeState(deltaTime)

    const state = this.motorcycle.state
    const currentDistance = state.distanceAlongTrack

    const lookAheadPoint = this.track.getPointAt(currentDistance + this.lookAheadDistance)
    const curvature = lookAheadPoint.curvature || 0

    const targetPoint = this.calculateTargetPoint(currentDistance, opponents)
    const targetAngle = Math.atan2(
      targetPoint.y - state.y,
      targetPoint.x - state.x
    )

    let angleDiff = Physics.normalizeAngle(targetAngle - state.angle)

    const input: InputState = {
      accelerate: true,
      brake: false,
      leanLeft: false,
      leanRight: false,
    }

    this.applyMistakeToAngle(angleDiff, input)

    if (angleDiff < -0.05) {
      input.leanLeft = true
    } else if (angleDiff > 0.05) {
      input.leanRight = true
    }

    const optimalLean = this.motorcycle.getOptimalLeanAngle()
    const maxAllowedLean = optimalLean * this.styleConfig.maxLeanUsage

    this.calculateBrakingAndThrottle(
      input,
      curvature,
      state.speed,
      state.leanAngle,
      maxAllowedLean,
      currentDistance
    )

    this.handleOvertaking(opponents, input, deltaTime, currentDistance)

    this.applyMistakeToInput(input)

    return input
  }

  private updateMistakeState(deltaTime: number): void {
    if (this.mistakeTimer > 0) {
      this.mistakeTimer -= deltaTime
      if (this.mistakeTimer <= 0) {
        this.currentMistake = 'none'
      }
      return
    }

    const mistakeChance = this.styleConfig.mistakeBaseRate * (1 - this.profile.consistency) * deltaTime * 60
    if (Math.random() < mistakeChance) {
      this.triggerRandomMistake()
    }
  }

  private triggerRandomMistake(): void {
    const roll = Math.random()
    if (roll < 0.3) {
      this.currentMistake = 'suddenBrake'
      this.mistakeTimer = 0.3 + Math.random() * 0.4
    } else if (roll < 0.55) {
      this.currentMistake = 'wrongLean'
      this.mistakeTimer = 0.2 + Math.random() * 0.3
      this.mistakeLeanDirection = Math.random() > 0.5 ? 1 : -1
    } else if (roll < 0.8) {
      this.currentMistake = 'earlyBrake'
      this.mistakeTimer = 0.4 + Math.random() * 0.5
    } else {
      this.currentMistake = 'lateBrake'
      this.mistakeTimer = 0.3 + Math.random() * 0.4
    }
  }

  private applyMistakeToAngle(angleDiff: number, input: InputState): void {
    if (this.currentMistake === 'wrongLean') {
    }
  }

  private applyMistakeToInput(input: InputState): void {
    switch (this.currentMistake) {
      case 'suddenBrake':
        input.brake = true
        input.accelerate = false
        break
      case 'wrongLean':
        input.leanLeft = this.mistakeLeanDirection < 0
        input.leanRight = this.mistakeLeanDirection > 0
        break
      case 'earlyBrake':
        input.brake = true
        if (Math.random() < 0.5) input.accelerate = false
        break
      case 'lateBrake':
        input.brake = false
        input.accelerate = true
        break
    }
  }

  private calculateBrakingAndThrottle(
    input: InputState,
    curvature: number,
    currentSpeed: number,
    currentLean: number,
    maxAllowedLean: number,
    currentDistance: number
  ): void {
    const speedFactor = currentSpeed / GAME_CONSTANTS.MAX_SPEED
    const absCurvature = Math.abs(curvature)

    const brakeRiskThreshold = 0.55 * this.styleConfig.brakeTiming
    const cautionRiskThreshold = 0.38 * this.styleConfig.brakeTiming

    let curvatureRisk = absCurvature * speedFactor * 12
    let leanError = Math.abs(Math.abs(currentLean) - Math.abs(maxAllowedLean))

    const farAheadCurvature = Math.abs(
      this.track.getCurvatureAt(currentDistance + this.lookAheadDistance * 0.7)
    )
    const approachingCornerRisk = farAheadCurvature * speedFactor * 8 * this.styleConfig.brakeTiming

    const totalRisk = Math.max(curvatureRisk, approachingCornerRisk)

    if (totalRisk > brakeRiskThreshold || leanError > 18) {
      input.brake = true
      input.accelerate = false
    } else if (totalRisk > cautionRiskThreshold) {
      input.accelerate = Math.random() < this.effectiveSkill * this.styleConfig.cornerSpeedFactor
      if (Math.random() < (1 - this.effectiveSkill) * 0.3) {
        input.brake = true
      }
    } else if (speedFactor > 0.92 && this.profile.ridingStyle !== 'crazy') {
      input.accelerate = Math.random() < this.effectiveSkill * 0.7
    }

    if (this.profile.ridingStyle === 'crazy' && Math.random() < 0.08) {
      input.accelerate = true
      input.brake = false
    }
  }

  private calculateTargetPoint(
    currentDistance: number,
    opponents: MotorcycleState[]
  ): { x: number; y: number } {
    const lookAhead = this.lookAheadDistance * (0.75 + this.effectiveSkill * 0.5)
    const point = this.track.getPointAt(currentDistance + lookAhead)
    const angle = point.angle || 0

    let lateralOffset = 0
    const midCurvature = this.track.getCurvatureAt(currentDistance + lookAhead * 0.5)

    const baseOffset = -midCurvature * 480
    const aggressionMultiplier = 0.4 + this.styleConfig.racingLineAggression * 0.6 + this.effectiveSkill * 0.15
    lateralOffset = baseOffset * aggressionMultiplier

    const maxOffset = point.width * (0.28 + this.styleConfig.racingLineAggression * 0.18)
    lateralOffset = Physics.clamp(lateralOffset, -maxOffset, maxOffset)

    lateralOffset = this.adjustForOpponents(lateralOffset, currentDistance, opponents, point, angle)

    lateralOffset = this.applyDefensiveBlocking(lateralOffset, currentDistance, opponents, point, angle)

    const perpX = -Math.sin(angle)
    const perpY = Math.cos(angle)

    return {
      x: point.x + perpX * lateralOffset,
      y: point.y + perpY * lateralOffset,
    }
  }

  private adjustForOpponents(
    lateralOffset: number,
    currentDistance: number,
    opponents: MotorcycleState[],
    point: { width: number },
    trackAngle: number
  ): number {
    let adjusted = lateralOffset

    for (const opponent of opponents) {
      if (opponent.id === this.motorcycle.state.id) continue

      const distDiff = opponent.distanceAlongTrack - currentDistance
      if (distDiff <= -30 || distDiff > 220) continue

      const oppTrackPos = this.track.getPointAt(opponent.distanceAlongTrack)
      const oppAngle = oppTrackPos.angle || 0
      const oppPerpX = -Math.sin(oppAngle)
      const oppPerpY = Math.cos(oppAngle)

      const oppLateral = (opponent.x - oppTrackPos.x) * oppPerpX + (opponent.y - oppTrackPos.y) * oppPerpY

      if (Math.abs(oppLateral - adjusted) >= 35) continue

      const mySpeed = this.motorcycle.state.speed
      const oppSpeed = opponent.speed
      const speedDiff = mySpeed - oppSpeed
      const normalizedSpeedDiff = speedDiff / GAME_CONSTANTS.MAX_SPEED

      if (distDiff > 0) {
        if (normalizedSpeedDiff > this.styleConfig.overtakeSpeedThreshold) {
          const overtakeRoll = Math.random()
          if (overtakeRoll < this.profile.aggression * this.styleConfig.overtakeRiskTolerance) {
            const side = oppLateral > 0 ? -1 : 1
            const wideOffset = point.width * (0.25 + this.styleConfig.overtakeRiskTolerance * 0.15)
            adjusted = side * wideOffset
          } else {
            adjusted = oppLateral + (oppLateral > 0 ? 50 : -50)
          }
        } else {
          adjusted = oppLateral + (oppLateral > 0 ? 45 : -45)
        }
      } else {
        if (this.profile.ridingStyle === 'crazy' && Math.random() < 0.15) {
          adjusted = oppLateral + (Math.random() > 0.5 ? 20 : -20)
        }
      }
    }

    return Physics.clamp(adjusted, -point.width * 0.42, point.width * 0.42)
  }

  private applyDefensiveBlocking(
    lateralOffset: number,
    currentDistance: number,
    opponents: MotorcycleState[],
    point: { width: number },
    trackAngle: number
  ): number {
    if (this.styleConfig.defensiveBlocking < 0.4) return lateralOffset

    for (const opponent of opponents) {
      if (opponent.id === this.motorcycle.state.id) continue

      const distDiff = currentDistance - opponent.distanceAlongTrack
      if (distDiff <= 0 || distDiff > 80) continue

      const mySpeed = this.motorcycle.state.speed
      const oppSpeed = opponent.speed
      if (oppSpeed <= mySpeed * 1.02) continue

      if (Math.random() > this.styleConfig.defensiveBlocking * this.profile.aggression) continue

      const oppTrackPos = this.track.getPointAt(opponent.distanceAlongTrack)
      const oppAngle = oppTrackPos.angle || 0
      const oppPerpX = -Math.sin(oppAngle)
      const oppPerpY = Math.cos(oppAngle)
      const oppLateral = (opponent.x - oppTrackPos.x) * oppPerpX + (opponent.y - oppTrackPos.y) * oppPerpY

      const blockingOffset = Physics.lerp(lateralOffset, oppLateral, 0.7)
      return Physics.clamp(blockingOffset, -point.width * 0.35, point.width * 0.35)
    }

    return lateralOffset
  }

  private handleOvertaking(
    opponents: MotorcycleState[],
    input: InputState,
    deltaTime: number,
    currentDistance: number
  ): void {
    const state = this.motorcycle.state

    for (const opponent of opponents) {
      if (opponent.id === state.id) continue

      const distDiff = opponent.distanceAlongTrack - state.distanceAlongTrack
      const absDistDiff = Math.abs(distDiff)

      if (absDistDiff > 70) continue

      const angleDiff = Math.abs(Physics.normalizeAngle(opponent.angle - state.angle))
      if (angleDiff > 0.4) continue

      const perpX = -Math.sin(state.angle)
      const perpY = Math.cos(state.angle)
      const myLateral = state.x * perpX + state.y * perpY
      const oppLateral = opponent.x * perpX + opponent.y * perpY
      const lateralDiff = oppLateral - myLateral

      if (Math.abs(lateralDiff) > 45) continue

      const speedDiff = state.speed - opponent.speed
      const normalizedSpeedDiff = speedDiff / GAME_CONSTANTS.MAX_SPEED

      if (distDiff > 0 && distDiff < 60) {
        this.executeOvertakeAttempt(
          input,
          lateralDiff,
          normalizedSpeedDiff,
          deltaTime
        )
      } else if (distDiff < 0 && distDiff > -40) {
        this.executeDefensiveManeuver(input, lateralDiff, deltaTime)
      }
    }
  }

  private executeOvertakeAttempt(
    input: InputState,
    lateralDiff: number,
    normalizedSpeedDiff: number,
    deltaTime: number
  ): void {
    const style = this.profile.ridingStyle
    const aggression = this.profile.aggression

    switch (style) {
      case 'aggressive':
        if (normalizedSpeedDiff > -0.02) {
          this.steerToSide(input, lateralDiff, true)
        }
        break

      case 'smooth':
        if (normalizedSpeedDiff > this.styleConfig.overtakeSpeedThreshold) {
          if (Math.random() < 0.6) {
            this.steerToSide(input, lateralDiff, true)
          }
        }
        break

      case 'defensive':
        if (normalizedSpeedDiff > 0.2 && Math.random() < aggression * 0.3) {
          this.steerToSide(input, lateralDiff, true)
        }
        break

      case 'crazy':
        if (Math.random() < 0.7) {
          this.steerToSide(input, lateralDiff, true)
        } else if (Math.random() < 0.4) {
          this.steerToSide(input, lateralDiff, false)
        }
        break
    }
  }

  private executeDefensiveManeuver(
    input: InputState,
    lateralDiff: number,
    deltaTime: number
  ): void {
    const style = this.profile.ridingStyle
    const aggression = this.profile.aggression

    if (style === 'defensive') {
      if (Math.random() < 0.5 * aggression * deltaTime * 60) {
        this.steerToSide(input, lateralDiff, false)
      }
    } else if (style === 'aggressive' || style === 'crazy') {
      if (Math.random() < 0.15 * deltaTime * 60) {
        this.steerToSide(input, lateralDiff, false)
      }
    }
  }

  private steerToSide(
    input: InputState,
    lateralDiff: number,
    overtake: boolean
  ): void {
    let targetSide: number
    if (overtake) {
      targetSide = lateralDiff > 0 ? -1 : 1
    } else {
      targetSide = lateralDiff > 0 ? 1 : -1
    }

    if (targetSide < 0) {
      input.leanLeft = true
      input.leanRight = false
    } else {
      input.leanRight = true
      input.leanLeft = false
    }
  }

  getSkillLevel(): number {
    return this.effectiveSkill
  }

  getProfile(): AIOpponentProfile {
    return this.profile
  }

  getRidingStyle(): RidingStyle {
    return this.profile.ridingStyle
  }
}
