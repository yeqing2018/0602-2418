export const GAME_CONSTANTS = {
  GRAVITY: 9.8,
  FRICTION: 0.98,
  OFF_TRACK_FRICTION: 0.75,
  COLLISION_PENALTY: 2.0,
  OFF_TRACK_PENALTY: 0.5,
  TOTAL_LAPS: 3,
  AI_OPPONENT_COUNT: 5,
  CANVAS_WIDTH: 1280,
  CANVAS_HEIGHT: 720,
  ROAD_WIDTH: 180,
  COUNTDOWN_TIME: 3,
  MOTORCYCLE_LENGTH: 40,
  MOTORCYCLE_WIDTH: 12,
  WHEELBASE: 28,
  CENTER_OF_GRAVITY_HEIGHT: 15,
  MAX_SPEED: 350,
  MAX_LEAN_ANGLE: 60,
  LEAN_SPEED: 80,
  BRAKE_FORCE: 250,
  ACCELERATION: 150,
} as const

export type GameState = 'menu' | 'countdown' | 'racing' | 'paused' | 'finished' | 'career' | 'garage' | 'leaderboard'

export type GameScreen = 'menu' | 'career' | 'garage' | 'tuning' | 'leaderboard' | 'race'

export interface InputState {
  accelerate: boolean
  brake: boolean
  leanLeft: boolean
  leanRight: boolean
}

export type MotorcycleCategory = 'sport' | 'naked' | 'cruiser'

export interface MotorcycleSpec {
  id: string
  name: string
  category: MotorcycleCategory
  maxSpeed: number
  acceleration: number
  brakeForce: number
  maxLeanAngle: number
  leanSpeed: number
  grip: number
  wheelieResistance: number
  stoppieResistance: number
  weight: number
  powerCurve: number[]
  description: string
  color: string
  unlockLevel: number
  price: number
}

export interface TuningSetup {
  suspension: {
    hardness: number
    damping: number
    preload: number
  }
  tires: {
    compound: 'soft' | 'medium' | 'hard'
    pressure: number
  }
  gearRatio: {
    finalDrive: number
    shiftPoint: number
  }
}

export interface MotorcycleState {
  id: string
  x: number
  y: number
  angle: number
  speed: number
  leanAngle: number
  pitchAngle: number
  wheelieAngle: number
  stoppieAngle: number
  frontTireGrip: number
  rearTireGrip: number
  frontWheelLoad: number
  rearWheelLoad: number
  isSpinning: boolean
  isSliding: boolean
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
  specId: string
  tuning: TuningSetup
  rpm: number
  gear: number
}

export interface TrackPoint {
  x: number
  y: number
  width: number
  angle?: number
  curvature?: number
  elevation?: number
  surface?: 'asphalt' | 'wet' | 'gravel'
}

export type TrackTheme = 'city' | 'mountain' | 'highway' | 'street'

export interface TrackData {
  id: string
  name: string
  difficulty: number
  laps: number
  length: number
  theme: TrackTheme
  waypoints: TrackPoint[]
  background: {
    skyColor: string
    groundColor: string
    roadColor: string
    accentColor: string
  }
  description: string
  unlockLevel: number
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
  motorcycleId: string
  trackId: string
}

export type RidingStyle = 'aggressive' | 'smooth' | 'defensive' | 'crazy'

export interface AIOpponentProfile {
  id: string
  name: string
  ridingStyle: RidingStyle
  skillLevel: number
  aggression: number
  consistency: number
  preferredTracks: string[]
  color: string
}

export interface CareerStage {
  id: string
  name: string
  description: string
  level: number
  requiredWins: number
  reward: number
  tracks: string[]
  opponents: string[]
  motorcycleClass: MotorcycleCategory[]
  unlocked: boolean
}

export interface GhostLap {
  id: string
  trackId: string
  motorcycleId: string
  totalTime: number
  bestLap: number
  positions: { x: number; y: number; angle: number; leanAngle: number; timestamp: number }[]
  timestamp: number
  playerName: string
}

export interface PlayerProfile {
  name: string
  level: number
  experience: number
  credits: number
  ownedMotorcycles: string[]
  currentMotorcycle: string
  currentTuning: TuningSetup
  careerProgress: {
    currentStage: string
    stageWins: Record<string, number>
  }
  bestTimes: Record<string, { totalTime: number; bestLap: number }>
}
