/*
 * APEX RACING 2.0 — Continuous Real-Time Powertrain AudioWorklet
 * Supports BOTH:
 *   1) Physical 4-stroke cylinder-combustion & exhaust waveguide synthesis
 *      (Ferrari SF90 V8, Red Bull RB19 F1 V6, McLaren 720S M840T V8)
 *   2) Dedicated 100% Electric Tri-Motor & SiC Inverter EV DSP synthesis
 *      (Tesla Cybertruck Cyberbeast — zero combustion, authentic motor + regen acoustics)
 *
 * Waveguide topology inspired by DasEtwas / Antonio-R1 (MIT License).
 */

class DelayLine {
  constructor(length) {
    this.length = Math.max(2, Math.floor(length));
    this.data = new Float32Array(this.length);
    this.index = 0;
  }

  updateLeft(value) {
    this.data[this.index] = value;
    this.index++;
    if (this.index >= this.length) this.index = 0;
  }

  updateRight(value) {
    this.data[this.index] = value;
    this.index--;
    if (this.index < 0) this.index = this.length - 1;
  }

  readCurrent() {
    return this.data[this.index];
  }
}

class Waveguide {
  constructor(length, reflectionLeft, reflectionRight) {
    this.upper = new DelayLine(length);
    this.lower = new DelayLine(length);
    this.reflectionLeft = reflectionLeft;
    this.reflectionRight = reflectionRight;
    this.outputLeft = 0.0;
    this.outputRight = 0.0;
  }

  step(valueLeft, valueRight) {
    const low = this.lower.readCurrent();
    const high = this.upper.readCurrent();
    const reflLeft = low * this.reflectionLeft;
    this.outputLeft = low * (1.0 - this.reflectionLeft);

    const reflRight = high * this.reflectionRight;
    this.outputRight = high * (1.0 - this.reflectionRight);

    this.upper.updateRight((valueLeft + reflLeft) * 0.996);
    this.lower.updateLeft((valueRight + reflRight) * 0.996);
  }
}

class OnePoleLP {
  constructor(freq, sr) {
    const w = (2.0 * Math.PI * freq) / sr;
    this.alpha = w / (w + 1.0);
    this.y = 0.0;
  }
  process(x) {
    this.y += this.alpha * (x - this.y);
    return this.y;
  }
}

class DCBlocker {
  constructor() {
    this.x1 = 0.0;
    this.y1 = 0.0;
  }
  process(x) {
    const y = x - this.x1 + 0.995 * this.y1;
    this.x1 = x;
    this.y1 = y;
    return y;
  }
}

class Cylinder {
  constructor(cfg) {
    this.phaseOffset = cfg.phaseOffset;
    this.cylinderWaveguide = new Waveguide(cfg.cylinderLen, 0.72, 0.72);
    this.intakeWaveguide = new Waveguide(cfg.intakeLen, 0.02, cfg.intakeOpenRefl);
    this.exhaustWaveguide = new Waveguide(cfg.exhaustLen, cfg.exhaustClosedRefl, 0.04);
    this.extractorWaveguide = new Waveguide(cfg.extractorLen, 0.03, 0.03);

    this.intakeOpenRefl = cfg.intakeOpenRefl;
    this.intakeClosedRefl = cfg.intakeClosedRefl;
    this.exhaustOpenRefl = cfg.exhaustOpenRefl;
    this.exhaustClosedRefl = cfg.exhaustClosedRefl;
    this.ignitionTime = cfg.ignitionTime;
    this.combGain = cfg.combGain;
    this.pistonGain = cfg.pistonGain;
    this.bankTone = cfg.bankTone;
  }

