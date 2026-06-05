export const GAME_CONSTANTS = {
  MAX_SPEED: 320,
  ACCELERATION: 120,
  BRAKE_FORCE: 200,
  FRICTION: 0.98,
  OFF_TRACK_FRICTION: 0.85,

  MAX_LEAN_ANGLE: 45,
  LEAN_SPEED: 60,
  OPTIMAL_LEAN_FACTOR: 0.85,

  COLLISION_PENALTY: 2.0,
  OFF_TRACK_PENALTY: 0.5,

  TOTAL_LAPS: 3,
  AI_OPPONENT_COUNT: 4,

  CANVAS_WIDTH: 1280,
  CANVAS_HEIGHT: 720,
  ROAD_WIDTH: 180,

  COUNTDOWN_TIME: 3,

  MOTORCYCLE_LENGTH: 40,
  MOTORCYCLE_WIDTH: 12,
} as const

export type GameState = 'menu' | 'countdown' | 'racing' | 'paused' | 'finished'

export interface InputState {
  accelerate: boolean
  brake: boolean
  leanLeft: boolean
  leanRight: boolean
}

export interface MotorcycleState {
  id: string
  x: number
  y: number
  angle: number
  speed: number
  leanAngle: number
  color: string
  isPlayer: boolean
  isOnTrack: boolean
  isColliding: boolean
  distanceAlongTrack: number
  lap: number
  lapTimes: number[]
  totalTime: number
  bestLapTime: number
  name: string
}

export interface TrackPoint {
  x: number
  y: number
  width: number
  angle?: number
  curvature?: number
}

export interface TrackData {
  id: string
  name: string
  difficulty: number
  laps: number
  length: number
  theme: 'city' | 'mountain'
  waypoints: TrackPoint[]
  background: {
    skyColor: string
    groundColor: string
    roadColor: string
    accentColor: string
  }
}

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  color: string
  size: number
}

export interface CameraState {
  x: number
  y: number
  angle: number
  scale: number
  shake: number
  shakeX: number
  shakeY: number
}

export interface RaceResult {
  rank: number
  name: string
  totalTime: number
  bestLap: number
  lapTimes: number[]
  isPlayer: boolean
}
