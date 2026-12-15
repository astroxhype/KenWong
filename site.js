const sound = document.querySelector('#sound');
let audio;
let master;

// Short, overlapping sine tones with a soft attack and a bell-like decay.
function chime(pitch, delay = 0) {
  if (sound.getAttribute('aria-pressed') !== 'true') return;
  const start = audio.currentTime + delay;
  const tone = audio.createOscillator();
  const volume = audio.createGain();
  tone.frequency.value = pitch;
  volume.gain.setValueAtTime(0, start);
  volume.gain.linearRampToValueAtTime(.065, start + .015);
  volume.gain.exponentialRampToValueAtTime(.0001, start + .9);
  tone.connect(volume).connect(master);
  tone.start(start);
  tone.stop(start + 1);
}

function tick(delay = 0) {
  if (sound.getAttribute('aria-pressed') !== 'true') return;
  const start = audio.currentTime + delay;
  const source = audio.createBufferSource();
  const buffer = audio.createBuffer(1,Math.ceil(audio.sampleRate*.025),audio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random()*2-1;
  const filter = audio.createBiquadFilter();
  const volume = audio.createGain();
  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.value = 2400;
  filter.Q.value = 3;
  volume.gain.setValueAtTime(.0001,start);
  volume.gain.linearRampToValueAtTime(.065,start+.002);
  volume.gain.exponentialRampToValueAtTime(.0001,start+.025);
  source.connect(filter).connect(volume).connect(master);
  source.start(start);
  source.stop(start+.03);
}

sound.onclick = () => {
  if (!audio) {
    audio = new AudioContext();
    master = audio.createGain();
    master.connect(audio.destination);
  }
  const on = sound.getAttribute('aria-pressed') !== 'true';
  master.gain.setTargetAtTime(on ? 1 : 0, audio.currentTime, .01);
  sound.setAttribute('aria-pressed', on);
  document.querySelector('#sound-label').textContent = on ? 'Sound on' : 'Sound off';
  if (on) {
    audio.resume().catch(() => {
      master.gain.setValueAtTime(0, audio.currentTime);
      sound.setAttribute('aria-pressed', 'false');
      document.querySelector('#sound-label').textContent = 'Sound off';
    });
    chime(523);
    chime(784, .09);
  }
};

document.querySelector('#bloom').addEventListener('latch', event => {
  tick();
  if (event.detail === 255) chime(659, .03);
  if (event.detail === 0) chime(196, .015);
});

document.querySelector('#bloom').addEventListener('shades', event => {
  if (event.detail === 'start-on') {
    [294,392,587].forEach((note, i) => chime(note,.05*i));
  } else if (event.detail === 'start-off') {
    tick(0);
  } else if (event.detail === 'impact' || event.detail === 'visor' ||
    event.detail === 'catch') {
    tick(0);
  } else if (event.detail === 'lock') {
    chime(587);
  }
});

const statusText = document.querySelector('#status');
let clearStatus;
document.querySelector('#copy').onclick = () => copyContact('.email a','Copied');
document.querySelector('#discord').onclick = () => copyContact('#discord b','Discord copied');
async function copyContact(selector,message) {
  const address = document.querySelector(selector);
  try {
    await navigator.clipboard.writeText(address.textContent);
    statusText.textContent = message;
    document.querySelector('#bloom').dispatchEvent(new Event('ken-copied'));
    chime(659);
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(address);
    statusText.textContent = 'Select Copy';
  }
  clearTimeout(clearStatus);
  clearStatus = setTimeout(() => statusText.textContent = '', 1800);
};

document.querySelector('#bloom').addEventListener('click', () => {
  [392, 523, 659, 988].forEach((note, i) => chime(note, .07 * i));
});

// A short, tapered light ribbon follows the live distance from Ken to the disclosure.
(() => {
  const panel = document.querySelector('.stack');
  const summary = panel.querySelector('summary');
  const rig = document.querySelector('#rig');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ns = 'http://www.w3.org/2000/svg';
  let frame = 0;
  let stage;
  function stop() {
    cancelAnimationFrame(frame);
    stage?.remove();
    stage = null;
    panel.classList.remove('stack-reveal');
  }
  panel.addEventListener('toggle', () => {
    stop();
    if (reduced.matches || document.documentElement.matches('.opening,.arriving')) return;
    const opening = panel.open;
    if (opening) panel.classList.add('stack-reveal');
    const svg = document.createElementNS(ns,'svg');
    svg.setAttribute('aria-hidden','true');
    svg.classList.add('stack-light');
    stage = svg;
    const threads = Array.from({length:7}, (_,i) => {
      const path = document.createElementNS(ns,'path');
      path.setAttribute('pathLength','1');
      path.style.stroke = i===0 ? 'var(--entry-eye,var(--accent))' : i%2 ? 'var(--accent)' : 'var(--entry-b,var(--accent))';
      path.style.strokeWidth = i===0 ? '1.6px' : '.75px';
      svg.append(path);
      return path;
    });
    document.body.append(svg);
    const start = performance.now();
    function paint(now) {
      const t = Math.min(1,(now-start)/920);
      if (t>=1 || document.hidden || reduced.matches) return stop();
      const rect = summary.getBoundingClientRect();
      const source = rig.getBoundingClientRect();
      const sx = source.left+source.width*.5;
      const sy = source.top+source.height*.5;
      const ex = rect.right-10;
      const ey = rect.top+rect.height*.5;
      const bend = Math.min(90,Math.hypot(ex-sx,ey-sy)*.24);
      threads.forEach((path,i) => {
        const u = Math.min(1,Math.max(0,(t-i*.025)/.82));
        const progress = u*u*(3-2*u);
        const center = opening ? progress : 1-progress;
        const spread = Math.sin(i*2.4+u*3)*bend*.32;
        const tail = (.09+.19*(1-i/7))*Math.sin(Math.PI*u);
        const from = opening ? Math.max(0,center-tail) : center;
        const to = opening ? center : Math.min(1,center+tail);
        path.setAttribute('d','M'+sx+' '+sy+' C'+(sx-bend+spread)+' '+(sy-bend)+' '+(ex-bend-spread)+' '+(ey+bend)+' '+ex+' '+ey);
        path.style.strokeDasharray = (to-from)+' 2';
        path.style.strokeDashoffset = -from;
        path.style.opacity = Math.sin(Math.PI*u)*(i===0?.95:.42);
      });
      frame = requestAnimationFrame(paint);
    }
    frame = requestAnimationFrame(paint);
  });
  window.addEventListener('pagehide',stop);
})();

document.querySelector('#bloom').addEventListener('reactor-start',()=>{
  if(!audio || sound.getAttribute('aria-pressed')!=='true')return;
  chime(196);
  chime(294,.16);
  chime(392,.34);
});
