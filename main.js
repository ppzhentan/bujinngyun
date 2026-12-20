'use strict';
const $=s=>document.querySelector(s);
const body=document.body;
const views=[...document.querySelectorAll('[data-view]')];
const texts={peak:['風無相','雲無常'],rain:['夜雨落','故人遠'],snow:['千山雪','一人行']};
const music=$('#music'), story=$('#story');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let scene='peak',paused=reduce.matches;
function choose(n){
  const selected=views[(n+views.length)%views.length];
  if(scene===selected.dataset.view)return;
  scene=body.dataset.scene=selected.dataset.view;
  views.forEach(btn=>btn.setAttribute('aria-pressed',btn===selected));
  document.querySelectorAll('#verse span').forEach((span,i)=>span.textContent=texts[scene][i]);
  if(!paused)$('#verse').animate([{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],{duration:900});
  $('meta[name=theme-color]').content={peak:'#f6ebd9',rain:'#101b28',snow:'#f6f4f2'}[scene];
  resetSky();
}
views.forEach((button,i)=>button.onclick=()=>choose(i));
function move(delta){choose(views.findIndex(btn=>btn.dataset.view===scene)+delta)}
document.addEventListener('keydown',event=>{
  if(story.open||event.altKey||event.ctrlKey||event.metaKey)return;
  if(['ArrowRight','ArrowLeft'].includes(event.key)){
    event.preventDefault();move(event.key==='ArrowRight'?1:-1);
    if(document.activeElement.closest('nav'))$('nav [aria-pressed=true]').focus();
  }
});
let touch;
$('#scroll').addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
$('#scroll').addEventListener('touchend',e=>{
  if(!touch)return;
  const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
  if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.4)move(dx<0?1:-1);touch=null;
},{passive:true});
$('#read').onclick=()=>story.showModal();
$('#close').onclick=()=>story.close();
story.onclick=e=>{if(e.target===story)story.close()};
const audioButton=$('#audio');
music.volume=.5;
music.onplay=music.onpause=()=>{
  audioButton.setAttribute('aria-pressed',!music.paused);
  audioButton.title=music.paused?'开启声音':'关闭声音';
  $('.audio-text').textContent=music.paused?'听风':'静音';
};
audioButton.onclick=async()=>{
  if(!music.paused)return music.pause();
  try{await music.play()}
  catch(error){
    if(error.name==='AbortError')return;
    audioButton.setAttribute('aria-pressed',false);
    audioButton.title='当前浏览器无法播放声音';
    $('.audio-text').textContent='无声';
  }
};
const full=$('#expand');
function label(button,text){button.title=text;button.setAttribute('aria-label',text)}
if(!document.fullscreenEnabled)full.hidden=true;
full.onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{full.hidden=true}
};
document.addEventListener('fullscreenchange',()=>{
  const on=!!document.fullscreenElement;
  body.classList.toggle('full',on);label(full,on?'退出全屏':'全屏欣赏')
});

// Render the weather in a separate layer. The artwork stays still.
const canvas=$('#wind'),g=canvas.getContext('2d');
let w,h,flakes=[],frame,last=0,time=0;
const random=(a,b)=>a+(b-a)*Math.random();
function seed(initial){
  const p={x:random(-.14,1.17)*w,y:initial?random(0,h):-20,
    a:random(0,6.28),scale:random(.45,1.3),v:random(.65,1.35)};
  if(!initial&&scene==='peak'&&Math.random()<.52){p.x=-22;p.y=random(.12,.8)*h}
  return p;
}
function resetSky(){
  const count=scene==='peak'?Math.max(12,w/80):scene==='rain'?w*h/2300:w*h/5100;
  flakes=Array.from({length:Math.min(count,840)},()=>seed(true));draw(0)
}
function fit(){
  w=canvas.clientWidth;h=canvas.clientHeight;
  const ratio=Math.min(devicePixelRatio||1,1.6);
  canvas.width=w*ratio;canvas.height=h*ratio;g.setTransform(ratio,0,0,ratio,0,0);resetSky();
}
function draw(dt){
  g.clearRect(0,0,w,h);time+=dt;
  if(scene==='peak'){
    for(let i=0;i<4;i++){
      const x=w*(.12+i*.135+.12*Math.sin(.13*time+i)),y=h*(.83-.09*i+.02*Math.cos(time*.2+i));
      g.save();g.translate(x,y);g.scale(w*.31,h*.065);
      const fog=g.createRadialGradient(0,0,0,0,0,1);fog.addColorStop(0,'#fffbf378');fog.addColorStop(1,'#fffbf300');
      g.fillStyle=fog;g.fillRect(-1,-1,2,2);g.restore()
    }
  }
  for(let i=0;i<flakes.length;i++){
    const p=flakes[i],s=p.scale,a=p.a;
    if(scene==='peak'){
      p.x+=dt*(33*p.v+13*Math.cos(a+time*.7));p.y+=dt*(16*p.v+19*Math.sin(time*1.02+a));
      g.save();g.translate(p.x,p.y);g.rotate(.36+.87*Math.sin(time*1.42+a)+a);
      const size=(w<650?.76:1)*s;g.scale(size,size*Math.sin(time*2+a));
      g.fillStyle=i%3?'#a72917':'#dc5431';g.globalAlpha=.35+s*.32;
      g.beginPath();g.moveTo(-6,0);g.quadraticCurveTo(1,-5,7,-1);g.quadraticCurveTo(1,4,-6,0);g.fill();g.restore()
    }else if(scene==='rain'){
      p.x-=dt*188*p.v;p.y+=dt*530*p.v;
      g.strokeStyle='rgba(221,236,255,'+s*.19+')';g.lineWidth=.78*s;
      g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-5*s,p.y+14*s);g.stroke()
    }else{
      p.x+=dt*(9+15*Math.sin(a+time*.84));p.y+=dt*38*p.v;
      g.beginPath();g.arc(p.x,p.y,s*1.95,0,Math.PI*2);
      g.fillStyle='rgba(255,255,255,'+(.4+.35*s)+')';g.fill();
    }
    if(p.y>h+24||p.x>w+30||p.x< -w*.15)flakes[i]=seed(false)
  }
}
function loop(now){
  if(now-last>=1000/36){draw(Math.min(.06,(now-last)/1000));last=now}
  frame=requestAnimationFrame(loop)
}
function motion(){
  cancelAnimationFrame(frame);body.classList.toggle('paused',paused);
  label($('#motion'),paused?'开启动效':'暂停动效');
  if(!paused&&!document.hidden)frame=requestAnimationFrame(loop)
}
$('#motion').onclick=()=>{paused=!paused;motion()};
reduce.addEventListener('change',()=>{paused=reduce.matches;motion()});
document.addEventListener('visibilitychange',motion);
window.addEventListener('resize',fit);fit();motion();
