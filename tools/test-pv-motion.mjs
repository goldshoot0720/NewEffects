// Exercise the actual stage renderer at two beats, independent of camera movement.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const read=file=>fs.readFileSync(new URL('../'+file,import.meta.url),'utf8');
const gallery=JSON.parse(read('assets/ref/cast/cast.json'));
const pv=read('pv.js');
const songs=vm.runInNewContext(pv.slice(pv.indexOf('const SONGS = ['),pv.indexOf('\n];',pv.indexOf('const SONGS = ['))+3)+';SONGS');
const scope={window:{}};
vm.runInNewContext(read('playlist-order.js'),scope);
const tracks=scope.window.SongOrder.categories(songs).flatMap(g=>g.items);
const checked=new Set();
const fullBody={ameagari:[0,3],bluelock:[0,24],hatsuboshi:[0,14],blitzwing:[0,5],baka:[3,7]};
for(const [key,[first,last]] of Object.entries(fullBody)){
  for(let i=first;i<=last;i++){
    const member=gallery[key][i];
    assert.equal(member.file,key+'-'+i+'-full.png');
    assert.ok(member.intact,member.file+' must be rendered intact');
  }
}
const motion=[];
const render=vm.runInNewContext(pv.slice(pv.indexOf('function danceState('),pv.indexOf('function dancerPad('))+ `
  (meta,t)=>drawDancer(0,100,500,420,{...danceState(0,t),actor:{meta,img:{width:meta.w,height:meta.h}}})
`,{
  beatPos:t=>t,energy:()=>.85,frac:t=>t-Math.floor(t),
  g:{drawImage(){},save(){},restore(){},beginPath(){},ellipse(){},fill(){}},
  SpriteRig:{draw(ctx,img,x,y,h,state){motion.push([state.hop,state.tilt,state.squash]);}}
});
const frozen=[];
for(const [i,track] of tracks.entries()){
  const ids=track.cast.map(([sheet,index,name])=>{
    if(sheet==='seika' && [0,1,9].includes(index)) return 'Liam';
    return name?.replace(/（(?:幼少|幼年|少年|青年|老年)期）$/,'') || sheet+'-'+index;
  });
  assert.equal(new Set(ids).size,ids.length,'Duplicate identity on track '+(i+1));
  for(const [sheet,index] of track.cast){
    motion.length=0;
    const member=gallery[sheet][index];
    if(!checked.has(member.file)){
      const png=fs.readFileSync(new URL('../assets/ref/cast/'+member.file,import.meta.url));
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[member.w,member.h],member.file);
      checked.add(member.file);
    }
    render(member,0);
    render(member,.5);
    if(motion.length!==2||motion[0].every((n,j)=>n===motion[1][j])){
      frozen.push(i+1);
      break;
    }
  }
}
assert.ok(!frozen.length,'Static characters on tracks '+frozen.join(', '));
console.log('Stage motion verified on tracks 1–'+tracks.length);
