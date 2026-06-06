import type { GameState, InputState, MotorcycleState, RaceResult, TrackData } from '@/data/constants'
import { GAME_CONSTANTS } from '@/data/constants'
import { AI_COLORS, AI_NAMES, PLAYER_COLOR } from '@/data/tracks'
import { AIController } from './AIController'
import { Camera } from './Camera'
import { Motorcycle } from './Motorcycle'
import { ParticleSystem } from './ParticleSystem'
import { Renderer } from './Renderer'
import { Track } from './Track'

export class GameEngine {
  private canvas: HTMLCanvasElement
  private track: Track
  private renderer: Renderer
  private camera: Camera
  private particleSystem: ParticleSystem
  private player: Motorcycle
  private opponents: Motorcycle[] = []
  private aiControllers: AIController[] = []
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

  private onStateChange?: (state: GameState) => void
  private onUpdate?: (data: {
    player: MotorcycleState
    opponents: MotorcycleState[]
    totalTime: number
    totalPenalty: number
    currentLap: number
    totalLaps: number
    rank: number
    optimalLean: number
  }) => void
  private onFinish?: (results: RaceResult[]) => void

  constructor(canvas: HTMLCanvasElement, trackData: TrackData) {
    this.canvas = canvas
    this.track = new Track(trackData)
    this.renderer = new Renderer(canvas)
    this.camera = new Camera()
    this.particleSystem = new ParticleSystem()

    const startPos = this.track.getStartPosition()
    this.player = new Motorcycle(
      startPos.x,
      startPos.y - 30,
      startPos.angle,
      PLAYER_COLOR,
      '玩家',
      true,
      this.track
    )

    for (let i = 0; i < GAME_CONSTANTS.AI_OPPONENT_COUNT; i++) {
      const opponent = new Motorcycle(
        startPos.x,
        startPos.y + 30 * (i + 1),
        startPos.angle,
        AI_COLORS[i % AI_COLORS.length],
        AI_NAMES[i % AI_NAMES.length],
        false,
        this.track
      )
      this.opponents.push(opponent)

      const skillLevel = 0.7 + Math.random() * 0.2
      this.aiControllers.push(new AIController(opponent, this.track, skillLevel))
    }

    this.camera.reset(startPos.x, startPos.y, startPos.angle)
  }

  setCallbacks(
    onStateChange: (state: GameState) => void,
    onUpdate: (data: any) => void,
    onFinish: (results: RaceResult[]) => void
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
      player: this.player.state,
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
        })
      }
    }

    results.sort((a, b) => a.totalTime - b.totalTime)
    results.forEach((r, i) => r.rank = i + 1)

    this.onStateChange?.('finished')
    this.onFinish?.(results)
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
      this.renderer.renderMotorcycle(motorcycle.state, motorcycle.state.isPlayer)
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
