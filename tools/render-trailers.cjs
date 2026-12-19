// Run from the site root: node tools/render-trailers.cjs [--stills] [exam-tv ...]
const {createCanvas, loadImage} = require('@napi-rs/canvas');
const fs=require('node:fs');
const {films,dir,tmp,clamp,ease,sans,serif,text,box,shade,panels,encode}=require('./promo-video.cjs');
const cuts=require('./trailer-cuts.cjs');
const {cueList,mix}=require('./trailer-audio.cjs');
const gold='#ffde9d', cream='#fff3e3', amber='#ffca3c';
const tau=2*Math.PI;
const stills=process.argv.includes('--stills');
function rings(g,x,y,r){
  g.lineWidth=3; g.strokeStyle=gold;
  for(const side of [-1,1]){
    g.beginPath(); g.arc(x+side*r*.68,y,r,0,tau); g.stroke();
    g.beginPath(); g.moveTo(x+side*r*1.65,y);
    g.bezierCurveTo(x+side*130,y+42,x+side*190,y-38,x+side*273,y+4);
    g.strokeStyle='#ef9181'; g.stroke();g.strokeStyle=gold;
  }
}
function flag(g,x,y,w,h){
  for(let i=0;i<w;i++)for(let j=0;j<h;j++) if((i+j)%2===0)box(g,x+i*11,y+j*11,11,11,cream);
}
function title(g,race,x,y,scale){
  g.save();g.translate(x,y);g.scale(scale,scale);
  if (race) {
    g.transform(1,-.045,-.14,1,0,0);
    flag(g,-392,-106,12,4);flag(g,260,-106,12,4);
    text(g,'高考三級',0,-100,108,cream,950);
    text(g,'資訊處理榜首',0,22,128,amber,950);
    box(g,-225,109,450,68,'#d73422');text(g,'鋒 兄 小 劇 場',0,137,43,cream,900);
  }else{
    text(g,'退 婚 流',0,-42,151,cream,900,serif);
    rings(g,0,73,19);
    text(g,'T H E   B R O K E N   E N G A G E M E N T',0,129,21,gold,500,'Baskerville');
  }
  g.restore();
}
function product(g,race,poster,age){
  const enter=ease(age/1.05);
  g.save();
  g.translate(-100*(1-enter),0);
  g.save();
  g.translate(295+175*enter,382);
  g.rotate(age*.42);
  g.beginPath();g.arc(0,0,201,0,tau);g.clip();
  box(g,-201,-201,402,402,'#66728d');
  for(let i=0;i<360;i++){
    g.rotate(tau/360);
    g.fillStyle='hsl('+i+',32%,'+(70+Math.sin(i*.097)*18)+'%)';
    g.fillRect(-3,0,6,202);
  }
  for(let i=52;i<201;i+=3) {
    g.beginPath();g.arc(0,0,i,0,tau);g.strokeStyle='#16172033';g.lineWidth=1;g.stroke();
  }
  g.restore();
  g.transform(1,-.045,0,1,118,109);
  box(g,-18,-8,365,548,'#12111b');box(g,-14,-7,9,540,'#69667b');
  g.drawImage(poster,0,0,344,530);
  g.beginPath();g.rect(0,0,344,78);g.clip();shade(g,0,77,'#ffffff3f','#ffffff00');
  g.restore();
  g.save();g.globalAlpha=clamp(age*3);
  title(g,race,950,247,.65);
  text(g,'DVD  珍藏版',950,420,39,cream);
  text(g,'單片',797,523,34,cream);
  text(g,'NT$'+(race?'333':'520'),1008,508,92,race?amber:gold,900);
  g.restore();
}
function atmosphere(g,time,race,rain) {
  g.save();
  for(let i=0;i<(rain?175:52);i++) {
    const u=(i*373.41+time*(rain?-68:race?-350-i*7:18))%1440;
    const v=(i*189.13+time*(rain?650+i%8*33:race?7:-22))%775;
    g.globalAlpha=(.5+.4*Math.sin(i+time*2))*(rain?.24:race?.31:.6);
    box(g,u<0?u+1440:u,v<0?v+775:v,rain?1:race?13+i%17:2.6,rain?22+i%18:race?1:2.6,rain?'#bddbff':gold);
  }
  g.restore();
}
// Keep the edition visible even when the player chrome is hidden or the clip is downloaded.
function cinemaMark(g,race) {
  const ink=race?amber:gold;
  g.save();
  g.translate(51,44);
  if (race) g.transform(1,0,-.12,1,0,0);
  box(g,0,-17,47,34,ink);
  box(g,3,-9,41,18,'#030305');
  for (let x=4;x<46;x+=9) {
    for (const y of [-15,11]) box(g,x,y,4,4,'#030305');
  }
  text(g,'電影預告',65,-3,30,ink,800,race?sans:serif,'left');
  g.restore();
}
function broadcast(g,race,age,at,k) {
  const right=race?'高考三級資訊處理榜首　鋒兄小劇場':'退婚流';
  g.save();g.shadowColor='#000d';g.shadowBlur=6;
  text(g,right,1226,55,race?25:36,cream,900,race?sans:serif,'right');
  g.restore();
  box(g,52,39,222,44,'#171426df');
  box(g,52,39,6,44,race?amber:'#f88495');
  text(g,'鋒兄劇場　電視劇預告',166,58,20,cream);
  const name=race?({6:'隊長　鋒兄',7:'副隊長　喵布布',8:'隊員　林三花'})[k]
                   :({8:'芷萱　相信紅鸞星',10:'鋒兄　相信偏財運'})[k];
  if (name) {
    const x=61-380*(1-ease(age/.4));
    box(g,x,463,316,62,race?'#012b3def':'#521934ed');
    box(g,x,525,316,4,race?amber:'#f88495');
    text(g,name,x+158,490,30,cream);
  }
}
function subtitle(g,cue,scope) {
  if(!cue)return;
  const lines=cue.text.split('|');
  if(lines.length===3)lines.splice(1,2,lines[1]+'，'+lines[2]);
  const y=scope?574:639;
  shade(g,y-123,scope?634:720,'#00000000','#050419cc');
  g.save();g.shadowColor='black';g.shadowBlur=5;g.shadowOffsetY=2;
  lines.forEach((l,i)=>text(g,l,640,y-(lines.length-1-i)*47,37,'white',750,sans,'center',1130));
  g.restore();
}
async function render(name){
  const shots=cuts[name];
  const [id,mode]=name.split('-'), race=id==='exam', scope=mode==='cinema', tv=mode==='tv';
  const seconds=scope?60:tv?30:15, accent=race?amber:gold;
  const images=await panels(id,shots.map(s=>s[1]));
  const poster=tv?null:await loadImage(dir+'/'+id+'-poster.webp');
  const c=createCanvas(1280,720),g=c.getContext('2d');
  const cues=cueList(id,films[id],shots);
  const vignette=g.createRadialGradient(640,350,175,640,350,810);
  vignette.addColorStop(0,'#00000000');vignette.addColorStop(1,scope?'#0b0a19aa':'#0b0a1955');
  function draw(t) {
    const j=shots.findLastIndex(s=>s[0]<=t);
    const [at,idx,k,headline,sub]=shots[j], age=t-at;
    const end=shots[j+1]?.[0]??seconds, pos=age/(end-at);
    const top=scope?88:0, graphic=typeof k==='string'||headline;
    const zoom=1.02+(scope?.13:.075)*(j%2?1-pos:pos);
    const dx=(j%3===0?.28:.66)*1280*(1-zoom),dy=(race?.39:.32)*720*(1-zoom);
    g.drawImage(images.get(idx),dx,dy,1280*zoom,720*zoom);
    box(g,0,0,1280,720,vignette);
    if(scope) box(g,0,0,1280,720,race?'#09354324':'#451b3624');
    if(graphic){
      g.save();g.globalAlpha=k==='product'?.96:k==='title'?.72:.68;
      box(g,0,0,1280,720,race?'#021825':'#1a0b20');g.restore();
    }
    if(scope||graphic) atmosphere(g,t,race,!race&&!graphic&&[19,20,21,22].includes(idx));
    if(k==='product') product(g,race,poster,age);
    if(k==='title'||k==='opening') {
      const scale=k==='opening'?1+.04*pos:tv?.82+.18*ease(age/.45):.93+pos*.11;
      title(g,race,640,339,scale);
      text(g,tv?'鋒兄劇場　電視劇預告':'鋒 兄 劇 場',640,566,24,cream,600);
    }else if(k==='end'){
      text(g,'鋒 兄 劇 場',640,327,50,cream,800,race?sans:serif);
      text(g,'N e w E f f e c t s',640,409,29,accent,700);
    }else if(headline){
      g.save();g.globalAlpha=ease(age/.48);
      g.translate(0,22*(1-ease(age/.52)));
      if(tv){
        const num=shots.slice(0,j+1).filter(s=>s[3]).length;
        text(g,'第 '+['','一','二','三'][num]+' 幕',640,231,28,accent);
        box(g,604,268,72,4,accent);
      }
      text(g,headline,640,sub?336:360,headline.length>10?68:80,cream,900,race?sans:serif);
      if(sub)text(g,sub,640,436,40,accent,700,race?sans:serif);
      g.restore();
    }
    if(tv&&k!=='title'&&k!=='opening')broadcast(g,race,age,at,k);
    if(mode==='dvd'&&k!=='product'){
      box(g,52,40,222,49,'#130f20dd');text(g,'DVD　單片 '+(race?'333':'520')+' 元',163,61,23,accent);
    }
    if(scope)for(const y of [0,720-top])box(g,0,y,1280,top,'#030305');
    if(tv&&headline&&age<.33) {
      g.save();g.translate(1700*ease(age/.33)-300,0);g.transform(1,0,-.22,1,0,0);
      box(g,0,0,250,720,race?'#f9b728':'#e37881');box(g,270,0,12,720,cream);g.restore();
    }
    subtitle(g,cues.find(c=>t>=c.t-.055&&t<c.t+c.length),scope);
    // Hold the full portrait cover over the wide view without cropping the title.
    if(k==='poster') {
      const height=720-24*ease(pos), width=height*poster.width/poster.height;
      g.save();
      g.shadowColor='#000c';g.shadowBlur=48;
      g.drawImage(poster,(1280-width)/2,(720-height)/2,width,height);
      g.restore();
    }
    const opening=k==='poster'||k==='opening';
    const fade=opening?1-clamp((end-t)/.22):Math.max(1-clamp((seconds-t)/.46),
      scope&&graphic?1-clamp(Math.min(age,end-t)/.24):0);
    if(fade>0){g.save();g.globalAlpha=fade;box(g,0,0,1280,720,'black');g.restore();}
    if(scope) cinemaMark(g,race);
  }
  const cover=mode==='dvd'?13:0;
  if(stills){
    const sheet=createCanvas(1200,900), ctx=sheet.getContext('2d');
    const times=Array.from({length:12},(_,i)=>i*seconds/12);
    times.forEach((t,i)=>{draw(t);ctx.drawImage(c,400*(i%3),225*Math.floor(i/3),400,225)});
    fs.writeFileSync(tmp+'/'+name+'-test.jpg',sheet.toBuffer('image/jpeg',90));
  }else{
    const audio=tmp+'/'+name+'.wav';
    mix(id,mode,cues,shots,seconds,audio);
    await encode(name,c,seconds,audio,draw,cover);
  }
}
(async()=>{
  const args=process.argv.slice(2).filter(k=>k!=='--stills');
  for (const name of args.length?args:Object.keys(cuts)) await render(name);
})();
