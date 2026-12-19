// Shared picture and encoding utilities for the About page. Requires @napi-rs/canvas and ffmpeg.
const {createCanvas} = require('@napi-rs/canvas');
const {once} = require('node:events');
const {spawn} = require('node:child_process');
const fs = require('node:fs');
const {films, loadPanels} = require('./render-theater-code.cjs');
const dir = 'assets/promo', tmp = '.zwork/previews', fps = 24;
fs.mkdirSync(tmp,{recursive:true});
const clamp = p=>Math.min(1,Math.max(0,p));
const ease = p=>1-(1-clamp(p))**3;
const sans='Noto Sans TC', serif='Noto Serif TC';
function text(g,s,x,y,size,color='#fff',weight=800,font=sans,align='center',width=1180){
  g.fillStyle=color;
  g.font=weight+' '+size+'px "'+font+'"';
  g.textAlign=align;
  g.textBaseline='middle';
  g.fillText(s,x,y,width);
}
function box(g,x,y,w,h,color) {
  g.fillStyle=color; g.fillRect(x,y,w,h);
}
function shade(g,y1,y2,start,end){
  const c=g.createLinearGradient(0,y1,0,y2);
  c.addColorStop(0,start); c.addColorStop(1,end);
  box(g,0,y1,g.canvas.width,y2-y1,c);
}
async function panels(id,indices) {
  const source = await loadPanels(id);
  const images = new Map();
  for (const i of new Set(indices)) {
    const [sheet,,,,,x,y,w,h] = films[id].art.camera[i];
    const image=source.sheet(sheet);
    const c=createCanvas(1280,720), g=c.getContext('2d');
    g.imageSmoothingQuality='high';
    g.drawImage(image,x*image.width,y*image.height,w*image.width,h*image.height,0,0,c.width,c.height);
    images.set(i,c);
  }
  return images;
}
async function encode(name,c,seconds,audio,draw,posterTime) {
  const out = tmp+'/'+name+'.webm';
  const encoder=spawn('ffmpeg', ['-nostdin','-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s:v',
    c.width+'x'+c.height,'-framerate',fps,'-i','pipe:0','-i',audio,'-vf',
    'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709',
    '-color_trc','bt709','-c:v','libvpx-vp9','-deadline','good','-cpu-used','5','-threads','4',
    '-row-mt','1','-tile-columns','1','-b:v','0','-crf','29','-g',fps*2,'-c:a','libopus','-b:a','128k',out],
    {stdio:['pipe','ignore','inherit']});
  const done=once(encoder,'close');
  for(let i=0;i<seconds*fps;i++){
    draw(i/fps);
    if(i===Math.round(posterTime*fps)) fs.writeFileSync(tmp+'/'+name+'.jpg',c.toBuffer('image/jpeg',92));
    if(!encoder.stdin.write(c.data())) await once(encoder.stdin,'drain');
    if(i%(15*fps)===0) console.log(name,i/fps);
  }
  encoder.stdin.end();
  if((await done)[0]!==0) throw Error('ffmpeg failed: '+name);
  for(const ext of ['webm','jpg']) fs.renameSync(tmp+'/'+name+'.'+ext,dir+'/'+name+'.'+ext);
}
module.exports={dir,tmp,fps,films,clamp,ease,sans,serif,text,box,shade,panels,encode};
