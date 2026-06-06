import type { InputState, MotorcycleState } from '@/data/constants'
import { GAME_CONSTANTS } from '@/data/constants'
import { Physics } from './Physics'
import type { Track } from './Track'

export class Motorcycle {
  state: MotorcycleState
  private track: Track
  private lastLapDistance = 0
  private lapStartTime = 0
  private collisionCooldown = 0

  constructor(
    x: number,
    y: number,
    angle: number,
    color: string,
    name: string,
    isPlayer: boolean,
    track: Track
  ) {
    this.track = track
    this.state = {
      id: Math.random().toString(36).substr(2, 9),
      x,
      y,
      angle,
      speed: 0,
      leanAngle: 0,
      color,
      isPlayer,
      isOnTrack: true,
      isColliding: false,
      distanceAlongTrack: 0,
      lap: 1,
      lapTimes: [],
      totalTime: 0,
      bestLapTime: Infinity,
      name,
    }
  }

  update(input: InputState, deltaTime: number, currentTime: number): { penalty: number; collision: boolean } {
    let penalty = 0
    let collision = false

    this.updateLeanAngle(input, deltaTime)
    this.updateSpeed(input, deltaTime)
    this.updatePosition(deltaTime)

    const trackCheck = this.track.isOnTrack(this.state.x, this.state.y)
    this.state.isOnTrack = trackCheck.onTrack

    if (!this.state.isOnTrack) {
      penalty += GAME_CONSTANTS.OFF_TRACK_PENALTY * deltaTime
      this.state.speed *= 0.95
    }

    this.collisionCooldown = Math.max(0, this.collisionCooldown - deltaTime)
    if (Math.abs(trackCheck.distance) > 20 && this.collisionCooldown <= 0) {
      this.state.isColliding = true
      penalty += GAME_CONSTANTS.COLLISION_PENALTY
      collision = true
      this.collisionCooldown = 1
      this.state.speed *= 0.7
      this.pushBackToTrack(trackCheck.lateralOffset)
    } else {
      this.state.isColliding = false
    }

    this.state.distanceAlongTrack = this.track.getDistanceAlongTrack(this.state.x, this.state.y)

    const lapCompleted = this.checkLapCompletion()
    if (lapCompleted && currentTime > 0) {
      const lapTime = currentTime - this.lapStartTime
      this.state.lapTimes.push(lapTime)
      this.state.bestLapTime = Math.min(this.state.bestLapTime, lapTime)
      this.state.lap++
      this.lapStartTime = currentTime
    }

    if (this.state.lap === 1 && this.state.lapTimes.length === 0 && this.lapStartTime === 0) {
      this.lapStartTime = currentTime
    }

    this.state.totalTime = currentTime + penalty

    return { penalty, collision }
  }

  private updateLeanAngle(input: InputState, deltaTime: number): void {
    let targetLean = 0
    if (input.leanLeft) targetLean -= GAME_CONSTANTS.MAX_LEAN_ANGLE
    if (input.leanRight) targetLean += GAME_CONSTANTS.MAX_LEAN_ANGLE

    const leanSpeed = GAME_CONSTANTS.LEAN_SPEED * deltaTime
    if (targetLean > this.state.leanAngle) {
      this.state.leanAngle = Math.min(this.state.leanAngle + leanSpeed, targetLean)
    } else if (targetLean < this.state.leanAngle) {
      this.state.leanAngle = Math.max(this.state.leanAngle - leanSpeed, targetLean)
    } else {
      const returnSpeed = leanSpeed * 2
      if (this.state.leanAngle > 0) {
        this.state.leanAngle = Math.max(0, this.state.leanAngle - returnSpeed)
      } else if (this.state.leanAngle < 0) {
        this.state.leanAngle = Math.min(0, this.state.leanAngle + returnSpeed)
      }
    }
  }

