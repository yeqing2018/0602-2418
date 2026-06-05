import type { TrackData } from './constants'

function generateCityWaypoints(): TrackData['waypoints'] {
  const centerX = 0
  const centerY = 0
  const radius = 400
  const points: TrackData['waypoints'] = []
  const segments = 40

  for (let i = 0; i < segments; i++) {
    const angle = (i / segments) * Math.PI * 2
    const variation = Math.sin(angle * 3) * 80
    const r = radius + variation
    const x = centerX + Math.cos(angle) * r
    const y = centerY + Math.sin(angle) * r
    const width = 180 - Math.abs(Math.sin(angle * 2)) * 30
    points.push({ x, y, width })
  }

  return points
}

function generateMountainWaypoints(): TrackData['waypoints'] {
  const points: TrackData['waypoints'] = []
  const segments = 48
  
  for (let i = 0; i < segments; i++) {
    const t = (i / segments) * Math.PI * 2
    const r = 350 + Math.sin(t * 4) * 100 + Math.sin(t * 2) * 50
    const x = Math.cos(t) * r
    const y = Math.sin(t * 1.5) * r * 0.8
    const width = 160 - Math.abs(Math.sin(t * 3)) * 40
    points.push({ x, y, width: Math.max(120, width) })
  }

  return points
}

export const TRACKS: TrackData[] = [
  {
    id: 'city',
    name: '城市夜景赛道',
    difficulty: 2,
    laps: 3,
    length: 2500,
    theme: 'city',
    waypoints: generateCityWaypoints(),
    background: {
      skyColor: '#0a0e27',
      groundColor: '#1a1f3a',
      roadColor: '#2a2f4a',
      accentColor: '#ff6b35'
    }
  },
  {
    id: 'mountain',
    name: '山间黄昏赛道',
    difficulty: 3,
    laps: 3,
    length: 3000,
    theme: 'mountain',
    waypoints: generateMountainWaypoints(),
    background: {
      skyColor: '#ff6b35',
      groundColor: '#2d4a3e',
      roadColor: '#3a3a4a',
      accentColor: '#ffcc00'
    }
  }
]

export const AI_COLORS = ['#3498db', '#2ecc71', '#9b59b6', '#f1c40f', '#e74c3c']
export const AI_NAMES = ['闪电', '疾风', '烈焰', '寒霜', '雷霆']
export const PLAYER_COLOR = '#ff6b35'
