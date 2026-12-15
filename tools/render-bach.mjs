// J.S. Bach, WTC I, Prelude in C major, BWV 846, mm. 1–18.
// Music-box adaptation of the 1866 Franz Kroll edition. See README.md.
// node score/render-bach.mjs /tmp/bach.wav
import { writeFileSync } from 'node:fs';

const [, , dest] = process.argv;
if (!dest || !dest.endsWith('.wav')) throw Error('Pass an output .wav path');

// Five distinct positions of each broken chord in score order.
const bars = [
  'C4 E4 G4 C5 E5', 'C4 D4 A4 D5 F5', 'B3 D4 G4 D5 F5', 'C4 E4 G4 C5 E5',
  'C4 E4 A4 E5 A5', 'C4 D4 F#4 A4 D5', 'B3 D4 G4 D5 G5', 'B3 C4 E4 G4 C5',
  'A3 C4 E4 G4 C5', 'D3 A3 D4 F#4 C5', 'G3 B3 D4 G4 B4',
  'G3 Bb3 E4 G4 C#5', 'F3 A3 D4 A4 D5', 'F3 Ab3 D4 F4 B4', 'E3 G3 C4 G4 C5',
  'E3 F3 A3 C4 F4', 'D3 F3 A3 C4 F4', 'G2 D3 G3 B3 F4',
];
const midi = name => {
  const [, letter, accidental, octave] = name.match(/^([A-G])([#b]?)(\d)$/);
  return 12 * (+octave + 1) + 'C D EF G A B'.indexOf(letter) + ({'':0,b:-1,'#':1})[accidental];
};
const beat = 60 / 54;
const rate = 48000;
const frames = Math.round(bars.length * 4 * beat * rate);
const stereo = [new Float32Array(frames), new Float32Array(frames)];

// Decaying tines with a soft attack. Low notes retain more resonance.
function pluck(pitch, time, strength, held) {
  const hz = 440 * 2 ** ((pitch - 69) / 12);
  const life = (held ? .77 : .47) * (330 / hz) ** .21;
  const pan = Math.tanh((pitch - 64) / 17) * .27;
  const left = Math.sqrt(.5 - .5 * pan), right = Math.sqrt(.5 + .5 * pan);
  const gain = strength * (330 / hz) ** .19;
  const start = Math.round(time * rate);
  // Each oscillator uses the same pitch source. The upper modes decay faster.
  const modes = [
    [1, 1, 1], [1.0017, .18, .83], [2.002, .21, .58],
    [3.009, .064, .36], [4.13, .043, .22], [6.71, .021, .12]
  ];
  for (const [ratio, level, length] of modes) {
    const w = 2 * Math.PI * hz * ratio / rate;
    const decay = Math.exp(-1 / (rate * life * length));
    const a = decay * Math.cos(w), b = decay * Math.sin(w);
    const duration = Math.ceil(11 * rate * life * length);
    const attack = .012 * rate;
    let x = level * gain, y = 0;
    for (let k=0, j=start; k<duration; k++, j++) {
      // Carry each decay through the loop boundary instead of fading to silence.
      if (j === frames) j = 0;
      const v = k < attack ? y * (.5 - .5 * Math.cos(Math.PI * k / attack)) : y;
      stereo[0][j] += v * left;
      stereo[1][j] += v * right;
      [x, y] = [x*a - y*b, x*b + y*a];
    }
  }
}

const levels = [.86,.68,.73,.8,.86,.65,.7,.74];
bars.forEach((bar, i) => {
  const pitches = bar.split(' ').map(midi);
  const dynamics = 1 - .065 * Math.cos(2 * Math.PI * i / 6);
  for (let n=0;n<16;n++) {
    const slot = n % 8;
    const p = pitches[[0,1,2,3,4,2,3,4][slot]];
    const gain = dynamics * levels[slot] * (n < 8 ? 1 : .93);
    pluck(p, (i*4+n/4)*beat, gain, slot < 2);
  }
});

// Short diffuse stereo reflections with circular addressing.
for (const [ch, signal] of stereo.entries()) {
  const dry = signal.slice();
  for (let k=0;k<32;k++) {
    const dt = .021 + .011*k + .0014*Math.sin(7*k+ch*2);
    const gain = .061 * Math.exp(-dt/.15) * (k%2 ? -1 : 1);
    for (let i=0,j=Math.round(dt*rate);i<frames;i++,j++) {
      if (j === frames) j=0;
      signal[j] += dry[i]*gain;
    }
  }
}

let peak=0, energy=0;
for (const signal of stereo) for (const v of signal) {
  peak = Math.max(peak, Math.abs(v));
  energy += v*v;
}
const scale = Math.min(.78/peak, .076/Math.sqrt(energy / (frames*2)));
const wav = Buffer.alloc(44+frames*4);
wav.write('RIFF');
wav.writeUInt32LE(wav.length-8,4);
wav.write('WAVEfmt ',8);
wav.writeUInt32LE(16,16);
wav.writeUInt16LE(1,20);
wav.writeUInt16LE(2,22);
wav.writeUInt32LE(rate,24);
wav.writeUInt32LE(rate*4,28);
wav.writeUInt16LE(4,32);
wav.writeUInt16LE(16,34);
wav.write('data',36);
wav.writeUInt32LE(wav.length-44,40);
for (let j=0;j<frames;j++) for (let c=0;c<2;c++) {
  wav.writeInt16LE(Math.round(stereo[c][j]*32767*scale),44+4*j+2*c);
}
writeFileSync(dest, wav);
console.log({seconds:frames/rate, peak:peak*scale});