  private updateSpeed(input: InputState, deltaTime: number): void {
    const maxSpeed = Physics.calculateMaxSpeed(Math.abs(this.state.leanAngle))
    const curvature = this.track.getCurvatureAt(this.state.distanceAlongTrack)
    const speedReduction = Physics.calculateSpeedReduction(this.state.leanAngle, curvature)
    const effectiveMaxSpeed = maxSpeed * speedReduction

    if (input.accelerate) {
      const acceleration = GAME_CONSTANTS.ACCELERATION * deltaTime
      this.state.speed = Math.min(this.state.speed + acceleration, effectiveMaxSpeed)
    }

    if (input.brake) {
      const brakeForce = GAME_CONSTANTS.BRAKE_FORCE * deltaTime
      this.state.speed = Math.max(0, this.state.speed - brakeForce)
    }

    const friction = Physics.calculateFriction(this.state.speed, !this.state.isOnTrack)
    this.state.speed *= Math.pow(friction, deltaTime * 60)

    if (!input.accelerate && !input.brake) {
      this.state.speed *= Math.pow(0.99, deltaTime * 60)
    }
  }

  private updatePosition(deltaTime: number): void {
    const speedPixels = this.state.speed * 0.1
    const leanRad = Physics.degToRad(this.state.leanAngle)
    const trackAngle = this.track.getAngleAt(this.state.distanceAlongTrack)

    const turnRadius = Physics.calculateTurnRadius(this.state.leanAngle)
    let turnRate = 0
    if (Physics.isFinite(turnRadius) && turnRadius > 0) {
      turnRate = (speedPixels / turnRadius) * Math.sign(this.state.leanAngle)
    }

    const targetAngle = trackAngle + turnRate * deltaTime * 30
    this.state.angle = Physics.lerp(this.state.angle, targetAngle, deltaTime * 8)

    const moveX = Math.cos(this.state.angle) * speedPixels * deltaTime * 60
    const moveY = Math.sin(this.state.angle) * speedPixels * deltaTime * 60

    const driftFactor = Math.abs(leanRad) * 0.3
    const perpX = -Math.sin(this.state.angle) * driftFactor * speedPixels * deltaTime * 60
    const perpY = Math.cos(this.state.angle) * driftFactor * speedPixels * deltaTime * 60

    this.state.x += moveX + perpX * Math.sign(this.state.leanAngle)
    this.state.y += moveY + perpY * Math.sign(this.state.leanAngle)
  }

  private pushBackToTrack(lateralOffset: number): void {
    const angle = this.track.getAngleAt(this.state.distanceAlongTrack)
    const perpX = -Math.sin(angle)
    const perpY = Math.cos(angle)
    const pushBack = lateralOffset * 0.3
    this.state.x -= perpX * pushBack
    this.state.y -= perpY * pushBack
  }

  private checkLapCompletion(): boolean {
    const totalLength = this.track.getTotalLength()
    const currentDistance = this.state.distanceAlongTrack

    if (this.lastLapDistance > totalLength * 0.9 && currentDistance < totalLength * 0.1) {
      this.lastLapDistance = currentDistance
      return true
    }

    this.lastLapDistance = currentDistance
    return false
  }

  getOptimalLeanAngle(): number {
    const curvature = this.track.getCurvatureAt(this.state.distanceAlongTrack)
    const optimalLean = -curvature * 300
    return Physics.clamp(optimalLean, -GAME_CONSTANTS.MAX_LEAN_ANGLE, GAME_CONSTANTS.MAX_LEAN_ANGLE)
  }

  reset(x: number, y: number, angle: number): void {
    this.state.x = x
    this.state.y = y
    this.state.angle = angle
    this.state.speed = 0
    this.state.leanAngle = 0
    this.state.lap = 1
    this.state.lapTimes = []
    this.state.totalTime = 0
    this.state.bestLapTime = Infinity
    this.state.distanceAlongTrack = 0
    this.state.isOnTrack = true
    this.state.isColliding = false
    this.lastLapDistance = 0
    this.lapStartTime = 0
    this.collisionCooldown = 0
  }

  setLapStartTime(time: number): void {
    this.lapStartTime = time
  }
}
