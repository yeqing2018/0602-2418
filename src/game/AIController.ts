import type { InputState, MotorcycleState } from '@/data/constants'
import { GAME_CONSTANTS } from '@/data/constants'
import { Physics } from './Physics'
import type { Track } from './Track'
import type { Motorcycle } from './Motorcycle'

export class AIController {
  private motorcycle: Motorcycle
  private track: Track
  private skillLevel: number
  private reactionTime: number
  private aggression: number
  private lookAheadDistance: number

  constructor(motorcycle: Motorcycle, track: Track, skillLevel: number = 0.8) {
    this.motorcycle = motorcycle
    this.track = track
    this.skillLevel = Physics.clamp(skillLevel, 0.5, 0.98)
    this.reactionTime = 0.1 + (1 - skillLevel) * 0.2
    this.aggression = 0.3 + skillLevel * 0.5
    this.lookAheadDistance = 150 + skillLevel * 100
  }

  update(opponents: MotorcycleState[], deltaTime: number): InputState {
    const state = this.motorcycle.state
    const currentDistance = state.distanceAlongTrack

    const lookAheadPoint = this.track.getPointAt(currentDistance + this.lookAheadDistance)
    const trackAngle = lookAheadPoint.angle || 0
    const curvature = lookAheadPoint.curvature || 0

    const targetPoint = this.calculateTargetPoint(currentDistance, opponents)
    const targetAngle = Math.atan2(
      targetPoint.y - state.y,
      targetPoint.x - state.x
    )

    const angleDiff = Physics.normalizeAngle(targetAngle - state.angle)

    const input: InputState = {
      accelerate: true,
      brake: false,
      leanLeft: false,
      leanRight: false,
    }

    if (angleDiff < -0.05) {
      input.leanLeft = true
    } else if (angleDiff > 0.05) {
      input.leanRight = true
    }

    const optimalLean = this.motorcycle.getOptimalLeanAngle()
    const leanError = Math.abs(state.leanAngle - optimalLean)
    const speedFactor = state.speed / GAME_CONSTANTS.MAX_SPEED
    const curvatureRisk = Math.abs(curvature) * speedFactor * 10

    if (curvatureRisk > 0.8 || leanError > 15) {
      input.brake = true
      input.accelerate = false
    } else if (curvatureRisk > 0.5 || speedFactor > 0.9) {
      input.accelerate = Math.random() < this.skillLevel * 0.8
    }

    this.handleOvertaking(opponents, input, deltaTime)

    return input
  }

  private calculateTargetPoint(currentDistance: number, opponents: MotorcycleState[]): { x: number; y: number } {
    const lookAhead = this.lookAheadDistance * (0.8 + this.skillLevel * 0.4)
    const point = this.track.getPointAt(currentDistance + lookAhead)
    const angle = point.angle || 0

    let lateralOffset = 0
    const curvature = this.track.getCurvatureAt(currentDistance + lookAhead * 0.5)
    lateralOffset = -curvature * 500 * this.skillLevel
    lateralOffset = Physics.clamp(lateralOffset, -point.width * 0.35, point.width * 0.35)

    for (const opponent of opponents) {
      if (opponent.id === this.motorcycle.state.id) continue

      const distDiff = opponent.distanceAlongTrack - currentDistance
      if (distDiff > 0 && distDiff < 200) {
        const oppTrackPos = this.track.getPointAt(opponent.distanceAlongTrack)
        const oppAngle = oppTrackPos.angle || 0
        const oppPerpX = -Math.sin(oppAngle)
        const oppPerpY = Math.cos(oppAngle)

        const oppLateral = (opponent.x - oppTrackPos.x) * oppPerpX + (opponent.y - oppTrackPos.y) * oppPerpY

        if (Math.abs(oppLateral - lateralOffset) < 30) {
          if (this.aggression > 0.6) {
            lateralOffset = oppLateral > 0 ? -point.width * 0.3 : point.width * 0.3
          } else {
            lateralOffset = oppLateral + (oppLateral > 0 ? 40 : -40)
          }
        }
      }
    }

    const perpX = -Math.sin(angle)
    const perpY = Math.cos(angle)

    return {
      x: point.x + perpX * lateralOffset,
      y: point.y + perpY * lateralOffset,
    }
  }

  private handleOvertaking(opponents: MotorcycleState[], input: InputState, deltaTime: number): void {
    const state = this.motorcycle.state

    for (const opponent of opponents) {
      if (opponent.id === state.id) continue

      const distDiff = opponent.distanceAlongTrack - state.distanceAlongTrack
      const absDistDiff = Math.abs(distDiff)

      if (absDistDiff < 50 && absDistDiff > -50) {
        const angleDiff = Math.abs(Physics.normalizeAngle(opponent.angle - state.angle))
        if (angleDiff < 0.3) {
          const perpX = -Math.sin(state.angle)
          const perpY = Math.cos(state.angle)
          const myLateral = state.x * perpX + state.y * perpY
          const oppLateral = opponent.x * perpX + opponent.y * perpY
          const lateralDiff = oppLateral - myLateral

          if (Math.abs(lateralDiff) < 25) {
            if (distDiff > 0 && state.speed > opponent.speed) {
              if (lateralDiff > 0) {
                input.leanLeft = true
                input.leanRight = false
              } else {
                input.leanRight = true
                input.leanLeft = false
              }
            } else if (Math.random() < deltaTime * 2) {
              if (lateralDiff > 0) {
                input.leanRight = true
                input.leanLeft = false
              } else {
                input.leanLeft = true
                input.leanRight = false
              }
            }
          }
        }
      }
    }
  }

  getSkillLevel(): number {
    return this.skillLevel
  }
}
