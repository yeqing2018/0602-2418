import type {
  GameState,
  InputState,
  MotorcycleState,
  RaceResult,
  TrackData,
  AIOpponentProfile,
  TuningSetup,
  GhostLap,
} from '@/data/constants'
import { GAME_CONSTANTS } from '@/data/constants'
import { MOTORCYCLES, getMotorcycleById, DEFAULT_TUNING } from '@/data/motorcycles'
import { AI_OPPONENTS, PLAYER_COLOR } from '@/data/tracks'
import { AIController } from './AIController'
import { Camera } from './Camera'
import { Motorcycle } from './Motorcycle'
import { ParticleSystem } from './ParticleSystem'
import { Renderer } from './Renderer'
import { Track } from './Track'

interface GhostPosition {
  x: number
  y: number
  angle: number
  leanAngle: number
  timestamp: number
}

export class GameEngine {
  private canvas: HTMLCanvasElement
  private track: Track
  private trackId: string
  private renderer: Renderer
  private camera: Camera
  private particleSystem: ParticleSystem
  private player: Motorcycle
  private playerMotorcycleId: string
  private opponents: Motorcycle[] = []
  private aiControllers: AIController[] = []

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
        GameEngine.roundRectPath(ctx, x, y, w, h, r)
      }
    } catch (e) {
      GameEngine.roundRectPath(ctx, x, y, w, h, r)
    }
  }
  private gameState: GameState = 'menu'
  private input: InputState = {
    accelerate: false,
    brake: false,
    leanLeft: false,
    leanRight: false,
  }
  private currentTime = 0
  private countdownTime = GAME_CONSTANTS.COUNTDOWN_TIME
  private totalPenalty = 0
  private collisionFlash = 0
  private lastTime = 0
  private animationFrameId: number | null = null
  private fps = 60

  private ghostPositions: GhostPosition[] = []
  private lastGhostSampleTime = 0
  private static readonly GHOST_SAMPLE_INTERVAL = 0.5

  private onStateChange?: (state: GameState) => void
  private onUpdate?: (data: {
    player: MotorcycleState & {
      rpm: number
      gear: number
      wheelieAngle: number
      isSliding: boolean
      isSpinning: boolean
    }
    opponents: MotorcycleState[]
    totalTime: number
    totalPenalty: number
    currentLap: number
    totalLaps: number
    rank: number
    optimalLean: number
  }) => void
  private onFinish?: (results: RaceResult[], ghostData?: GhostLap) => void

  constructor(
    canvas: HTMLCanvasElement,
    trackData: TrackData,
    motorcycleId: string = 'sport-r1',
    tuning: TuningSetup = DEFAULT_TUNING
  ) {
    this.canvas = canvas
    this.track = new Track(trackData)
    this.trackId = trackData.id
    this.renderer = new Renderer(canvas)
    this.camera = new Camera()
    this.particleSystem = new ParticleSystem()

    const motorcycleSpec = getMotorcycleById(motorcycleId) || MOTORCYCLES[0]
    this.playerMotorcycleId = motorcycleSpec.id

    const startPos = this.track.getStartPosition()
    this.player = new Motorcycle(
      startPos.x,
      startPos.y - 30,
      startPos.angle,
      motorcycleSpec.color,
      '玩家',
      true,
      this.track,
      motorcycleSpec.id,
      tuning
    )

    const shuffledOpponents = [...AI_OPPONENTS].sort(() => Math.random() - 0.5)
    const selectedOpponents: AIOpponentProfile[] = shuffledOpponents.slice(0, GAME_CONSTANTS.AI_OPPONENT_COUNT)

    for (let i = 0; i < selectedOpponents.length; i++) {
      const profile = selectedOpponents[i]
      const opponentMotorcycle = MOTORCYCLES[Math.floor(Math.random() * MOTORCYCLES.length)]
      const opponent = new Motorcycle(
        startPos.x,
        startPos.y + 30 * (i + 1),
        startPos.angle,
        profile.color,
        profile.name,
        false,
        this.track,
        opponentMotorcycle.id,
        DEFAULT_TUNING
      )
      this.opponents.push(opponent)
      this.aiControllers.push(new AIController(opponent, this.track, profile))
    }

    this.camera.reset(startPos.x, startPos.y, startPos.angle)
  }

  setCallbacks(
    onStateChange: (state: GameState) => void,
    onUpdate: (data: any) => void,
    onFinish: (results: RaceResult[], ghostData?: GhostLap) => void
  ): void {
    this.onStateChange = onStateChange
    this.onUpdate = onUpdate
    this.onFinish = onFinish
  }

  setInput(input: Partial<InputState>): void {
    this.input = { ...this.input, ...input }
  }

  startCountdown(): void {
    this.gameState = 'countdown'
    this.countdownTime = GAME_CONSTANTS.COUNTDOWN_TIME
    this.currentTime = 0
    this.totalPenalty = 0
    this.ghostPositions = []
    this.lastGhostSampleTime = 0
    this.onStateChange?.('countdown')
    this.startGameLoop()
  }

  start(): void {
    this.gameState = 'racing'
    this.player.setLapStartTime(0)
    for (const opponent of this.opponents) {
      opponent.setLapStartTime(0)
    }
    this.onStateChange?.('racing')
  }

  pause(): void {
    if (this.gameState === 'racing') {
      this.gameState = 'paused'
      this.onStateChange?.('paused')
      this.stopGameLoop()
    }
  }

  resume(): void {
    if (this.gameState === 'paused') {
      this.gameState = 'racing'
      this.onStateChange?.('racing')
      this.lastTime = performance.now()
      this.startGameLoop()
    }
  }

  restart(): void {
    this.stopGameLoop()
    this.reset()
    this.startCountdown()
  }

  private reset(): void {
    const startPos = this.track.getStartPosition()
    this.player.reset(startPos.x, startPos.y - 30, startPos.angle)

    for (let i = 0; i < this.opponents.length; i++) {
      this.opponents[i].reset(
        startPos.x,
        startPos.y + 30 * (i + 1),
        startPos.angle
      )
    }

    this.camera.reset(startPos.x, startPos.y, startPos.angle)
    this.particleSystem.clear()
    this.currentTime = 0
    this.countdownTime = GAME_CONSTANTS.COUNTDOWN_TIME
    this.totalPenalty = 0
    this.collisionFlash = 0
    this.ghostPositions = []
    this.lastGhostSampleTime = 0
    this.input = {
      accelerate: false,
      brake: false,
      leanLeft: false,
      leanRight: false,
    }
  }

  private startGameLoop(): void {
    this.lastTime = performance.now()
    const loop = () => {
      const now = performance.now()
      const deltaTime = Math.min((now - this.lastTime) / 1000, 0.1)
      this.lastTime = now
      this.fps = 1 / deltaTime

      this.update(deltaTime)
      this.render()

      if (this.gameState === 'racing' || this.gameState === 'countdown') {
        this.animationFrameId = requestAnimationFrame(loop)
      }
    }
    this.animationFrameId = requestAnimationFrame(loop)
  }

  private stopGameLoop(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId)
      this.animationFrameId = null
    }
  }

  private sampleGhostPosition(): void {
    if (this.currentTime - this.lastGhostSampleTime >= GameEngine.GHOST_SAMPLE_INTERVAL) {
      this.ghostPositions.push({
        x: this.player.state.x,
        y: this.player.state.y,
        angle: this.player.state.angle,
        leanAngle: this.player.state.leanAngle,
        timestamp: this.currentTime,
      })
      this.lastGhostSampleTime = this.currentTime
    }
  }

  private update(deltaTime: number): void {
    if (this.gameState === 'countdown') {
      this.countdownTime -= deltaTime
      if (this.countdownTime <= 0) {
        this.start()
      }
      return
    }

    if (this.gameState !== 'racing') return

    this.currentTime += deltaTime
    this.sampleGhostPosition()

    const playerResult = this.player.update(this.input, deltaTime, this.currentTime)
    this.totalPenalty += playerResult.penalty

    if (playerResult.collision) {
      this.camera.addShake(10)
      this.collisionFlash = 1
      const perpX = -Math.sin(this.player.state.angle)
      const perpY = Math.cos(this.player.state.angle)
      this.particleSystem.emitSparks(
        this.player.state.x + perpX * 20,
        this.player.state.y + perpY * 20,
        this.player.state.angle
      )
    }

    if (!this.player.state.isOnTrack) {
      this.particleSystem.emitDust(
        this.player.state.x - Math.cos(this.player.state.angle) * 20,
        this.player.state.y - Math.sin(this.player.state.angle) * 20,
        this.player.state.angle
      )
    }

    if (this.player.state.speed > 80) {
      this.particleSystem.emitExhaust(
        this.player.state.x - Math.cos(this.player.state.angle) * 25,
        this.player.state.y - Math.sin(this.player.state.angle) * 25,
        this.player.state.angle
      )
    }

    const allStates = [this.player.state, ...this.opponents.map(o => o.state)]

    for (let i = 0; i < this.opponents.length; i++) {
      const aiInput = this.aiControllers[i].update(allStates, deltaTime)
      const result = this.opponents[i].update(aiInput, deltaTime, this.currentTime)

      if (result.collision) {
        const opponent = this.opponents[i]
        const perpX = -Math.sin(opponent.state.angle)
        const perpY = Math.cos(opponent.state.angle)
        this.particleSystem.emitSparks(
          opponent.state.x + perpX * 20,
          opponent.state.y + perpY * 20,
          opponent.state.angle
        )
      }
    }

    this.camera.follow(this.player.state, deltaTime)
    this.particleSystem.update(deltaTime)

    this.collisionFlash = Math.max(0, this.collisionFlash - deltaTime * 3)

    const rank = this.calculateRank()
    const optimalLean = this.player.getOptimalLeanAngle()

    this.onUpdate?.({
      player: {
        ...this.player.state,
        rpm: this.player.state.rpm,
        gear: this.player.state.gear,
        wheelieAngle: this.player.state.wheelieAngle,
        isSliding: this.player.state.isSliding,
        isSpinning: this.player.state.isSpinning,
      },
      opponents: this.opponents.map(o => o.state),
      totalTime: this.currentTime,
      totalPenalty: this.totalPenalty,
      currentLap: this.player.state.lap,
      totalLaps: this.track.getLaps(),
      rank,
      optimalLean,
    })

    if (this.shouldFinishRace()) {
      this.finishRace()
    }
  }

  private shouldFinishRace(): boolean {
    const totalLaps = this.track.getLaps()
    const allRacers = [this.player, ...this.opponents]

    const finishedRacers = allRacers.filter(r => r.state.lap > totalLaps)

    if (this.player.state.lap > totalLaps) {
      return true
    }

    return finishedRacers.length >= allRacers.length
  }

  private calculateRank(): number {
    const allRacers = [this.player, ...this.opponents]
    allRacers.sort((a, b) => {
      if (a.state.lap !== b.state.lap) {
        return b.state.lap - a.state.lap
      }
      return b.state.distanceAlongTrack - a.state.distanceAlongTrack
    })
    return allRacers.findIndex(r => r.state.isPlayer) + 1
  }

  private createGhostLap(): GhostLap {
    const playerTotal = this.currentTime + this.totalPenalty
    return {
      id: Math.random().toString(36).substr(2, 9),
      trackId: this.trackId,
      motorcycleId: this.playerMotorcycleId,
      totalTime: playerTotal,
      bestLap: this.player.state.bestLapTime,
      positions: this.ghostPositions,
      timestamp: Date.now(),
      playerName: this.player.state.name,
    }
  }

  private finishRace(): void {
    this.gameState = 'finished'
    this.stopGameLoop()

    const results: RaceResult[] = []

    const playerTotal = this.currentTime + this.totalPenalty
    results.push({
      rank: 0,
      name: this.player.state.name,
      totalTime: playerTotal,
      bestLap: this.player.state.bestLapTime,
      lapTimes: [...this.player.state.lapTimes],
      isPlayer: true,
      motorcycleId: this.playerMotorcycleId,
      trackId: this.trackId,
    })

    for (const opponent of this.opponents) {
      if (opponent.state.lap > this.track.getLaps()) {
        results.push({
          rank: 0,
          name: opponent.state.name,
          totalTime: opponent.state.totalTime,
          bestLap: opponent.state.bestLapTime,
          lapTimes: [...opponent.state.lapTimes],
          isPlayer: false,
          motorcycleId: opponent.state.specId,
          trackId: this.trackId,
        })
      } else {
        const estimatedTime = opponent.state.totalTime +
          (this.track.getLaps() - opponent.state.lap + 1) * (opponent.state.bestLapTime || 60)
        results.push({
          rank: 0,
          name: opponent.state.name,
          totalTime: estimatedTime,
          bestLap: opponent.state.bestLapTime,
          lapTimes: [...opponent.state.lapTimes],
          isPlayer: false,
          motorcycleId: opponent.state.specId,
          trackId: this.trackId,
        })
      }
    }

    results.sort((a, b) => a.totalTime - b.totalTime)
    results.forEach((r, i) => r.rank = i + 1)

    const ghostData = this.createGhostLap()

    this.onStateChange?.('finished')
    this.onFinish?.(results, ghostData)
  }

  private renderMotorcycle(motorcycle: MotorcycleState, isPlayer: boolean): void {
    const ctx = (this.renderer as any).ctx || (this.renderer as any).offscreenCtx
    const { x, y, angle, leanAngle, wheelieAngle, stoppieAngle, color, speed, isColliding, isOnTrack, rpm, gear } = motorcycle

    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)

    const pitchAngle = wheelieAngle - stoppieAngle
    const pitchRad = pitchAngle * Math.PI / 180
    ctx.transform(1, Math.tan(pitchRad) * 0.3, 0, 1, 0, 0)

    const leanRad = leanAngle * Math.PI / 180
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

    if (isPlayer && (rpm !== undefined || gear !== undefined)) {
      ctx.save()
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.translate(x, y)
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'
      ctx.font = 'bold 10px monospace'
      ctx.textAlign = 'center'
      const rpmText = rpm !== undefined ? `${Math.round(rpm)} RPM` : ''
      const gearText = gear !== undefined ? `${gear}档` : ''
      const hudText = [rpmText, gearText].filter(Boolean).join(' | ')
      if (hudText) {
        ctx.fillText(hudText, 0, -length / 2 - 10)
      }
      ctx.restore()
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

  private darkenColor(color: string, amount: number): string {
    const hex = color.replace('#', '')
    const r = Math.max(0, parseInt(hex.substr(0, 2), 16) - amount)
    const g = Math.max(0, parseInt(hex.substr(2, 2), 16) - amount)
    const b = Math.max(0, parseInt(hex.substr(4, 2), 16) - amount)
    return `rgb(${r},${g},${b})`
  }

  private render(): void {
    const background = this.track.getBackground()

    this.renderer.clear(background)

    this.renderer.applyCameraTransform(this.camera, this.canvas.width, this.canvas.height)

    this.renderer.renderTrack(this.track, this.camera, this.player.state.distanceAlongTrack, background)

    const allMotorcycles = [this.player, ...this.opponents]
    allMotorcycles.sort((a, b) => {
      return a.state.distanceAlongTrack - b.state.distanceAlongTrack
    })

    for (const motorcycle of allMotorcycles) {
      this.renderMotorcycle(motorcycle.state, motorcycle.state.isPlayer)
    }

    this.renderer.renderParticles(this.particleSystem)

    this.renderer.resetCameraTransform(this.camera)

    this.renderer.renderSpeedLines(this.player.state.speed, this.camera)
    this.renderer.renderVignette(this.player.state.speed)
    this.renderer.renderCollisionFlash(this.collisionFlash)

    if (this.gameState === 'countdown') {
      this.renderer.renderCountdown(this.countdownTime)
    }
  }

  resize(width: number, height: number): void {
    this.canvas.width = width
    this.canvas.height = height
    this.renderer.resize(width, height)
  }

  getState(): GameState {
    return this.gameState
  }

  getTrack(): Track {
    return this.track
  }

  getFPS(): number {
    return this.fps
  }

  destroy(): void {
    this.stopGameLoop()
  }
}
