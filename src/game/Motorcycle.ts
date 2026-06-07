import type { InputState, MotorcycleState, MotorcycleSpec, TuningSetup } from '@/data/constants'
import { GAME_CONSTANTS } from '@/data/constants'
import { DEFAULT_TUNING, MOTORCYCLES, getMotorcycleById } from '@/data/motorcycles'
import { Physics } from './Physics'
import type { Track } from './Track'

const GEAR_RATIOS = [2.6, 1.9, 1.5, 1.25, 1.1, 1.0]
const RPM_IDLE = 1000
const RPM_REDLINE = 10500
const RPM_SHIFT_UP = 9000
const RPM_SHIFT_DOWN = 3000
const MAX_GEAR = 6

export class Motorcycle {
  state: MotorcycleState
  private track: Track
  private lastLapDistance = 0
  private lapStartTime = 0
  private collisionCooldown = 0
  private specId: string
  private tuning: TuningSetup
  private baseSpec: MotorcycleSpec
  private effectiveSpec: MotorcycleSpec

  constructor(
    x: number,
    y: number,
    angle: number,
    color: string,
    name: string,
    isPlayer: boolean,
    track: Track,
    specId: string = 'sport-r1',
    tuning: TuningSetup = DEFAULT_TUNING
  ) {
    this.track = track
    this.specId = specId
    this.tuning = { ...tuning }

    const foundSpec = getMotorcycleById(specId)
    this.baseSpec = foundSpec || MOTORCYCLES[0]
    this.effectiveSpec = Physics.calculateEffectiveSpec(this.baseSpec, this.tuning)

    const totalLoad = this.effectiveSpec.weight * GAME_CONSTANTS.GRAVITY

    this.state = {
      id: Math.random().toString(36).substr(2, 9),
      x,
      y,
      angle,
      speed: 0,
      leanAngle: 0,
      pitchAngle: 0,
      wheelieAngle: 0,
      stoppieAngle: 0,
      frontTireGrip: this.effectiveSpec.grip,
      rearTireGrip: this.effectiveSpec.grip,
      frontWheelLoad: totalLoad / 2,
      rearWheelLoad: totalLoad / 2,
      isSpinning: false,
      isSliding: false,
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
      specId: this.specId,
      tuning: { ...this.tuning },
      rpm: RPM_IDLE,
      gear: 1,
    }
  }