  update(intakeNoise, straightPipeLeft, phase, fuelPower, overrunPop) {
    const intakeValve = phase > 0.0 && phase < 0.25 ? Math.sin(4.0 * Math.PI * phase) : 0.0;
    const exhaustValve = phase > 0.75 && phase < 1.0 ? -Math.sin(4.0 * Math.PI * phase) : 0.0;

    let combustion = 0.0;
    const pComb = phase - 0.49;
    if (pComb > 0.0 && pComb < this.ignitionTime) {
      const u = pComb / this.ignitionTime;
      combustion =
        Math.sin(Math.PI * Math.pow(u, 0.48)) *
        Math.exp(-u * 1.45) *
        fuelPower *
        this.bankTone;
    }

    const piston = Math.cos(4.0 * Math.PI * phase) * this.pistonGain;

    const iRefl = this.intakeOpenRefl * intakeValve + this.intakeClosedRefl * (1.0 - intakeValve);
    this.intakeWaveguide.reflectionRight = iRefl;
    this.cylinderWaveguide.reflectionLeft = iRefl;

    const eRefl = this.exhaustOpenRefl * exhaustValve + this.exhaustClosedRefl * (1.0 - exhaustValve);
    this.exhaustWaveguide.reflectionLeft = eRefl;
    this.cylinderWaveguide.reflectionRight = eRefl;

    const cylDrive = piston + combustion * this.combGain;
    const intakeIn = intakeNoise * intakeValve;

    const extLeft = this.extractorWaveguide.outputLeft;
    const cylLeft = this.cylinderWaveguide.outputLeft;
    const cylRight = this.cylinderWaveguide.outputRight;
    const intRight = this.intakeWaveguide.outputRight;

    const exhDrive = cylRight * (0.25 + 0.75 * exhaustValve) + overrunPop * exhaustValve;

    this.extractorWaveguide.step(this.exhaustWaveguide.outputRight, straightPipeLeft);
    this.exhaustWaveguide.step(exhDrive, extLeft);
    this.cylinderWaveguide.step(
      cylDrive + intRight * (1.0 - iRefl),
      extLeft * (1.0 - eRefl)
    );
    this.intakeWaveguide.step(intakeIn, cylLeft * (1.0 - iRefl));
  }
}

class Muffler {
  constructor(lengths, action) {
    this.elements = lengths.map((len) => new Waveguide(len, 0.02, action));
    this.invCount = 1.0 / this.elements.length;
    this.outputLeft = 0.0;
    this.outputRight = 0.0;
  }

  step(inLeft, inRight) {
    const a = inLeft * this.invCount;
    const b = inRight * this.invCount;
    let outL = 0.0;
    let outR = 0.0;
    for (let i = 0; i < this.elements.length; i++) {
      const el = this.elements[i];
      outL += el.outputLeft;
      outR += el.outputRight;
      el.step(a, b);
    }
    this.outputLeft = outL;
    this.outputRight = outR;
  }
}

class ApexEngineProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'rpm', defaultValue: 1200, minValue: 0, maxValue: 20000, automationRate: 'k-rate' },
      { name: 'throttle', defaultValue: 0.0, minValue: 0.0, maxValue: 1.0, automationRate: 'k-rate' },
      { name: 'shiftCut', defaultValue: 0.0, minValue: 0.0, maxValue: 1.0, automationRate: 'k-rate' },
      { name: 'limiterActive', defaultValue: 0.0, minValue: 0.0, maxValue: 1.0, automationRate: 'k-rate' },
      { name: 'speedNorm', defaultValue: 0.0, minValue: 0.0, maxValue: 1.2, automationRate: 'k-rate' },
      { name: 'regen', defaultValue: 0.0, minValue: 0.0, maxValue: 1.0, automationRate: 'k-rate' },
    ];
  }

  constructor(options) {
    super();
    const cfg = (options && options.processorOptions) || {};
    this.sr = sampleRate;
    this.secPerSample = 1.0 / this.sr;
    this.isElectric = Boolean(cfg.isElectric);

    // Combustion state
    this.revPhase = 0.0;
    this.limiterPhase = 0.0;
    this.smoothRpm = cfg.idleRpm || 1200;
    this.smoothThrottle = 0.0;
    this.prevThrottle = 0.0;
    this.overrunTimer = 0.0;
    this.popEnvelope = 0.0;

    // Electric tri-motor & SiC inverter continuous phase accumulators
    this.evFrontPhase = 0.0;
    this.evRearPhase = 0.0;
    this.evInverterPhase = 0.0;
    this.evSubPhase = 0.0;
    this.smoothSpeed = 0.0;
    this.smoothRegen = 0.0;

    // Deterministic zero-GC xorshift32 PRNG
    this.rng = 0x12345678;

    this.intakeLP = new OnePoleLP(cfg.intakeCutoff || 7200, this.sr);
    this.crankJitterLP = new OnePoleLP(65, this.sr);
    this.blockLP = new OnePoleLP(cfg.blockCutoff || 170, this.sr);
    this.evAirLP = new OnePoleLP(950, this.sr);
    this.dcIntake = new DCBlocker();
    this.dcBlock = new DCBlocker();
    this.dcOutlet = new DCBlocker();

    this.configure(cfg);

    this.port.onmessage = (e) => {
      if (e.data && e.data.type === 'configure') {
        this.configure(e.data.config);
      }
    };
  }

  nextRand() {
    let x = this.rng;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.rng = x;
    return x / 2147483648.0;
  }

  configure(cfg) {
    this.isElectric = Boolean(cfg.isElectric);
    if (this.isElectric) {
      this.cylinders = [];
      return;
    }

    const scale = this.sr / 44100.0;
    const count = cfg.cylinders || 8;
    const firingPhases = cfg.firingPhases || Array.from({ length: count }, (_, i) => i / count);
    const headerSpread = cfg.headerSpread || Array.from({ length: count }, (_, i) => 1.0 + (i % 2) * 0.06);

    this.overrunIntensity = cfg.overrunIntensity ?? 0.5;
    this.outletDrive = cfg.outletDrive ?? 1.2;
    this.intakeDrive = cfg.intakeDrive ?? 0.65;
    this.blockDrive = cfg.blockDrive ?? 0.45;
    this.limiterHz = cfg.limiterHz ?? 26;

    this.cylinders = [];
    for (let i = 0; i < count; i++) {
      const sp = headerSpread[i % headerSpread.length];
      this.cylinders.push(
        new Cylinder({
          phaseOffset: firingPhases[i],
          cylinderLen: Math.max(4, Math.round((cfg.cylinderLen || 9) * scale)),
          intakeLen: Math.max(4, Math.round((cfg.intakeLen || 28) * scale * sp)),
          exhaustLen: Math.max(4, Math.round((cfg.exhaustLen || 36) * scale * sp)),
          extractorLen: Math.max(4, Math.round((cfg.extractorLen || 24) * scale * sp)),
          intakeOpenRefl: cfg.intakeOpenRefl ?? -0.18,
          intakeClosedRefl: cfg.intakeClosedRefl ?? 0.88,
          exhaustOpenRefl: cfg.exhaustOpenRefl ?? -0.14,
          exhaustClosedRefl: cfg.exhaustClosedRefl ?? 0.86,
          ignitionTime: cfg.ignitionTime ?? 0.14,
          combGain: cfg.combGain ?? 4.8,
          pistonGain: cfg.pistonGain ?? 0.9,
          bankTone: 0.94 + (i % 3) * 0.06,
        })
      );
    }

    this.straightPipe = new Waveguide(
      Math.max(4, Math.round((cfg.straightPipeLen || 48) * scale)),
      cfg.straightPipeRefl ?? 0.12,
      cfg.straightPipeRefl ?? 0.12
    );
    const muffLens = (cfg.mufflerLengths || [52, 67, 81, 97]).map((l) =>
      Math.max(4, Math.round(l * scale))
    );
    this.muffler = new Muffler(muffLens, cfg.mufflerAction ?? 0.28);
    this.outlet = new Waveguide(
      Math.max(4, Math.round((cfg.outletLen || 26) * scale)),
      cfg.outletRefl ?? 0.18,
      cfg.outletRefl ?? 0.18
    );
  }

  processElectric(outL, outR, blockSize, targetThrottle, targetSpeed, targetRegen) {
    const TWO_PI = 2.0 * Math.PI;
    for (let i = 0; i < blockSize; i++) {
      this.smoothSpeed += (targetSpeed - this.smoothSpeed) * 0.0028;
      this.smoothThrottle += (targetThrottle - this.smoothThrottle) * 0.004;
      this.smoothRegen += (targetRegen - this.smoothRegen) * 0.0045;

      const sp = Math.max(0.0, this.smoothSpeed);
      const load = this.smoothThrottle;
      const regen = this.smoothRegen;

      // Tri-motor stator frequency scales cleanly & continuously with wheel speed (zero jumps!)
      // Front induction motor + dual rear permanent-magnet motors with tiny organic detune
      const frontHz = 68.0 + sp * 740.0 + load * 26.0 - regen * 18.0;
      const rearHz = 71.0 + sp * 755.0 + load * 32.0 - regen * 22.0;
      const inverterHz = 1150.0 + sp * 2850.0 + load * 220.0 - regen * 340.0;
      const subHz = 36.0 + sp * 145.0;

      this.evFrontPhase += this.secPerSample * frontHz;
      if (this.evFrontPhase >= 1.0) this.evFrontPhase -= 1.0;

      this.evRearPhase += this.secPerSample * rearHz;
      if (this.evRearPhase >= 1.0) this.evRearPhase -= 1.0;

      this.evInverterPhase += this.secPerSample * inverterHz;
      if (this.evInverterPhase >= 1.0) this.evInverterPhase -= 1.0;

      this.evSubPhase += this.secPerSample * subHz;
      if (this.evSubPhase >= 1.0) this.evSubPhase -= 1.0;

      // Speed presence gate: near-silent at 0 km/h (true EV character!)
      const moveGate = Math.min(1.0, sp * 14.0);
      const torquePresence = 0.22 + load * 0.85 + regen * 0.68;

      // Smooth electromagnetic harmonics (sine-dominant + warm 2nd/3rd harmonics under load)
      const pf = this.evFrontPhase * TWO_PI;
      const pr = this.evRearPhase * TWO_PI;
      const pi = this.evInverterPhase * TWO_PI;
      const ps = this.evSubPhase * TWO_PI;

      const motorBody =
        (Math.sin(pf) * 0.44 +
          Math.sin(pr) * 0.44 +
          Math.sin(pf * 2.0) * (0.14 + load * 0.16) +
          Math.sin(pr * 3.0) * (0.04 + load * 0.08 + regen * 0.10)) *
        moveGate *
        torquePresence;

      // Subtle low chassis electromagnetic torque hum during hard electric launch
      const launchSub = Math.sin(ps) * (0.12 + load * 0.24) * Math.min(1.0, sp * 8.0) * (1.0 - sp * 0.4);

      // Authentic SiC power electronics inverter whine (subtle & futuristic, rises on accel, drops in regen)
      const invGain = moveGate * (0.025 + load * 0.085 + regen * 0.095) * (0.45 + 0.55 * sp);
      const inverter = (Math.sin(pi) * 0.72 + Math.sin(pi * 1.5) * 0.28) * invGain;

      // Quiet electric cooling fan / pedestrian AVAS whisper at very low speed (< 30 km/h)
      const avasGate = Math.min(1.0, sp * 18.0) * Math.max(0.0, 1.0 - sp * 5.2);
      const avas = (Math.sin(pf * 1.5) * 0.5 + Math.sin(pr * 2.5) * 0.5) * 0.06 * avasGate;

      // Very soft filtered airflow/electromagnetic texture
      const airTex = this.evAirLP.process(this.nextRand()) * 0.015 * (0.15 + sp * 0.85);

      const mixL = Math.tanh((motorBody * 0.56 + launchSub + inverter * 0.95 + avas + airTex) * 0.92);
      const mixR = Math.tanh((motorBody * 0.54 + launchSub + inverter * 1.05 + avas + airTex) * 0.92);

      outL[i] = Number.isFinite(mixL) ? mixL : 0.0;
      if (outR !== outL) {
        outR[i] = Number.isFinite(mixR) ? mixR : 0.0;
      }
    }
  }

  process(_inputs, outputs, parameters) {
    const out = outputs[0];
    if (!out || out.length === 0) return true;

    const outL = out[0];
    const outR = out[1] || out[0];
    const blockSize = outL.length;

    const targetRpm = parameters.rpm[0];
    const targetThrottle = parameters.throttle[0];
    const shiftCut = parameters.shiftCut[0];
    const limiterActive = parameters.limiterActive[0];
    const targetSpeed = parameters.speedNorm[0];
    const targetRegen = parameters.regen[0];

    if (this.isElectric) {
      this.processElectric(outL, outR, blockSize, targetThrottle, targetSpeed, targetRegen);
      return true;
    }

    if (this.prevThrottle - targetThrottle > 0.25 && targetRpm > 4100) {
      this.overrunTimer = 0.65;
    }
    this.prevThrottle = targetThrottle;

    const cylCount = this.cylinders.length;
    if (cylCount === 0) return true;
    const invCyl = 1.0 / cylCount;

    for (let i = 0; i < blockSize; i++) {
      this.smoothRpm += (Math.max(450, targetRpm) - this.smoothRpm) * 0.004;
      this.smoothThrottle += (targetThrottle - this.smoothThrottle) * 0.005;

      let limiterGate = 1.0;
      if (limiterActive > 0.5) {
        this.limiterPhase += this.secPerSample * this.limiterHz;
        if (this.limiterPhase >= 1.0) this.limiterPhase -= 1.0;
        limiterGate = this.limiterPhase < 0.45 ? 0.08 : 1.0;
      }

      let overrunPop = 0.0;
      if (this.overrunTimer > 0.0) {
        this.overrunTimer -= this.secPerSample;
        if (this.smoothThrottle < 0.1 && this.smoothRpm > 3100) {
          if (Math.abs(this.nextRand()) > 0.9986) {
            this.popEnvelope = (1.6 + Math.abs(this.nextRand()) * 2.2) * this.overrunIntensity;
          }
        }
      }
      if (this.popEnvelope > 0.001) {
        overrunPop = this.popEnvelope * this.nextRand();
        this.popEnvelope *= 0.986;
      }

      const cutGate = (1.0 - shiftCut * 0.88) * limiterGate;
      const fuelPower = (0.24 + 0.86 * this.smoothThrottle) * cutGate;

      const white = this.nextRand();
      const intakeNoise = this.intakeLP.process(white) * (0.25 + 1.15 * this.smoothThrottle);
      const crankJitter = this.crankJitterLP.process(this.nextRand() * 0.0028);

      let sumBlock = 0.0;
      let sumIntake = 0.0;
      let sumExtractor = 0.0;
      const spLeft = this.straightPipe.outputLeft;

      for (let c = 0; c < cylCount; c++) {
        const cyl = this.cylinders[c];
        let ph = this.revPhase + cyl.phaseOffset + crankJitter;
        if (ph >= 1.0) ph -= 1.0;
        else if (ph < 0.0) ph += 1.0;

        cyl.update(intakeNoise, spLeft, ph, fuelPower, overrunPop);
        sumBlock += cyl.cylinderWaveguide.outputLeft;
        sumIntake += cyl.intakeWaveguide.outputLeft;
        sumExtractor += cyl.extractorWaveguide.outputRight;
      }

      this.revPhase += this.secPerSample * (this.smoothRpm / 120.0);
      if (this.revPhase >= 1.0) this.revPhase -= 1.0;

      this.straightPipe.step(sumExtractor * invCyl * 2.2, this.muffler.outputLeft);
      this.muffler.step(this.straightPipe.outputRight, this.outlet.outputLeft);
      this.outlet.step(this.muffler.outputRight, 0.0);

      const sIntake = this.dcIntake.process(sumIntake * invCyl) * this.intakeDrive;
      const sBlock = this.dcBlock.process(this.blockLP.process(sumBlock * invCyl)) * this.blockDrive;
      const sOutlet = this.dcOutlet.process(this.outlet.outputRight) * this.outletDrive;

      const mixL = Math.tanh((sOutlet * 1.04 + sIntake * 0.92 + sBlock) * 0.65);
      const mixR = Math.tanh((sOutlet * 0.96 + sIntake * 1.08 + sBlock) * 0.65);

      outL[i] = Number.isFinite(mixL) ? mixL : 0.0;
      if (outR !== outL) {
        outR[i] = Number.isFinite(mixR) ? mixR : 0.0;
      }
    }

    return true;
  }
}

registerProcessor('apex-engine-processor', ApexEngineProcessor);
