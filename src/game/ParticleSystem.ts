import type { Particle } from '@/data/constants'

export class ParticleSystem {
  private particles: Particle[] = []
  private pool: Particle[] = []
  private maxParticles = 200

  emit(
    x: number,
    y: number,
    angle: number,
    speed: number,
    count: number,
    color: string,
    life: number = 0.5,
    spread: number = Math.PI / 4
  ): void {
    for (let i = 0; i < count; i++) {
      const particle = this.getParticle()
      const particleAngle = angle + (Math.random() - 0.5) * spread
      const particleSpeed = speed * (0.5 + Math.random() * 0.5)

      particle.x = x
      particle.y = y
      particle.vx = Math.cos(particleAngle) * particleSpeed
      particle.vy = Math.sin(particleAngle) * particleSpeed
      particle.life = life
      particle.maxLife = life
      particle.color = color
      particle.size = 2 + Math.random() * 4
    }
  }

  emitSparks(x: number, y: number, normalAngle: number): void {
    this.emit(x, y, normalAngle + Math.PI, 100 + Math.random() * 100, 15, '#ffcc00', 0.3, Math.PI / 2)
    this.emit(x, y, normalAngle + Math.PI, 50 + Math.random() * 50, 10, '#ff6600', 0.4, Math.PI / 3)
  }

  emitDust(x: number, y: number, angle: number): void {
    this.emit(x, y, angle + Math.PI, 20 + Math.random() * 30, 3, '#8b7355', 0.6, Math.PI / 6)
  }

  emitExhaust(x: number, y: number, angle: number): void {
    this.emit(x, y, angle + Math.PI + (Math.random() - 0.5) * 0.5, 10 + Math.random() * 20, 2, '#444444', 0.8, 0.2)
  }

  private getParticle(): Particle {
    if (this.pool.length > 0) {
      return this.pool.pop()!
    }
    if (this.particles.length >= this.maxParticles) {
      const oldest = this.particles.shift()!
      return oldest
    }
    return {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      color: '#ffffff',
      size: 2,
    }
  }

  update(deltaTime: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]
      p.life -= deltaTime

      if (p.life <= 0) {
        this.pool.push(this.particles.splice(i, 1)[0])
        continue
      }

      p.x += p.vx * deltaTime * 60
      p.y += p.vy * deltaTime * 60
      p.vx *= 0.98
      p.vy *= 0.98
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const alpha = p.life / p.maxLife
      const size = p.size * alpha

      ctx.save()
      ctx.globalAlpha = alpha
      ctx.fillStyle = p.color
      ctx.shadowColor = p.color
      ctx.shadowBlur = 5
      ctx.beginPath()
      ctx.arc(p.x, p.y, size, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
  }

  clear(): void {
    this.pool.push(...this.particles)
    this.particles = []
  }
}
