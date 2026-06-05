import type { TrackData, TrackPoint } from '@/data/constants'
import { GAME_CONSTANTS } from '@/data/constants'
import { Physics } from './Physics'

export class Track {
  private data: TrackData
  private points: TrackPoint[] = []
  private totalLength = 0
  private segmentLengths: number[] = []

  constructor(data: TrackData) {
    this.data = data
    this.processWaypoints()
  }

  private processWaypoints(): void {
    const waypoints = this.data.waypoints
    this.points = []
    this.segmentLengths = []
    this.totalLength = 0

    for (let i = 0; i < waypoints.length; i++) {
      const p1 = waypoints[i]
      const p2 = waypoints[(i + 1) % waypoints.length]
      
      const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x)
      const segLength = Physics.distance(p1.x, p1.y, p2.x, p2.y)
      
      const prevPoint = waypoints[(i - 1 + waypoints.length) % waypoints.length]
      const nextAngle = Math.atan2(p2.y - p1.y, p2.x - p1.x)
      const prevAngle = Math.atan2(p1.y - prevPoint.y, p1.x - prevPoint.x)
      const curvature = Physics.normalizeAngle(nextAngle - prevAngle) / segLength

      this.points.push({
        ...p1,
        angle,
        curvature,
      })
      
      this.segmentLengths.push(segLength)
      this.totalLength += segLength
    }
  }

  getPointAt(distance: number): TrackPoint {
    distance = ((distance % this.totalLength) + this.totalLength) % this.totalLength
    
    let accumulated = 0
    for (let i = 0; i < this.segmentLengths.length; i++) {
      const segLength = this.segmentLengths[i]
      if (accumulated + segLength >= distance) {
        const t = (distance - accumulated) / segLength
        const p1 = this.points[i]
        const p2 = this.points[(i + 1) % this.points.length]
        
        return {
          x: Physics.lerp(p1.x, p2.x, t),
          y: Physics.lerp(p1.y, p2.y, t),
          width: Physics.lerp(p1.width, p2.width, t),
          angle: p1.angle,
          curvature: p1.curvature,
        }
      }
      accumulated += segLength
    }
    
    return this.points[0]
  }

  getAngleAt(distance: number): number {
    return this.getPointAt(distance).angle || 0
  }

  getCurvatureAt(distance: number): number {
    return this.getPointAt(distance).curvature || 0
  }

  getWidthAt(distance: number): number {
    return this.getPointAt(distance).width
  }

  isOnTrack(x: number, y: number): { onTrack: boolean; distance: number; lateralOffset: number } {
    let bestDist = Infinity
    let bestSegmentIndex = 0
    let bestT = 0

    for (let i = 0; i < this.points.length; i++) {
      const p1 = this.points[i]
      const p2 = this.points[(i + 1) % this.points.length]
      
      const dx = p2.x - p1.x
      const dy = p2.y - p1.y
      const lenSq = dx * dx + dy * dy
      
      if (lenSq === 0) continue
      
      let t = ((x - p1.x) * dx + (y - p1.y) * dy) / lenSq
      t = Physics.clamp(t, 0, 1)
      
      const px = p1.x + t * dx
      const py = p1.y + t * dy
      const dist = Physics.distance(x, y, px, py)
      
      if (dist < bestDist) {
        bestDist = dist
        bestSegmentIndex = i
        bestT = t
      }
    }

    const trackWidth = this.getWidthAt(this.getDistanceAtSegment(bestSegmentIndex, bestT)) / 2
    const onTrack = bestDist <= trackWidth

    const p1 = this.points[bestSegmentIndex]
    const angle = p1.angle || 0
    const perpX = -Math.sin(angle)
    const perpY = Math.cos(angle)
    const centerX = p1.x + bestT * (this.points[(bestSegmentIndex + 1) % this.points.length].x - p1.x)
    const centerY = p1.y + bestT * (this.points[(bestSegmentIndex + 1) % this.points.length].y - p1.y)
    const lateralOffset = (x - centerX) * perpX + (y - centerY) * perpY

    return {
      onTrack,
      distance: bestDist - trackWidth,
      lateralOffset,
    }
  }

  private getDistanceAtSegment(segmentIndex: number, t: number): number {
    let distance = 0
    for (let i = 0; i < segmentIndex; i++) {
      distance += this.segmentLengths[i]
    }
    distance += this.segmentLengths[segmentIndex] * t
    return distance
  }

  getDistanceAlongTrack(x: number, y: number): number {
    let bestDist = Infinity
    let bestSegmentIndex = 0
    let bestT = 0

    for (let i = 0; i < this.points.length; i++) {
      const p1 = this.points[i]
      const p2 = this.points[(i + 1) % this.points.length]
      
      const dx = p2.x - p1.x
      const dy = p2.y - p1.y
      const lenSq = dx * dx + dy * dy
      
      if (lenSq === 0) continue
      
      let t = ((x - p1.x) * dx + (y - p1.y) * dy) / lenSq
      t = Physics.clamp(t, 0, 1)
      
      const px = p1.x + t * dx
      const py = p1.y + t * dy
      const dist = Physics.distance(x, y, px, py)
      
      if (dist < bestDist) {
        bestDist = dist
        bestSegmentIndex = i
        bestT = t
      }
    }

    return this.getDistanceAtSegment(bestSegmentIndex, bestT)
  }

  getStartPosition(): { x: number; y: number; angle: number } {
    const point = this.points[0]
    const angle = point.angle || 0
    return {
      x: point.x,
      y: point.y,
      angle,
    }
  }

  getTotalLength(): number {
    return this.totalLength
  }

  getPoints(): TrackPoint[] {
    return this.points
  }

  getTheme(): TrackData['theme'] {
    return this.data.theme
  }

  getBackground(): TrackData['background'] {
    return this.data.background
  }

  getName(): string {
    return this.data.name
  }

  getLaps(): number {
    return this.data.laps
  }

  getDifficulty(): number {
    return this.data.difficulty
  }

  drawRoadEdges(distance: number): { left: { x: number; y: number }[]; right: { x: number; y: number }[] } {
    const left: { x: number; y: number }[] = []
    const right: { x: number; y: number }[] = []
    
    const lookAhead = this.totalLength * 0.3
    const steps = 60
    
    for (let i = 0; i <= steps; i++) {
      const d = distance + (i / steps) * lookAhead
      const point = this.getPointAt(d)
      const angle = point.angle || 0
      const halfWidth = point.width / 2
      
      const perpX = -Math.sin(angle)
      const perpY = Math.cos(angle)
      
      left.push({
        x: point.x + perpX * halfWidth,
        y: point.y + perpY * halfWidth,
      })
      right.push({
        x: point.x - perpX * halfWidth,
        y: point.y - perpY * halfWidth,
      })
    }
    
    return { left, right }
  }
}