  update(input: InputState, deltaTime: number, currentTime: number): { penalty: number; collision: boolean } {
    let penalty = 0
    let collision = false

    this.updateRPMAndGear(input, deltaTime)

    const accelForce = input.accelerate
      ? Physics.calculateAcceleration(
          this.state.rpm,
          this.state.gear,
          this.effectiveSpec.powerCurve,
          this.effectiveSpec.acceleration,
          true
        )
      : 0
    const brakeForce = input.brake ? this.effectiveSpec.brakeForce : 0

    this.updateTireLoads(accelForce, brakeForce, deltaTime)

    this.updateWheelieAndStoppie(accelForce, brakeForce, deltaTime)

    this.updateLeanAngle(input, deltaTime)
    this.updateSpeed(input, deltaTime, accelForce, brakeForce)
    this.detectSlipAndSpin(input, deltaTime, accelForce)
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

  private updateRPMAndGear(input: InputState, deltaTime: number): void {
    const gearRatio = GEAR_RATIOS[this.state.gear - 1] || 1.0
    const speedKmh = this.state.speed

    const targetRPMFromSpeed = speedKmh * gearRatio * 30 + RPM_IDLE

    if (input.accelerate && speedKmh > 5) {
      this.state.rpm = Physics.lerp(this.state.rpm, targetRPMFromSpeed + 500, deltaTime * 5)
    } else if (input.brake) {
      this.state.rpm = Physics.lerp(this.state.rpm, Math.max(RPM_IDLE, targetRPMFromSpeed - 1000), deltaTime * 8)
    } else {
      this.state.rpm = Physics.lerp(this.state.rpm, Math.max(RPM_IDLE, targetRPMFromSpeed), deltaTime * 3)
    }

    this.state.rpm = Physics.clamp(this.state.rpm, RPM_IDLE, RPM_REDLINE)

    if (this.state.rpm > RPM_SHIFT_UP && this.state.gear < MAX_GEAR) {
      this.state.gear++
      this.state.rpm = RPM_SHIFT_DOWN + 1000
    } else if (this.state.rpm < RPM_SHIFT_DOWN && this.state.gear > 1) {
      this.state.gear--
      this.state.rpm = RPM_SHIFT_UP - 1000
    }
  }

  private updateTireLoads(accelForce: number, brakeForce: number, deltaTime: number): void {
    const loads = Physics.calculateTireLoadTransfer(
      accelForce,
      brakeForce,
      this.effectiveSpec.weight,
      GAME_CONSTANTS.WHEELBASE,
      GAME_CONSTANTS.CENTER_OF_GRAVITY_HEIGHT
    )

    this.state.frontWheelLoad = Physics.lerp(this.state.frontWheelLoad, loads.front, deltaTime * 10)
    this.state.rearWheelLoad = Physics.lerp(this.state.rearWheelLoad, loads.rear, deltaTime * 10)

    const frontLoadRatio = this.state.frontWheelLoad / (this.effectiveSpec.weight * GAME_CONSTANTS.GRAVITY)
    const rearLoadRatio = this.state.rearWheelLoad / (this.effectiveSpec.weight * GAME_CONSTANTS.GRAVITY)

    this.state.frontTireGrip = this.effectiveSpec.grip * Physics.clamp(frontLoadRatio * 1.5, 0.5, 1.5)
    this.state.rearTireGrip = this.effectiveSpec.grip * Physics.clamp(rearLoadRatio * 1.5, 0.5, 1.5)
  }

  private updateWheelieAndStoppie(accelForce: number, brakeForce: number, deltaTime: number): void {
    this.state.wheelieAngle = Physics.calculateWheelieAngle(
      accelForce,
      this.effectiveSpec.wheelieResistance,
      this.state.wheelieAngle,
      deltaTime
    )

    this.state.stoppieAngle = Physics.calculateStoppieAngle(
      brakeForce,
      this.effectiveSpec.stoppieResistance,
      this.state.stoppieAngle,
      deltaTime
    )

    this.state.pitchAngle = this.state.wheelieAngle - this.state.stoppieAngle
  }

  private updateLeanAngle(input: InputState, deltaTime: number): void {
    let targetLean = 0
    if (input.leanLeft) targetLean -= this.effectiveSpec.maxLeanAngle
    if (input.leanRight) targetLean += this.effectiveSpec.maxLeanAngle

    const leanSpeed = this.effectiveSpec.leanSpeed * deltaTime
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

  private updateSpeed(
    input: InputState,
    deltaTime: number,
    accelForce: number,
    brakeForce: number
  ): void {
    const curvature = this.track.getCurvatureAt(this.state.distanceAlongTrack)
    const maxSpeed = Physics.calculateMaxSpeed(
      Math.abs(this.state.leanAngle),
      this.effectiveSpec.maxLeanAngle,
      this.effectiveSpec.maxSpeed,
      curvature
    )

    let effectiveAccel = accelForce * deltaTime
    if (this.state.isSpinning) {
      effectiveAccel *= 0.3
    }
    if (this.state.wheelieAngle > 10) {
      effectiveAccel *= 0.5
    }
    this.state.speed = Math.min(this.state.speed + effectiveAccel, maxSpeed)

    if (input.brake) {
      let effectiveBrake = brakeForce * deltaTime
      if (this.state.stoppieAngle > 8) {
        effectiveBrake *= 0.6
      }
      this.state.speed = Math.max(0, this.state.speed - effectiveBrake)
    }

    const avgGrip = (this.state.frontTireGrip + this.state.rearTireGrip) / 2
    const friction = Physics.calculateFriction(
      this.state.speed,
      !this.state.isOnTrack,
      avgGrip,
      this.state.leanAngle,
      this.effectiveSpec.maxLeanAngle
    )
    this.state.speed *= Math.pow(friction, deltaTime * 60)

    if (this.state.isSliding) {
      this.state.speed *= Math.pow(0.97, deltaTime * 60)
    }

    if (!input.accelerate && !input.brake) {
      this.state.speed *= Math.pow(0.99, deltaTime * 60)
    }
  }

  private detectSlipAndSpin(input: InputState, deltaTime: number, accelForce: number): void {
    const speedPixels = this.state.speed * 0.1
    const turnRadius = Physics.calculateTurnRadius(this.state.leanAngle)
    let turnRate = 0
    if (Physics.isFinite(turnRadius) && turnRadius > 0) {
      turnRate = (speedPixels / turnRadius) * Math.sign(this.state.leanAngle)
    }

    const curvature = this.track.getCurvatureAt(this.state.distanceAlongTrack)
    const slipAngle = Physics.calculateSlipAngle(
      this.state.speed,
      this.state.leanAngle,
      turnRate,
      curvature
    )

    const avgGrip = (this.state.frontTireGrip + this.state.rearTireGrip) / 2
    this.state.isSliding = Physics.isSliding(slipAngle, this.state.speed, avgGrip)

    this.state.isSpinning = Physics.isSpinning(
      this.state.rearWheelLoad,
      accelForce,
      this.state.rearTireGrip,
      this.state.speed
    )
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

    const driftFactor = this.state.isSliding
      ? Math.abs(leanRad) * 0.6
      : Math.abs(leanRad) * 0.3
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
    const speedFactor = Physics.clamp(this.state.speed / this.effectiveSpec.maxSpeed, 0.3, 1.0)
    const optimalLean = -curvature * 300 * speedFactor
    return Physics.clamp(optimalLean, -this.effectiveSpec.maxLeanAngle, this.effectiveSpec.maxLeanAngle)
  }

  reset(x: number, y: number, angle: number): void {
    const totalLoad = this.effectiveSpec.weight * GAME_CONSTANTS.GRAVITY

    this.state.x = x
    this.state.y = y
    this.state.angle = angle
    this.state.speed = 0
    this.state.leanAngle = 0
    this.state.pitchAngle = 0
    this.state.wheelieAngle = 0
    this.state.stoppieAngle = 0
    this.state.frontTireGrip = this.effectiveSpec.grip
    this.state.rearTireGrip = this.effectiveSpec.grip
    this.state.frontWheelLoad = totalLoad / 2
    this.state.rearWheelLoad = totalLoad / 2
    this.state.isSpinning = false
    this.state.isSliding = false
    this.state.lap = 1
    this.state.lapTimes = []
    this.state.totalTime = 0
    this.state.bestLapTime = Infinity
    this.state.distanceAlongTrack = 0
    this.state.isOnTrack = true
    this.state.isColliding = false
    this.state.rpm = RPM_IDLE
    this.state.gear = 1
    this.lastLapDistance = 0
    this.lapStartTime = 0
    this.collisionCooldown = 0
  }

  setLapStartTime(time: number): void {
    this.lapStartTime = time
  }
}
