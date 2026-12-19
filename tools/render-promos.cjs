// Capture with tools/capture-promos.cjs first. Requires @napi-rs/canvas, qrcode and FFmpeg.
const fs = require('node:fs');
const vm = require('node:vm');
const {execFileSync} = require('node:child_process');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const qr=require('qrcode');
const {tmp,fps,films,clamp,ease,sans,serif,text,box,shade,panels,encode}=require('./promo-video.cjs');
const stills=process.argv.includes('--stills');
const videoSite='https://neweffects.vercel.app/';
const songs=[
  ['lottery',1,'喵布布帶來生日驚喜'],['wedding',3,'兩張號碼單，一個求婚的念頭'],
  ['evolution',1,'跟著鋒兄，唱進 2040 年'],['bubu',1,'今天拍賣的，是一根貓毛'],
  ['plumbing',2,'水管也能組樂團'],['century',3,'點亮一百年後的家'],
  ['yearbook',2,'如果紀念冊也會提問'],['prince',1,'塗哥的簽名登上大銀幕'],
  ['legend',0,'一張發票，四扇時間之門']
];
const stage=[['duet',1],['taipei',3],['penguin',2],['third-year',3],['gemini',2],['minimax',0],['agi',1]];
const drama=[['tori',0],['ika',2],['rap',0],['arcade',3]];
// Card changes land on vocal phrases in the original track and the final refrain.
const cuts=[
  [0,'opening'], [3.58,'pv'], ...songs.map(([id,n,copy],i)=>[[6.30,9.46,12.46,14.92,17.92,21.38,24.14,27.48,30.12][i],id,n,copy]),
  [33.08,'music'], ...stage.map(([id,n],i)=>[[36.05,38.76,42,44.93,47.9,50.5,53.2][i],id,n]),
  [55.7,'story'],...drama.map(([id,n],i)=>[[60.12,62.3,64.38,66.47][i],id,n]),
  [68.76,'exam',0,'一百支車隊，同一條起跑線'],[71.43,'exam',11,'鋒兄、喵布布、林三花'],
  [73.05,'exam',18,'資訊處理車隊，出發！'],[74.2,'exam',43,'誰能搶下第一？'],
  [76.54,'engagement',0,'畢業二十年，同一間教室'],[79.05,'engagement',6,'他還留著靠窗的位子'],
  [82.27,'engagement',7,'每個星期五，兩個人的夜市'],[84.12,'engagement',21,'一個約定，能等多久？'],
  [86.42,'end']
];
function independentTitles() {
  const ctx={window:{}};
  vm.runInNewContext(fs.readFileSync('playlist-order.js','utf8'),ctx);
  const pv=fs.readFileSync('pv.js','utf8'), a=pv.indexOf('const SONGS = [');
  const library=vm.runInNewContext(pv.slice(a,pv.indexOf('\n];',a)+3)+';SONGS');
  const groups=ctx.window.SongOrder.categories(library).filter(g=>g.kind==='song');
  if(groups.length!==songs.length||groups.some((group,i)=>group.firstNumber!==42+4*i))
    throw Error('Review featured songs after catalogue changes.');
  return groups.map(g=>g.label);
}
const names=independentTitles();
const gold='#ffda83', pink='#ff99c5', lilac='#cfb5ff';
const platforms={
  web:['網頁版','打開網頁','從一首歌開始',lilac],
  mobile:['手機 App','把舞台','帶著走',pink],
  desktop:['電腦 App','在大螢幕','看見每個故事',gold]
};
async function render(device,art){
  const mobile=device==='mobile',web=device==='web';
  const [label,opening,tag,accent]=platforms[device];
  const w=mobile?720:1280,h=mobile?1280:720;
  const c=createCanvas(w,h),g=c.getContext('2d');
  const screens={};
  const openingFrames=[];
  for(let i=0;i<Math.ceil(cuts[1][0]*fps);i++){
    openingFrames.push(await loadImage(tmp+'/stage-169-'+i+'.jpg'));
  }
  for(const id of ['pv','music','story']) screens[id]=await loadImage(tmp+'/'+device+'-'+id+'.png');
  const code=await loadImage(await qr.toBuffer(videoSite+'about.html',{width:352,margin:3,color:{dark:'#171227'}}));
  const bg=g.createLinearGradient(0,0,w,h);
  bg.addColorStop(0,'#101124');bg.addColorStop(.55,web?'#332257':mobile?'#4a1b42':'#262a52');bg.addColorStop(1,'#120e21');
  function ident(t){
    const x=mobile?42:54,y=mobile?64:55;
    g.save();g.shadowColor='#100b1e';g.shadowBlur=10;
    for(let i=0;i<5;i++){
      const ht=(1+Math.sin(t*7+i)) * 6+[12,26,40,24,11][i];
      box(g,x+i*10,y-ht/2,6,ht,i<3?lilac:pink);
    }
    text(g,'NewEffects',x+62,y-3,30,'white',850,sans,'left');
    text(g,label,w-x,y-2,24,'white',700,sans,'right');
    g.restore();
  }
  function waves(t,cx,cy,width){
    for(let i=0;i<55;i++) {
      const height=6+Math.abs(Math.sin(i+t*5)*Math.sin(i*.16-t*.7))*44;
      box(g,cx+width*(i/55-.5),cy-height/2,4,height,i<27?accent:pink);
    }
  }
  function demonstration(id,t,age) {
    const [head,sub]=id==='pv'?[opening,tag]:id==='music'?['鋒兄音樂劇場','把歌，唱成故事']:['鋒兄劇場','從舞台到賽道'];
    const x=mobile?w/2:260,y=mobile?199:262;
    text(g,head,x,y,mobile?63:59,'white',900,sans,'center',mobile?640:425);
    text(g,sub,x,y+(mobile?84:91),mobile?58:55,accent,900,sans,'center',mobile?640:433);
    waves(t,x,y+172,mobile?310:335);
    if(id==='pv')text(g,'配樂　未完成婚姻論  /  Dannie May',x,mobile?1212:538,21,'#f5eaff',600);
    const screen=screens[id], sw=mobile?344:web?705:694,sh=screen.height*sw/screen.width;
    const left=mobile?(w-sw)/2:505, top=(mobile?430:(h-sh)/2)+78*(1-ease(age/.64))-age*3;
    g.save();g.fillStyle=web?'#cab5ee':'#12111e';g.strokeStyle='#a49abb';g.lineWidth=2;
    g.beginPath();g.roundRect(left-10,top-(web?34:10),sw+20,sh+(web?44:20),mobile?30:14);g.fill();g.stroke();
    if(web){
      for(let i=0;i<3;i++){
        g.fillStyle=['#df7375','#fff0b5','#7dc393'][i];g.beginPath();g.arc(left+12+i*18,top-17,5,0,Math.PI*2);g.fill();
      }
      text(g,'neweffects.vercel.app',left+sw/2,top-20,15,'#231c38',650);
    }else if(!mobile){
      box(g,left-42,top+sh+8,sw+84,12,'#c4c2e6');box(g,left+sw/2-60,top+sh+8,120,7,'#776e96');
    }
    g.beginPath();g.roundRect(left,top,sw,sh,mobile?23:6);g.clip();
    g.drawImage(screen,left,top,sw,sh);g.restore();
  }
  function draw(t) {
    const j=cuts.findLastIndex(s=>s[0]<=t), [start,id,panel,copy]=cuts[j];
    const age=t-start, p=age/((cuts[j+1]?.[0]??90)-start);
    box(g,0,0,w,h,bg);
    if(id==='opening') {
      const frame=openingFrames[Math.round(t*fps)];
      if (mobile) {
        const glow=g.createRadialGradient(360,620,100,360,620,760);
        glow.addColorStop(0,'#67465c');glow.addColorStop(1,'#060e1b');
        box(g,0,0,w,h,glow);
        ident(t);
        text(g,'未完成婚姻論',360,227,77,'#fff',900);
        text(g,'Dannie May',360,331,46,accent,700);
        g.drawImage(frame,0,435,720,405);
        waves(t,360,989,385);
        text(g,'歌 詞   P V     /     1 6 9',360,1090,26,'#eee6ff',550);
      } else {
        g.drawImage(frame,0,0,w,h);
        g.save();g.globalAlpha=clamp((2.87-t)/.38);
        shade(g,561,720,'#0b0d1d00','#060615de');
        text(g,'未完成婚姻論 · Dannie May',640,630,46,'#fff',800);
        g.restore();
      }
      return;
    } else if(screens[id]) demonstration(id,t,age);
    else if(id==='end'){
      const img=art.get('engagement7');
      const scale=mobile?h/720:1;
      g.drawImage(img,(w-1280*scale)/2,0,1280*scale,720*scale);box(g,0,0,w,h,'#10091fc0');
      const cx=mobile?w/2:398;
      text(g,'退 婚 流',cx,mobile?325:285,106,'#ffedcf',900,serif);
      text(g,'在鋒兄劇場，看完整故事',cx,mobile?455:414,34,'white',750);
      text(g,'neweffects.vercel.app',cx,mobile?1100:529,29,accent,700);
      g.drawImage(code,mobile?184:795,mobile?610:190,352,352);
    }else{
      const image=art.get(id+panel), track=songs.findIndex(s=>s[0]===id);
      const section=track>=0?'中文獨立歌曲':stage.some(s=>s[0]===id)?'鋒兄音樂劇場':'鋒兄劇場';
      const hue=id==='exam'?gold:id==='engagement'?'#ffd1af':accent;
      const name=track<0?films[id].title:names[track];
      const scale=1.02+(j%2?p:1-p)*.086;
      if(mobile){
        const sw=1320*scale, sh=sw*9/16;
        g.save();g.beginPath();g.rect(0,191,720,735);g.clip();
        g.drawImage(image,(w-sw)/2,182-(sh-735)*.38,sw,sh);g.restore();
        shade(g,738,928,'#140e2200','#140e22');box(g,0,927,w,h-927,'#140e22');
      }else{
        g.drawImage(image,w*(1-scale)/2,h*(1-scale)/3,w*scale,h*scale);
        shade(g,0,160,'#09061dcc','#09061d00');shade(g,310,720,'#0b091a00','#0c081bfa');
      }
      const x=mobile?44:69;
      const group=section+(track>=0?'    '+String(track+1).padStart(2,'0')+' / 09':id==='engagement'?'    壓軸':'');
      box(g,x,mobile?123:436,5,32,hue);
      text(g,group,x+18,mobile?135:447,24,hue,750,sans,'left');
      const split={lottery:9,exam:10,ika:11}[id];
      const lines=mobile&&split?[name.slice(0,split),name.slice(split)]:[name];
      const y=mobile?945:535;
      const font=id==='engagement'?serif:sans;
      g.save();g.translate(0,21*(1-ease(age/.38)));
      lines.forEach((line,k)=>text(g,line,x,y+74*k,mobile?57:id==='engagement'?87:68,
        'white',900,font,'left',w-2*x));
      if(copy)text(g,copy,x,mobile?y+94+(lines.length-1)*74:634,mobile?32:34,hue,650,sans,'left',w-2*x);
      if(mobile) waves(t,w/2,1203,340);
      g.restore();
    }
    ident(t);
    if(j>1 && age<.15 && (screens[id]||j===2||id==='end')){
      g.save();g.globalAlpha=.35*(1-age/.15);box(g,0,0,w,h,accent);g.restore();
    }
    const opacity=1-clamp((90-t)/.56);
    if(opacity>0){g.save();g.globalAlpha=opacity;box(g,0,0,w,h,'black');g.restore();}
  }
  if(stills) {
    const out=createCanvas(mobile?720:1080,mobile?1280:608),ctx=out.getContext('2d');
    [0,2,3.5,5,7,11,31,35,38,52,58,62,65,70,78,88].forEach((t,i)=>{
      draw(t);ctx.drawImage(c,(i%4)*out.width/4,Math.floor(i/4)*out.height/4,out.width/4,out.width*9/64*(mobile?256/81:1));
    });
    fs.writeFileSync(tmp+'/'+device+'-stills.jpg',out.toBuffer('image/jpeg',91));
  }else{
    const audio=tmp+'/'+device+'.wav';
    // Crossfade over the instrumental break into the last refrain, keeping the original tempo.
    execFileSync('ffmpeg',['-nostdin','-v','error','-y','-i','audio/mikansei-koninron.mp3','-filter_complex',
      '[0:a]asplit=2[a][b];[a]atrim=0:57.5[intro];[b]atrim=146.5:180,asetpts=PTS-STARTPTS[outro];'+
      '[intro][outro]acrossfade=d=1,afade=t=out:st=87:d=3,volume=-10.5dB','-ar','48000',audio]);
    await encode(device,c,90,audio,draw,0);
  }
}
(async()=>{
  const art=new Map();
  for(const id of new Set(cuts.filter(s=>Number.isInteger(s[2])).map(s=>s[1]))){
    const group=await panels(id,cuts.filter(s=>s[1]===id).map(s=>s[2]));
    for(const [key,img] of group)art.set(id+key,img);
  }
  const args=process.argv.slice(2).filter(k=>k!=='--stills');
  for(const device of args.length?args:Object.keys(platforms)) await render(device,art);
})();
