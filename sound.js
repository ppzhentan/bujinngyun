// A slowly plucked pentatonic motif and filtered wind. No audio requests.
function createSoundscape(){
  let ctx, master, air, color, timer, muted = true, cancelSuspend;
  let weather = 'peak', step = 0;
  const melody = [0,7,12,14,16,14,12,7,4,2,0,-5,2,7,9,7,12,9,7,4,0];
  const beats = [1.7,.8,1.4,.82,2.6,.62,1.6,3.8,1,.8,2.6,2.4,.8,1.5,.55,2.1,1.5,.85,1.3,2.2,4.5];
  function init(){
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value=0; master.connect(ctx.destination);
    const buf=ctx.createBuffer(2,ctx.sampleRate*6,ctx.sampleRate);
    for(let ch=0;ch<2;ch++){
      const data=buf.getChannelData(ch);
      for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1;
    }
    const src=ctx.createBufferSource();
    src.buffer=buf;src.loop=true;
    color=ctx.createBiquadFilter(); color.type='lowpass'; color.Q.value=-4;
    air=ctx.createGain(); src.connect(color).connect(air).connect(master);
    const lfo=ctx.createOscillator(), depth=ctx.createGain();
    lfo.frequency.value=.106;depth.gain.value=.017;
    lfo.connect(depth).connect(air.gain); lfo.start();src.start();
  }
  function setWeather(scene){
    weather=scene;
    if(!ctx)return;
    const [cutoff,vol]={peak:[760,.104],rain:[4900,.076],snow:[410,.055]}[scene];
    color.frequency.setTargetAtTime(cutoff,ctx.currentTime,.45);
    air.gain.setTargetAtTime(vol,ctx.currentTime,.45);
  }
  function pluck(){
    if(muted)return;
    const t=ctx.currentTime+.03,f=146.832*2**(melody[step]/12);
    [1,2.002,3.007,4.016,5.04,6.07].forEach((ratio,i)=>{
      const voice=ctx.createOscillator(),env=ctx.createGain();
      voice.frequency.setValueAtTime(f*ratio*1.009,t);
      voice.frequency.exponentialRampToValueAtTime(f*ratio,t+.09);
      const level=[.146,.071,.035,.023,.012,.008][i];
      env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(level,t+.012);
      env.gain.exponentialRampToValueAtTime(level*.27,t+.38/(1+i*.33));
      env.gain.exponentialRampToValueAtTime(.00001,t+6/(1+i*.45));
      voice.connect(env).connect(master);voice.start(t);voice.stop(t+6.1);
    });
    timer=setTimeout(pluck,1000*beats[step]);step=(step+1)%melody.length;
  }
  return {setWeather,async start(){
    if(!ctx)init();
    clearTimeout(cancelSuspend);
    await ctx.resume(); muted=false;
    setWeather(weather);master.gain.setTargetAtTime(.62,ctx.currentTime,.09);
    clearTimeout(timer);pluck();
  },stop(){
    muted=true;clearTimeout(timer);
    master.gain.setTargetAtTime(0,ctx.currentTime,.08);
    cancelSuspend=setTimeout(()=>ctx.suspend(),550);
  }};
}
