import type { MotorcycleState, TrackData } from '@/data/constants'
import { GAME_CONSTANTS } from '@/data/constants'
import { Physics } from './Physics'
import type { Track } from './Track'
import type { ParticleSystem } from './ParticleSystem'
import type { Camera } from './Camera'

export class Renderer {
  private ctx: CanvasRenderingContext2D
  private width: number
  private height: number
  private offscreenCanvas: HTMLCanvasElement
  private offscreenCtx: CanvasRenderingContext2D

  constructor(canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!
    this.width = canvas.width
    this.height = canvas.height

    this.offscreenCanvas = document.createElement('canvas')
    this.offscreenCanvas.width = this.width
    this.offscreenCanvas.height = this.height
    this.offscreenCtx = this.offscreenCanvas.getContext('2d')!
  }

  private static roundRectPath(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number | number[]
  ): void {
    let radius: number[]
    if (typeof r === 'number') {
      radius = [r, r, r, r]
    } else if (Array.isArray(r)) {
      radius = r.length === 1 ? [r[0], r[0], r[0], r[0]] : r
    } else {
      radius = [0, 0, 0, 0]
    }
    const [tl, tr, br, bl] = radius
    ctx.moveTo(x + tl, y)
    ctx.lineTo(x + w - tr, y)
    ctx.quadraticCurveTo(x + w, y, x + w, y + tr)
    ctx.lineTo(x + w, y + h - br)
    ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h)
    ctx.lineTo(x + bl, y + h)
    ctx.quadraticCurveTo(x, y + h, x, y + h - bl)
    ctx.lineTo(x, y + tl)
    ctx.quadraticCurveTo(x, y, x + tl, y)
  }

  private drawRoundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number | number[]
  ): void {
    try {
      if (typeof (ctx as any).roundRect === 'function') {
        ;(ctx as any).roundRect(x, y, w, h, r)
      } else {
        Renderer.roundRectPath(ctx, x, y, w, h, r)
      }
    } catch (e) {
      Renderer.roundRectPath(ctx, x, y, w, h, r)
    }
  }

  resize(width: number, height: number): void {
    this.width = width
    this.height = height
    this.offscreenCanvas.width = width
    this.offscreenCanvas.height = height
  }

  clear(background: TrackData['background']): void {
    const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height)
    gradient.addColorStop(0, background.skyColor)
    gradient.addColorStop(0.6, background.groundColor)
    gradient.addColorStop(1, background.roadColor)
    this.ctx.fillStyle = gradient
    this.ctx.fillRect(0, 0, this.width, this.height)
  }

  renderTrack(
    track: Track,
    camera: Camera,
    playerDistance: number,
    background: TrackData['background']
  ): void {
    const ctx = this.ctx
    const { left, right } = track.drawRoadEdges(playerDistance)

    ctx.save()

    ctx.fillStyle = background.roadColor
    ctx.beginPath()
    ctx.moveTo(left[0].x, left[0].y)
    for (let i = 1; i < left.length; i++) {
      ctx.lineTo(left[i].x, left[i].y)
    }
    for (let i = right.length - 1; i >= 0; i--) {
      ctx.lineTo(right[i].x, right[i].y)
    }
    ctx.closePath()
    ctx.fill()

    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2
    ctx.setLineDash([20, 20])
    ctx.beginPath()
    for (let i = 0; i < left.length - 1; i++) {
      const midX = (left[i].x + right[i].x) / 2
      const midY = (left[i].y + right[i].y) / 2
      if (i === 0) ctx.moveTo(midX, midY)
      else ctx.lineTo(midX, midY)
    }
    ctx.stroke()
    ctx.setLineDash([])

    ctx.strokeStyle = background.accentColor
    ctx.lineWidth = 4
    ctx.beginPath()
    for (let i = 0; i < left.length; i++) {
      if (i === 0) ctx.moveTo(left[i].x, left[i].y)
      else ctx.lineTo(left[i].x, left[i].y)
    }
    ctx.stroke()

    ctx.beginPath()
    for (let i = 0; i < right.length; i++) {
      if (i === 0) ctx.moveTo(right[i].x, right[i].y)
      else ctx.lineTo(right[i].x, right[i].y)
    }
    ctx.stroke()

    this.drawKerbs(left, right, background)
    this.drawScenery(track, playerDistance, background)

    ctx.restore()
  }

  private drawKerbs(
    left: { x: number; y: number }[],
    right: { x: number; y: number }[],
    background: TrackData['background']
  ): void {
    const ctx = this.ctx
    const kerbSize = 8

    for (let i = 0; i < left.length - 1; i += 2) {
      const color = i % 4 === 0 ? '#ff0000' : '#ffffff'
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(left[i].x, left[i].y, kerbSize, 0, Math.PI * 2)
      ctx.fill()
    }

    for (let i = 0; i < right.length - 1; i += 2) {
      const color = i % 4 === 0 ? '#ff0000' : '#ffffff'
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(right[i].x, right[i].y, kerbSize, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  private drawScenery(track: Track, playerDistance: number, background: TrackData['background']): void {
    const ctx = this.ctx
    const theme = track.getTheme()
    const totalLength = track.getTotalLength()
    const lookAhead = totalLength * 0.3

    for (let d = playerDistance; d < playerDistance + lookAhead; d += 80) {
      const point = track.getPointAt(d)
      const angle = point.angle || 0
      const halfWidth = point.width / 2 + 30
      const perpX = -Math.sin(angle)
      const perpY = Math.cos(angle)

      if (theme === 'city') {
        this.drawBuilding(point.x + perpX * halfWidth, point.y + perpY * halfWidth, angle, background)
        this.drawBuilding(point.x - perpX * halfWidth, point.y - perpY * halfWidth, angle + Math.PI, background)
      } else {
        this.drawTree(point.x + perpX * halfWidth, point.y + perpY * halfWidth, background)
        this.drawTree(point.x - perpX * halfWidth, point.y - perpY * halfWidth, background)
      }
    }
  }

  private drawBuilding(x: number, y: number, angle: number, background: TrackData['background']): void {
    const ctx = this.ctx
    const height = 40 + Math.random() * 60
    const width = 20 + Math.random() * 20

    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)

    ctx.fillStyle = '#1a1f3a'
    ctx.fillRect(-width / 2, -height, width, height)

    ctx.fillStyle = background.accentColor
    const windowRows = Math.floor(height / 15)
    const windowCols = Math.floor(width / 10)
    for (let row = 0; row < windowRows; row++) {
      for (let col = 0; col < windowCols; col++) {
        if (Math.random() > 0.3) {
          ctx.globalAlpha = 0.5 + Math.random() * 0.5
          ctx.fillRect(-width / 2 + 3 + col * 10, -height + 5 + row * 15, 5, 8)
        }
      }
    }

    ctx.restore()
  }

  private drawTree(x: number, y: number, background: TrackData['background']): void {
    const ctx = this.ctx
    const size = 15 + Math.random() * 15

    ctx.fillStyle = '#4a3728'
    ctx.fillRect(x - 3, y - size * 0.3, 6, size * 0.5)

    ctx.fillStyle = '#2d5a3e'
    ctx.beginPath()
    ctx.arc(x, y - size * 0.3, size, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#1d4a2e'
    ctx.beginPath()
    ctx.arc(x + size * 0.3, y - size * 0.5, size * 0.7, 0, Math.PI * 2)
    ctx.fill()
  }

  renderMotorcycle(motorcycle: MotorcycleState, isPlayer: boolean): void {
    const ctx = this.ctx
    const { x, y, angle, leanAngle, color, speed, isColliding, isOnTrack } = motorcycle

    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)

    const leanRad = Physics.degToRad(leanAngle)
    ctx.transform(1, 0, leanRad * 0.5, 1, 0, 0)
    ctx.scale(1, 1 - Math.abs(leanRad) * 0.3)

    if (isColliding) {
      ctx.globalAlpha = 0.5 + Math.random() * 0.5
    }

    const length = GAME_CONSTANTS.MOTORCYCLE_LENGTH
    const width = GAME_CONSTANTS.MOTORCYCLE_WIDTH

    ctx.fillStyle = color
    ctx.beginPath()
    this.drawRoundRect(ctx, -length / 2, -width / 2, length, width, 4)
    ctx.fill()

    ctx.fillStyle = this.darkenColor(color, 30)
    ctx.beginPath()
    this.drawRoundRect(ctx, -length / 2 + 5, -width / 2 + 2, length * 0.4, width - 4, 2)
    ctx.fill()

    ctx.fillStyle = this.darkenColor(color, 50)
    ctx.beginPath()
    this.drawRoundRect(ctx, length / 2 - 15, -width / 2 - 1, 12, width + 2, 2)
    ctx.fill()

    ctx.fillStyle = '#333333'
    ctx.beginPath()
    ctx.arc(-length / 2 + 8, -width / 2 - 3, 5, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(-length / 2 + 8, width / 2 + 3, 5, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(length / 2 - 8, -width / 2 - 3, 5, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(length / 2 - 8, width / 2 + 3, 5, 0, Math.PI * 2)
    ctx.fill()

    if (isPlayer || speed > 50) {
      ctx.fillStyle = '#ffffaa'
      ctx.shadowColor = '#ffff00'
      ctx.shadowBlur = 10
      ctx.beginPath()
      ctx.arc(length / 2 - 2, -3, 3, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(length / 2 - 2, 3, 3, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowBlur = 0
    }

    if (isPlayer && speed > 100) {
      const exhaustGradient = ctx.createRadialGradient(-length / 2, 0, 0, -length / 2, 0, 20)
      exhaustGradient.addColorStop(0, 'rgba(255,150,50,0.8)')
      exhaustGradient.addColorStop(0.5, 'rgba(255,100,50,0.4)')
      exhaustGradient.addColorStop(1, 'rgba(255,50,0,0)')
      ctx.fillStyle = exhaustGradient
      ctx.beginPath()
      ctx.ellipse(-length / 2 - 10 - speed * 0.1, 0, 15 + speed * 0.1, 8, 0, 0, Math.PI * 2)
      ctx.fill()
    }

    if (!isOnTrack) {
      ctx.strokeStyle = '#ff3366'
      ctx.lineWidth = 2
      ctx.beginPath()
      this.drawRoundRect(ctx, -length / 2 - 2, -width / 2 - 2, length + 4, width + 4, 6)
      ctx.stroke()
    }

    ctx.restore()

    if (isPlayer) {
      ctx.save()
      ctx.translate(x, y)
      ctx.fillStyle = color
      ctx.shadowColor = color
      ctx.shadowBlur = 15
      ctx.font = 'bold 12px Orbitron'
      ctx.textAlign = 'center'
      ctx.fillText('玩家', 0, -30)
      ctx.restore()
    }
  }

  applyCameraTransform(camera: Camera, width: number, height: number): void {
    camera.applyTransform(this.ctx, width, height)
  }

  resetCameraTransform(camera: Camera): void {
    camera.resetTransform(this.ctx)
  }

  renderSpeedLines(speed: number, camera: Camera): void {
    if (speed < 150) return

    const ctx = this.ctx
    const intensity = (speed - 150) / 170
    const lineCount = Math.floor(intensity * 30)

    ctx.save()
    this.resetCameraTransform(camera)

    ctx.strokeStyle = `rgba(255,255,255,${intensity * 0.3})`
    ctx.lineWidth = 2

    for (let i = 0; i < lineCount; i++) {
      const edge = Math.random() > 0.5 ? 1 : -1
      const startX = edge > 0 ? this.width - Math.random() * 100 : Math.random() * 100
      const startY = Math.random() * this.height
      const length = 50 + Math.random() * 100 * intensity

      ctx.beginPath()
      ctx.moveTo(startX, startY)
      ctx.lineTo(startX + edge * length, startY + (Math.random() - 0.5) * 20)
      ctx.stroke()
    }

    ctx.restore()
  }

  renderVignette(speed: number): void {
    const ctx = this.ctx
    const intensity = speed / GAME_CONSTANTS.MAX_SPEED * 0.5

    const gradient = ctx.createRadialGradient(
      this.width / 2, this.height / 2, this.width * 0.3,
      this.width / 2, this.height / 2, this.width * 0.7
    )
    gradient.addColorStop(0, 'rgba(0,0,0,0)')
    gradient.addColorStop(1, `rgba(0,0,0,${intensity})`)

    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, this.width, this.height)
  }

  renderCollisionFlash(intensity: number): void {
    if (intensity <= 0) return

    const ctx = this.ctx
    ctx.fillStyle = `rgba(255,0,0,${intensity * 0.3})`
    ctx.fillRect(0, 0, this.width, this.height)
  }

  renderParticles(particleSystem: ParticleSystem): void {
    particleSystem.render(this.ctx)
  }

  private darkenColor(color: string, amount: number): string {
    const hex = color.replace('#', '')
    const r = Math.max(0, parseInt(hex.substr(0, 2), 16) - amount)
    const g = Math.max(0, parseInt(hex.substr(2, 2), 16) - amount)
    const b = Math.max(0, parseInt(hex.substr(4, 2), 16) - amount)
    return `rgb(${r},${g},${b})`
  }

  renderCountdown(count: number): void {
    const ctx = this.ctx
    ctx.save()

    ctx.fillStyle = 'rgba(0,0,0,0.5)'
    ctx.fillRect(0, 0, this.width, this.height)

    ctx.fillStyle = '#ff6b35'
    ctx.font = 'bold 150px Orbitron'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = '#ff6b35'
    ctx.shadowBlur = 30

    const text = count > 0 ? count.toString() : 'GO!'
    const scale = count > 0 ? 1 + (count % 1) * 0.3 : 1.5

    ctx.translate(this.width / 2, this.height / 2)
    ctx.scale(scale, scale)
    ctx.fillText(text, 0, 0)

    ctx.restore()
  }
}
