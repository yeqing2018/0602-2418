import type { TrackData, TrackPoint, AIOpponentProfile, CareerStage } from './constants'

function generateCityNightWaypoints(): TrackPoint[] {
  const points: TrackPoint[] = []
  const segments = 48
  for (let i = 0; i < segments; i++) {
    const t = (i / segments) * Math.PI * 2
    const r = 380 + Math.sin(t * 3) * 70 + Math.sin(t * 5) * 40
    const x = Math.cos(t) * r
    const y = Math.sin(t) * r * 0.9
    const width = 170 - Math.abs(Math.sin(t * 2)) * 30
    points.push({ x, y, width, surface: 'asphalt' })
  }
  return points
}

function generateMountainDownhillWaypoints(): TrackPoint[] {
  const points: TrackPoint[] = []
  const segments = 56
  for (let i = 0; i < segments; i++) {
    const t = (i / segments) * Math.PI * 2
    const r = 350 + Math.sin(t * 5) * 90 + Math.sin(t * 2) * 60
    const x = Math.cos(t) * r + Math.sin(t * 3) * 30
    const y = Math.sin(t * 1.3) * r
    const width = 150 - Math.abs(Math.sin(t * 4)) * 40
    const elevation = Math.sin(t * 3) * 50
    points.push({ x, y, width: Math.max(110, width), elevation, surface: 'asphalt' })
  }
  return points
}

function generateHighwayWaypoints(): TrackPoint[] {
  const points: TrackPoint[] = []
  const segments = 40
  for (let i = 0; i < segments; i++) {
    const t = (i / segments) * Math.PI * 2
    const r = 500 + Math.sin(t) * 40
    const x = Math.cos(t) * r
    const y = Math.sin(t) * r * 0.7
    const width = 220 - Math.abs(Math.sin(t * 2)) * 20
    points.push({ x, y, width, surface: 'asphalt' })
  }
  return points
}

function generateStreetRaceWaypoints(): TrackPoint[] {
  const points: TrackPoint[] = []
  const segments = 44
  for (let i = 0; i < segments; i++) {
    const t = (i / segments) * Math.PI * 2
    const baseR = 350
    const variation = Math.sin(t * 4) > 0 ? 80 : -60
    const r = baseR + variation + Math.sin(t * 6) * 30
    const x = Math.cos(t) * r
    const y = Math.sin(t) * r * 0.95
    const width = 160 - Math.abs(Math.sin(t * 3)) * 35
    points.push({ x, y, width: Math.max(120, width), surface: 'asphalt' })
  }
  return points
}

export const TRACKS: TrackData[] = [
  {
    id: 'city-night',
    name: '城市夜景赛道',
    difficulty: 2,
    laps: 3,
    length: 2500,
    theme: 'city',
    waypoints: generateCityNightWaypoints(),
    background: {
      skyColor: '#0a0e27',
      groundColor: '#1a1f3a',
      roadColor: '#2a2f4a',
      accentColor: '#ff6b35'
    },
    description: '霓虹闪烁的夜间城市赛道，包含多种组合弯道',
    unlockLevel: 1,
  },
  {
    id: 'mountain-downhill',
    name: '山间下坡赛道',
    difficulty: 4,
    laps: 3,
    length: 3200,
    theme: 'mountain',
    waypoints: generateMountainDownhillWaypoints(),
    background: {
      skyColor: '#ff7b35',
      groundColor: '#2d4a3e',
      roadColor: '#3a3a4a',
      accentColor: '#ffcc00'
    },
    description: '连续发夹弯和高低落差，考验刹车和过弯技术',
    unlockLevel: 2,
  },
  {
    id: 'highway-speed',
    name: '高速赛道',
    difficulty: 1,
    laps: 3,
    length: 4000,
    theme: 'highway',
    waypoints: generateHighwayWaypoints(),
    background: {
      skyColor: '#4a90c2',
      groundColor: '#3a5a3e',
      roadColor: '#4a4a5a',
      accentColor: '#00d4ff'
    },
    description: '宽阔的高速公路，超长直道测试极速性能',
    unlockLevel: 1,
  },
  {
    id: 'street-race',
    name: '城市街道赛',
    difficulty: 3,
    laps: 3,
    length: 2800,
    theme: 'street',
    waypoints: generateStreetRaceWaypoints(),
    background: {
      skyColor: '#1a1a3a',
      groundColor: '#252540',
      roadColor: '#353550',
      accentColor: '#ff3366'
    },
    description: '狭窄的城市街道，直角弯和高速弯交替，容错率低',
    unlockLevel: 3,
  },
  {
    id: 'motogp-circuit',
    name: 'MotoGP国际赛道',
    difficulty: 5,
    laps: 3,
    length: 3500,
    theme: 'highway',
    waypoints: (() => {
      const pts: TrackPoint[] = []
      const segs = 60
      for (let i = 0; i < segs; i++) {
        const t = (i / segs) * Math.PI * 2
        const r = 420 + Math.sin(t * 7) * 100 + Math.cos(t * 3) * 50
        const x = Math.cos(t) * r
        const y = Math.sin(t * 1.2) * r * 0.85
        const width = 200 - Math.abs(Math.sin(t * 5)) * 50
        pts.push({ x, y, width: Math.max(140, width), surface: 'asphalt' })
      }
      return pts
    })(),
    background: {
      skyColor: '#1a2a4a',
      groundColor: '#2a4a2e',
      roadColor: '#3a3a4a',
      accentColor: '#ffcc00'
    },
    description: '专业MotoGP级别赛道，技术与速度的终极考验',
    unlockLevel: 8,
  },
]

