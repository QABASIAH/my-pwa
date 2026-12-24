const countEl=document.getElementById('count');
const statusEl=document.getElementById('statusText');
const startBtn=document.getElementById('startBtn');
const stopBtn=document.getElementById('stopBtn');
const resetBtn=document.getElementById('resetBtn');
const slider=document.getElementById('sensitivity');
const sensValue=document.getElementById('sensitivityValue');
let count=0, running=false, audioContext=null, analyser=null, stream=null, raf=null;
let lastHit=0, baseline=0;
const faDigits=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
function threshold(){return 0.035+(100-Number(slider.value))*0.00125}
function updateSensitivity(){let v=Number(slider.value);sensValue.textContent=v<34?'حساسیت کم':v<68?'حساسیت متوسط':'حساسیت زیاد'}
slider.addEventListener('input',updateSensitivity);updateSensitivity();
function updateCount(){countEl.textContent=faDigits(count)}
async function start(){
 if(running)return;
 if(!navigator.mediaDevices?.getUserMedia){statusEl.textContent='مرورگر از میکروفون پشتیبانی نمی‌کند';return}
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  audioContext=new (window.AudioContext||window.webkitAudioContext)();
  const source=audioContext.createMediaStreamSource(stream);
  analyser=audioContext.createAnalyser();analyser.fftSize=1024;analyser.smoothingTimeConstant=.15;
  source.connect(analyser);running=true;lastHit=0;statusEl.textContent='در حال گوش دادن…';
  startBtn.disabled=true;monitor();
 }catch(e){statusEl.textContent='اجازه میکروفون داده نشد'}
}
function monitor(){
 if(!running)return;
 const data=new Uint8Array(analyser.fftSize);analyser.getByteTimeDomainData(data);
 let sum=0;for(let i=0;i<data.length;i++){let x=(data[i]-128)/128;sum+=x*x}
 const rms=Math.sqrt(sum/data.length),now=performance.now();
 if(rms>threshold() && now-lastHit>420){count++;updateCount();lastHit=now;statusEl.textContent='ضربه تشخیص داده شد'}
 else if(now-lastHit>800){statusEl.textContent='در حال گوش دادن…'}
 raf=requestAnimationFrame(monitor);
}
function stop(){
 running=false;if(raf)cancelAnimationFrame(raf);
 if(stream)stream.getTracks().forEach(t=>t.stop());
 if(audioContext){audioContext.close();audioContext=null}
 startBtn.disabled=false;statusEl.textContent='متوقف شد';
}
startBtn.addEventListener('click',start);
stopBtn.addEventListener('click',stop);
resetBtn.addEventListener('click',()=>{count=0;updateCount();statusEl.textContent=running?'در حال گوش دادن…':'آماده شمارش'});
window.addEventListener('pagehide',stop);
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js').catch(()=>{}))}
