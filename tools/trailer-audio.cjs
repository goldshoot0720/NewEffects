// Mix only the selected Mandarin cues. Keep the original source stems outside the site.
// Override the local mastering paths with EXAM_VOCALS / ENGAGEMENT_VOCALS when rebuilding.
const {execFileSync} = require('node:child_process');
const {sin, exp, min, max, floor, round, PI} = Math;
const rate = 48000, tau = 2 * PI;
const sources = {
  engagement: process.env.ENGAGEMENT_VOCALS || '.zwork/engagement-couple/final/feng-engagement-dialogue.m4a',
  exam: process.env.EXAM_VOCALS || '.zwork/exam-languages/stems/original/vocals.wav'
};
function readVoice(id) {
  const b = execFileSync('ffmpeg',['-v','error','-nostdin','-i',sources[id],'-ac','1','-ar',rate,'-f','f32le','-'],
    {maxBuffer: 150e6});
  return new Float32Array(b.buffer, b.byteOffset, b.length / 4);
}

// Exam captions are snapped to storyboard beats. The stem has longer syllable tails.
const examVoice = [
  [.75,6.31],[6.40,9.79],[11.08,12.08],[16,17.19],[20.88,22.5],[25.53,27.89],
  [31.29,32.35],[36.56,37.6],[40.93,43.14],[45.5,48.97],[49.08,53.93],[59.9,63.4],
  [65.54,69.22],[69.49,74.36],[77.21,84.3],[86.15,89.86],[90.28,95.24],[97.29,103.95],
];
function cueList(id, film, shots) {
  return shots.filter(s=>Number.isInteger(s[2])).map(([t,,k])=>{
    const [a,b,text] = film.cues[k];
    const [from,to]=id==='exam'?examVoice[k]:[a/film.fps,b/film.fps];
    return {t:t+.12, from, length:to-from, text, k};
  });
}
function mix(id, mode, cues, shots, seconds, file) {
  const voice = readVoice(id);
  const n = seconds * rate;
  const music = new Float32Array(n), spoken = new Float32Array(n), duck = new Float32Array(n);
  const race = id === 'exam', scope = mode === 'cinema', tv = mode === 'tv';
  let seed = 74531;
  function noise() {
    seed = (Math.imul(1664525,seed)+1013904223) >>> 0;
    return seed / 2147483648 - 1;
  }
  function sound(at,len,volume,wave) {
    const start = round(at*rate), count = round(rate*len);
    for (let i=max(-start,0);i<min(count,n-start);i++) {
      music[start+i] += volume * wave(i/rate,i/count) * min(1,i/180,(count-i)/620);
    }
  }
  let prev = 0;
  for (const {t,from,length,text} of cues) {
    if (t < prev || t+length>seconds) throw Error('Overlapping dialogue: '+text);
    prev = t+length;
    const start = round(rate*t), first = round(rate*from), size = round(length*rate);
    const clip = voice.subarray(first,first+size);
    let energy=0;
    for (const v of clip) energy += v*v;
    const rms = Math.sqrt(energy / size);
    if (!(rms>.001)) throw Error('Missing voice: '+text);
    const gain = min(8, .124/rms);
    for(let i=0;i<size;i++) spoken[start+i] = gain * clip[i] * min(1,i/380,(size-i)/560);
    for(let i=-9600;i<size+18240;i++){
      const j=start+i;
      if(j>=0&&j<n) duck[j]=max(duck[j], min(1,(i+9600)/9600,(size+18240-i)/18240));
    }
  }

  // Four-bar motifs. The film cues build from isolated notes to an octave ostinato.
  const chords = race ? [[38,45,50,53,57],[34,41,50,53,58],[41,48,53,57,60],[36,43,48,52,55]]
                       : [[45,52,60,64,71],[41,48,57,60,67],[36,43,55,60,64],[43,50,59,62,69]];
  const beat = race ? (scope?.395:.375) : (scope?.76:tv?.536:.465);
  const begin = scope ? (race?3.4:10) : 0;
  const climax = shots.find(s=>s[2]==='title'||s[2]==='product')[0];
  const hz = midi => 440 * 2**((midi-69)/12);
  function note(at,key,scale,vol) {
    const w=tau*hz(key);
    sound(at,scale*2.7,vol,(t,p)=>{
      const a=t*w;
      return (sin(a)+.35*sin(2.002*a)*exp(-t*3)+.22*sin(3.005*a)*exp(-t*5)+.25*sin(a*1.004))
        * exp(-3.4*p)*(1-p)*min(1, t*160);
    });
  }
  function pad(at,ch,duration,vol) {
    for (const key of ch.slice(1)) {
      const w = tau*hz(key);
      sound(at,duration,vol,(t,p)=>
        (sin(w*t)+.48*sin(w*1.003*t+.08*sin(29*t))+.25*sin(2*w*t))*sin(PI*p)**.8);
    }
  }
  function hit(at,vol) {
    sound(at,1.7,vol,t=>sin(tau*(47*t+3.9*(1-exp(-28*t))))*exp(-4*t)+.34*noise()*exp(-35*t));
  }
  function sweep(at,vol,duration=.64){
    let low=0;
    sound(at-duration*.75,duration,vol,(t,p)=>{
      low=low*.91+noise()*.09;
      return (low*2.8+.18*sin(tau*(72*t+t*t*110)))*sin(PI*p)**3;
    });
  }
  function engine(at,len) {
    let phase = 0, low = 0;
    sound(at,len,.092,(t,p)=>{
      low=.95*low+.05*noise();
      phase+=tau*(44+88*p+15*(p*3%1)+4*low)/rate;
      return sin(PI*p)*(.5*sin(phase)+.43*sin(2*phase)+.28*sin(4*phase)+low+noise()*.064);
    });
  }
  for (let j=0;begin+j*beat<climax-.32;j++){
    const at = begin+j*beat, bar=floor(j/4), pos=j%4, ch=chords[bar%4];
    let level = scope ? .6+.55*at/seconds : .9;
    if (scope && !race && at>40 && at<48) level *= .33;
    if (scope && at>climax-2.4) continue;
    if (!pos) {
      pad(at-.15,ch,beat*5,.021*level);
      hit(at,.12*level);
    }
    const step = (race||!scope||at>25)?2:1;
    for(let b=0;b<step;b++){
      const key = ch[[2,1,3,4,3,1,2,3][(pos*step+b)%8]];
      if(!scope || race || at<40 || at>48) note(at+b*beat/step,key+(race?0:12),beat*(race?.85:1.5),level*(b?.036:.065));
    }
    const w=tau*hz(ch[0]-(race?0:12));
    sound(at,beat*.94,.095*level,(t,p)=>(sin(w*t)+.33*sin(2*w*t))*(1-p)**.5);
    if (!scope||at>(race?12:29)) {
      if (pos%2===0 || race && pos===3) hit(at,.14*level);
      if (pos%2===1) sound(at,.27,.063*level,t=>(noise()+.66*sin(tau*182*t))*exp(-t*16));
      sound(at+beat/2,.14,level*.032,t=>noise()*exp(-32*t));
    }
  }
  if (race) {
    (scope?[0,5.8,15.3,24.6,35.8,42.9,48.3]:tv?[0,6,15,23.5]:[0,7.5]).forEach(at=>engine(at,3.9));
    if(scope) for(let i=0;i<3;i++) note(.2+i*1.1,81,.142,.09);
  } else if(scope){
    for(const at of [0,45]){
      let low=0;
      sound(at,at?8:10,.065,(t,p)=>{
        low=.89*low+.11*noise();
        return (low+noise()*.16)*sin(PI*p)**.5;
      });
    }
    [0,2.9,6.55,44.9,49.75].forEach((at,i)=>note(at,[76,71,69,64,72][i],1.9,.092));
    for(let i=0;i<7;i++) sound(41.4+i,.1,.08,t=>(noise()*.5+sin(8420*t))*exp(-76*t));
  }
  for (const [t,,key,label] of shots) {
    if(t && (label||key==='title'||key==='product'||key==='end')){
      sweep(t,.13,.95); hit(t,.21);
    } else if(scope && t>climax-5 && t<climax) sweep(t,.076,.45);
  }
  pad(climax-.1,chords[2],seconds-climax,.034);
  chords[2].forEach((key,i)=>note(climax+.135*i,key+12,2.1,.09));
  // Offset short reflections for a stereo space behind the dry, centred dialogue.
  const out = new Float32Array(2*n);
  for(let i=0;i<n;i++) {
    const level = (1-.57*duck[i])*min(1,(n-i)/(rate*.68));
    for(let c=0;c<2;c++){
      const early = music[i-(c?1429:977)]||0, late = music[i-(c?13924:11130)]||0;
      out[2*i+c]=.94*Math.tanh(spoken[i]+level*(music[i]+.21*early+.17*late));
    }
  }
  execFileSync('ffmpeg',['-v','error','-y','-f','f32le','-ar',rate,'-ac','2','-i','-','-af',
    'alimiter=limit=0.93:attack=3:release=90:level=false:latency=true',file],{input:Buffer.from(out.buffer)});
}
module.exports = {cueList,mix};