export const AI_OPPONENTS: AIOpponentProfile[] = [
  {
    id: 'ai-aggressive-1',
    name: '闪电·王',
    ridingStyle: 'aggressive',
    skillLevel: 0.85,
    aggression: 0.9,
    consistency: 0.6,
    preferredTracks: ['highway-speed', 'street-race'],
    color: '#e74c3c',
  },
  {
    id: 'ai-smooth-1',
    name: '疾风·李',
    ridingStyle: 'smooth',
    skillLevel: 0.9,
    aggression: 0.5,
    consistency: 0.95,
    preferredTracks: ['mountain-downhill', 'motogp-circuit'],
    color: '#3498db',
  },
  {
    id: 'ai-defensive-1',
    name: '磐石·张',
    ridingStyle: 'defensive',
    skillLevel: 0.8,
    aggression: 0.3,
    consistency: 0.9,
    preferredTracks: ['city-night', 'highway-speed'],
    color: '#2ecc71',
  },
  {
    id: 'ai-crazy-1',
    name: '疯子·陈',
    ridingStyle: 'crazy',
    skillLevel: 0.75,
    aggression: 1.0,
    consistency: 0.4,
    preferredTracks: ['street-race', 'city-night'],
    color: '#9b59b6',
  },
  {
    id: 'ai-smooth-2',
    name: '精密·刘',
    ridingStyle: 'smooth',
    skillLevel: 0.88,
    aggression: 0.6,
    consistency: 0.9,
    preferredTracks: ['motogp-circuit', 'mountain-downhill'],
    color: '#f1c40f',
  },
  {
    id: 'ai-aggressive-2',
    name: '野兽·赵',
    ridingStyle: 'aggressive',
    skillLevel: 0.82,
    aggression: 0.85,
    consistency: 0.65,
    preferredTracks: ['street-race', 'highway-speed'],
    color: '#e67e22',
  },
  {
    id: 'ai-defensive-2',
    name: '稳健·孙',
    ridingStyle: 'defensive',
    skillLevel: 0.78,
    aggression: 0.35,
    consistency: 0.88,
    preferredTracks: ['city-night', 'mountain-downhill'],
    color: '#1abc9c',
  },
  {
    id: 'ai-crazy-2',
    name: '玩命·周',
    ridingStyle: 'crazy',
    skillLevel: 0.7,
    aggression: 0.95,
    consistency: 0.35,
    preferredTracks: ['street-race', 'city-night'],
    color: '#ff3366',
  },
]

export const CAREER_STAGES: CareerStage[] = [
  {
    id: 'amateur-local',
    name: '本地业余赛',
    description: '初出茅庐，在本地街道赛中积累经验',
    level: 1,
    requiredWins: 2,
    reward: 10000,
    tracks: ['city-night'],
    opponents: ['ai-defensive-1', 'ai-defensive-2', 'ai-crazy-2'],
    motorcycleClass: ['naked'],
    unlocked: true,
  },
  {
    id: 'regional-cup',
    name: '区域锦标赛',
    description: '小有名气，开始参加区域级别的正式比赛',
    level: 2,
    requiredWins: 3,
    reward: 25000,
    tracks: ['city-night', 'highway-speed'],
    opponents: ['ai-defensive-1', 'ai-smooth-2', 'ai-crazy-2', 'ai-aggressive-2'],
    motorcycleClass: ['naked', 'cruiser'],
    unlocked: false,
  },
  {
    id: 'national-series',
    name: '全国联赛',
    description: '在国内赛场上证明自己的实力',
    level: 4,
    requiredWins: 3,
    reward: 50000,
    tracks: ['city-night', 'highway-speed', 'mountain-downhill'],
    opponents: ['ai-aggressive-1', 'ai-smooth-1', 'ai-smooth-2', 'ai-aggressive-2', 'ai-defensive-1'],
    motorcycleClass: ['naked', 'sport', 'cruiser'],
    unlocked: false,
  },
  {
    id: 'continental-challenge',
    name: '洲际挑战赛',
    description: '与各大洲的顶尖车手同场竞技',
    level: 6,
    requiredWins: 4,
    reward: 100000,
    tracks: ['street-race', 'mountain-downhill', 'highway-speed'],
    opponents: ['ai-aggressive-1', 'ai-smooth-1', 'ai-crazy-1', 'ai-smooth-2', 'ai-aggressive-2'],
    motorcycleClass: ['sport', 'naked'],
    unlocked: false,
  },
  {
    id: 'world-championship',
    name: '世界锦标赛',
    description: '全球顶级赛事，冲击世界冠军头衔',
    level: 8,
    requiredWins: 5,
    reward: 300000,
    tracks: ['street-race', 'mountain-downhill', 'motogp-circuit'],
    opponents: ['ai-aggressive-1', 'ai-smooth-1', 'ai-crazy-1', 'ai-smooth-2', 'ai-aggressive-2'],
    motorcycleClass: ['sport'],
    unlocked: false,
  },
  {
    id: 'motogp-kings',
    name: 'MotoGP 王者之战',
    description: '终极挑战！与世界冠军级别的车手一较高下',
    level: 10,
    requiredWins: 5,
    reward: 500000,
    tracks: ['motogp-circuit', 'mountain-downhill', 'street-race'],
    opponents: ['ai-smooth-1', 'ai-aggressive-1', 'ai-smooth-2', 'ai-aggressive-2', 'ai-crazy-1'],
    motorcycleClass: ['sport'],
    unlocked: false,
  },
]

export function getTrackById(id: string): TrackData | undefined {
  return TRACKS.find(t => t.id === id)
}

export function getAIOpponentById(id: string): AIOpponentProfile | undefined {
  return AI_OPPONENTS.find(o => o.id === id)
}

export function getCareerStageById(id: string): CareerStage | undefined {
  return CAREER_STAGES.find(s => s.id === id)
}

export const PLAYER_COLOR = '#ff6b35'
