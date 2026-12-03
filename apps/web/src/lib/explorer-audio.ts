import type { VehicleKind } from './store';

export interface ExplorerAudioController {
  update: (enabled: boolean, vehicle: VehicleKind, speedKmh: number, justTransformed: boolean) => void;
  dispose: () => void;
}

/**
 * Synthesizer Web Audio prosedural untuk suara mesin Motor Batak, riak Perahu Solu,
 * serta percikan transisi amfibi tanpa ketergantungan berkas audio eksternal.
 */
export function createExplorerAudioController(): ExplorerAudioController {
  let ctx: AudioContext | null = null;
  let motorOsc: OscillatorNode | null = null;
  let motorGain: GainNode | null = null;
  let boatSource: AudioBufferSourceNode | null = null;
  let boatFilter: BiquadFilterNode | null = null;
  let boatGain: GainNode | null = null;
  let failed = false;

  const ensureContext = () => {
    if (failed || ctx || typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      failed = true;
      return;
    }
    try {
      ctx = new AudioCtx();
      const now = ctx.currentTime;

      // 1. Kanal mesin motor trail (triangle terfilter hangat, modulasi RPM halus)
      motorOsc = ctx.createOscillator();
      motorOsc.type = 'triangle';
      motorOsc.frequency.setValueAtTime(52, now);
      const motorLp = ctx.createBiquadFilter();
      motorLp.type = 'lowpass';
      motorLp.frequency.setValueAtTime(220, now);
      motorGain = ctx.createGain();
      motorGain.gain.setValueAtTime(0, now);
      motorOsc.connect(motorLp);
      motorLp.connect(motorGain);
      motorGain.connect(ctx.destination);
      motorOsc.start(now);

      // 2. Kanal suara air/ombak perahu solu (noise loop terfilter bandpass)
      const bufSize = Math.floor(ctx.sampleRate * 1.5);
      const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.65;
      }
      boatSource = ctx.createBufferSource();
      boatSource.buffer = noiseBuf;
      boatSource.loop = true;
      boatFilter = ctx.createBiquadFilter();
      boatFilter.type = 'bandpass';
      boatFilter.frequency.setValueAtTime(340, now);
      boatFilter.Q.setValueAtTime(1.1, now);
      boatGain = ctx.createGain();
      boatGain.gain.setValueAtTime(0, now);
      boatSource.connect(boatFilter);
      boatFilter.connect(boatGain);
      boatGain.connect(ctx.destination);
      boatSource.start(now);
    } catch {
      failed = true;
    }
  };

  const playTransformSfx = (intoWater: boolean) => {
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = intoWater ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(intoWater ? 440 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(intoWater ? 150 : 480, now + 0.24);
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.055, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(env);
    env.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  };

  return {
    update: (enabled, vehicle, speedKmh, justTransformed) => {
      if (!enabled) {
        if (ctx && motorGain && boatGain) {
          const now = ctx.currentTime;
          motorGain.gain.setTargetAtTime(0, now, 0.05);
          boatGain.gain.setTargetAtTime(0, now, 0.05);
        }
        return;
      }

      ensureContext();
      if (!ctx || !motorOsc || !motorGain || !boatFilter || !boatGain) return;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      const now = ctx.currentTime;
      const spdFrac = Math.min(1, speedKmh / 95);

      if (vehicle === 'motor') {
        motorOsc.frequency.setTargetAtTime(48 + spdFrac * 74, now, 0.06);
        motorGain.gain.setTargetAtTime(0.008 + spdFrac * 0.026, now, 0.06);
        boatGain.gain.setTargetAtTime(0, now, 0.05);
      } else {
        motorGain.gain.setTargetAtTime(0, now, 0.05);
        boatFilter.frequency.setTargetAtTime(280 + spdFrac * 360, now, 0.08);
        boatGain.gain.setTargetAtTime(0.006 + spdFrac * 0.032, now, 0.08);
      }

      if (justTransformed) {
        playTransformSfx(vehicle === 'perahu');
      }
    },
    dispose: () => {
      try {
        motorOsc?.stop();
        boatSource?.stop();
        void ctx?.close();
      } catch {
        // Abaikan error saat teardown context
      }
      ctx = null;
    },
  };
}
