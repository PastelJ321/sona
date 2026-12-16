/**
 * Damped harmonic spring physics & rich velocity/acceleration/drag-aware pointer dynamics.
 * "Input as Material" — enables distinct physical mass tiers (heavy stone shells, medium kinetic
 * titanium lamellae, light optical prism core) plus drag-inertia exploration.
 */
export class SpringValue {
  public value: number;
  public target: number;
  public velocity = 0;

  private readonly stiffness: number;
  private readonly damping: number;
  private readonly mass: number;
  private readonly min: number;
  private readonly max: number;

  constructor(
    initial: number,
    options?: {
      stiffness?: number;
      damping?: number;
      mass?: number;
      min?: number;
      max?: number;
    },
  ) {
    this.value = initial;
    this.target = initial;
    this.stiffness = options?.stiffness ?? 120;
    this.damping = options?.damping ?? 18;
    this.mass = options?.mass ?? 1;
    this.min = options?.min ?? -Infinity;
    this.max = options?.max ?? Infinity;
  }

  public setTarget(next: number): void {
    this.target = Math.max(this.min, Math.min(this.max, next));
  }

  public impulse(deltaVel: number): void {
    this.velocity += deltaVel / this.mass;
  }

  public snap(val: number): void {
    const clamped = Math.max(this.min, Math.min(this.max, val));
    this.value = clamped;
    this.target = clamped;
    this.velocity = 0;
  }

  public step(dt: number): number {
    const safeDt = Math.min(0.04, Math.max(0.001, dt));
    const force = -this.stiffness * (this.value - this.target);
    const damper = -this.damping * this.velocity;
    const accel = (force + damper) / this.mass;

    this.velocity += accel * safeDt;
    this.value += this.velocity * safeDt;

    if (this.value < this.min) {
      this.value = this.min;
      this.velocity *= -0.18;
    } else if (this.value > this.max) {
      this.value = this.max;
      this.velocity *= -0.18;
    }

    if (Math.abs(this.velocity) < 0.0001 && Math.abs(this.target - this.value) < 0.0001) {
      this.value = this.target;
      this.velocity = 0;
    }
    return this.value;
  }
}

export class PointerDynamics {
  public rawX = 0;
  public rawY = 0;
  public velX = 0;
  public velY = 0;
  public dirX = 0;
  public dirY = 0;
  public speed = 0;
  public acceleration = 0;
  public active = false;
  public dragging = false;
  public dragDuration = 0;

  // Three distinct physical mass tiers
  public readonly lightX = new SpringValue(0, { stiffness: 190, damping: 18, mass: 0.62, min: -1.1, max: 1.1 });
  public readonly lightY = new SpringValue(0, { stiffness: 190, damping: 18, mass: 0.62, min: -1.1, max: 1.1 });

  public readonly midX = new SpringValue(0, { stiffness: 108, damping: 16, mass: 1.0, min: -1.0, max: 1.0 });
  public readonly midY = new SpringValue(0, { stiffness: 108, damping: 16, mass: 1.0, min: -1.0, max: 1.0 });

  public readonly heavyX = new SpringValue(0, { stiffness: 46, damping: 15, mass: 1.85, min: -0.9, max: 0.9 });
  public readonly heavyY = new SpringValue(0, { stiffness: 46, damping: 15, mass: 1.85, min: -0.9, max: 0.9 });

  // Accumulated interaction energy & tactile drag manipulation springs
  public readonly energy = new SpringValue(0, { stiffness: 64, damping: 13, mass: 1.0, min: 0, max: 1.5 });
  public readonly dragYaw = new SpringValue(0, { stiffness: 54, damping: 13, mass: 1.4, min: -0.78, max: 0.78 });
  public readonly dragSpread = new SpringValue(0, { stiffness: 48, damping: 13, mass: 1.5, min: 0, max: 1.0 });

  private prevRawX = 0;
  private prevRawY = 0;
  private prevSpeed = 0;

  public setNormalized(nx: number, ny: number, isDragging = false): void {
    const cx = Math.max(-1, Math.min(1, (nx - 0.5) * 2));
    const cy = Math.max(-1, Math.min(1, (ny - 0.5) * 2));

    if (isDragging && this.active) {
      const dx = cx - this.rawX;
      this.dragYaw.setTarget(this.dragYaw.target + dx * 0.92);
      this.dragSpread.setTarget(Math.min(1, this.dragSpread.target + Math.abs(dx) * 1.15 + 0.04));
    }

    this.rawX = cx;
    this.rawY = cy;
    this.active = true;
    this.dragging = isDragging;

    this.lightX.setTarget(cx);
    this.lightY.setTarget(cy);
    this.midX.setTarget(cx);
    this.midY.setTarget(cy);
    this.heavyX.setTarget(cx);
    this.heavyY.setTarget(cy);
  }

  public endDrag(): void {
    if (this.dragging) {
      // Impart gentle rotational follow-through momentum before spring restoration
      this.dragYaw.impulse(this.velX * 0.22);
    }
    this.dragging = false;
    this.dragDuration = 0;
    this.dragYaw.setTarget(0);
    this.dragSpread.setTarget(0);
  }

  public release(): void {
    this.active = false;
    this.endDrag();
    this.lightX.setTarget(0);
    this.lightY.setTarget(0);
    this.midX.setTarget(0);
    this.midY.setTarget(0);
    this.heavyX.setTarget(0);
    this.heavyY.setTarget(0);
  }

  public triggerClickImpulse(strength = 0.85): void {
    this.energy.impulse(strength * 6.8);
  }

  public update(dt: number): void {
    const safeDt = Math.max(0.008, Math.min(0.05, dt));
    const dx = this.rawX - this.prevRawX;
    const dy = this.rawY - this.prevRawY;
    this.prevRawX = this.rawX;
    this.prevRawY = this.rawY;

    const instVx = Math.max(-12, Math.min(12, dx / safeDt));
    const instVy = Math.max(-12, Math.min(12, dy / safeDt));
    this.velX = this.velX * 0.8 + instVx * 0.2;
    this.velY = this.velY * 0.8 + instVy * 0.2;

    const vMag = Math.hypot(this.velX, this.velY);
    if (vMag > 0.02) {
      this.dirX = this.velX / vMag;
      this.dirY = this.velY / vMag;
    }

    this.speed = Math.min(1.5, vMag * 0.24);
    this.acceleration = Math.min(2.0, Math.abs(this.speed - this.prevSpeed) / safeDt * 0.16);
    this.prevSpeed = this.speed;

    if (this.dragging) {
      this.dragDuration += safeDt;
    }

    this.energy.setTarget(Math.min(1.2, this.speed * 0.68 + this.acceleration * 0.25 + (this.dragging ? 0.35 : 0)));

    this.lightX.step(safeDt);
    this.lightY.step(safeDt);
    this.midX.step(safeDt);
    this.midY.step(safeDt);
    this.heavyX.step(safeDt);
    this.heavyY.step(safeDt);
    this.energy.step(safeDt);
    this.dragYaw.step(safeDt);
    this.dragSpread.step(safeDt);
  }
}
