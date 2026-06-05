import type { CameraState, MotorcycleState } from '@/data/constants'
import { GAME_CONSTANTS } from '@/data/constants'
import { Physics } from './Physics'

export class Camera {
  state: CameraState = {
    x: 0,
    y: 0,
    angle: 0,
    scale: 1,
    shake: 0,
    shakeX: 0,
    shakeY: 0,
  }

  private targetX = 0
  private targetY = 0
  private targetAngle = 0
  private targetScale = 1

  follow(motorcycle: MotorcycleState, deltaTime: number): void {
    const speedFactor = motorcycle.speed / GAME_CONSTANTS.MAX_SPEED
    const lookAheadDistance = 80 + speedFactor * 100

    this.targetX = motorcycle.x + Math.cos(motorcycle.angle) * lookAheadDistance
    this.targetY = motorcycle.y + Math.sin(motorcycle.angle) * lookAheadDistance

    const leanOffset = Physics.degToRad(motorcycle.leanAngle) * 30
    this.targetX += Math.cos(motorcycle.angle + Math.PI / 2) * leanOffset
    this.targetY += Math.sin(motorcycle.angle + Math.PI / 2) * leanOffset

    this.targetAngle = -motorcycle.angle - Math.PI / 2
    this.targetScale = 1 - speedFactor * 0.2

    const smoothness = 1 - Math.exp(-deltaTime * 5)
    this.state.x = Physics.lerp(this.state.x, this.targetX, smoothness)
    this.state.y = Physics.lerp(this.state.y, this.targetY, smoothness)
    this.state.angle = Physics.lerp(this.state.angle, this.targetAngle, smoothness)
    this.state.scale = Physics.lerp(this.state.scale, this.targetScale, smoothness * 0.5)

    this.updateShake(deltaTime)
  }

  addShake(intensity: number): void {
    this.state.shake = Math.min(this.state.shake + intensity, 20)
  }

  private updateShake(deltaTime: number): void {
    if (this.state.shake > 0.1) {
      this.state.shakeX = (Math.random() - 0.5) * this.state.shake
      this.state.shakeY = (Math.random() - 0.5) * this.state.shake
      this.state.shake *= Math.exp(-deltaTime * 8)
    } else {
      this.state.shake = 0
      this.state.shakeX = 0
      this.state.shakeY = 0
    }
  }

  reset(x: number, y: number, angle: number): void {
    this.state.x = x
    this.state.y = y
    this.state.angle = -angle - Math.PI / 2
    this.state.scale = 1
    this.state.shake = 0
    this.targetX = x
    this.targetY = y
    this.targetAngle = this.state.angle
    this.targetScale = 1
  }

  applyTransform(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    ctx.save()
    ctx.translate(width / 2 + this.state.shakeX, height / 2 + this.state.shakeY)
    ctx.scale(this.state.scale, this.state.scale)
    ctx.rotate(this.state.angle)
    ctx.translate(-this.state.x, -this.state.y)
  }

  resetTransform(ctx: CanvasRenderingContext2D): void {
    ctx.restore()
  }
}
