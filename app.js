
'use strict';
function el(id){return document.getElementById(id)}

// Navigation
document.querySelectorAll('.nav-btn').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
    document.getElementById(btn.dataset.target).classList.add('active');
  });
});

// Theme
const themeToggle = el('themeToggle');
themeToggle.addEventListener('click', ()=>{
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  document.documentElement.setAttribute('data-theme', isDark ? '' : 'dark');
  themeToggle.textContent = isDark ? '🌙' : '☀️';
});
if(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches){
  document.documentElement.setAttribute('data-theme','dark'); themeToggle.textContent='☀️';
}

// Prayer times
let currentTimings = null, nextPrayerTimeout = null;
async function fetchPrayerTimes(lat, lon){
  try{
    const url = `https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lon}&method=2`;
    const res = await fetch(url);
    const data = await res.json();
    if(data && data.data && data.data.timings){ currentTimings = data.data.timings; renderTimings(currentTimings); computeNextPrayer(currentTimings); }
    else el('lokasiText').textContent = 'Gagal mengambil jadwal.';
  }catch(e){ el('lokasiText').textContent = 'Error: '+e.message; }
}
function renderTimings(timings){ const list=el('timings'); list.innerHTML=''; const order=['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha']; order.forEach(k=>{ if(timings[k]){ const li=document.createElement('li'); li.textContent=`${k}: ${timings[k]}`; list.appendChild(li); } });}
function computeNextPrayer(timings){
  if(!timings) return;
  const now=new Date(); let nextName=null,nextTime=null;
  const prayOrder=['Fajr','Dhuhr','Asr','Maghrib','Isha'];
  for(const p of prayOrder){
    if(!timings[p]) continue;
    const parts=timings[p].split(':'); let t=new Date(now.getFullYear(),now.getMonth(),now.getDate(),parseInt(parts[0]),parseInt(parts[1]));
    if(t>now){ nextName=p; nextTime=t; break; }
  }
  if(!nextName && timings.Fajr){
    const parts=timings.Fajr.split(':'); nextTime=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1,parseInt(parts[0]),parseInt(parts[1])); nextName='Fajr';
  }
  if(nextName){ el('nextName').textContent = nextName + ' — ' + nextTime.toLocaleTimeString(); startCountdown(nextTime); }
}
function startCountdown(target){ if(nextPrayerTimeout) clearInterval(nextPrayerTimeout); function update(){ const diff=target-new Date(); if(diff<=0){ el('countdownTimer').textContent='00:00:00'; clearInterval(nextPrayerTimeout); return;} const h=Math.floor(diff/3600000); const m=Math.floor((diff%3600000)/60000); const s=Math.floor((diff%60000)/1000); el('countdownTimer').textContent=String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0'); } update(); nextPrayerTimeout=setInterval(update,1000); }

function initLocationAndTimes(){ if(!navigator.geolocation){ el('lokasiText').textContent='Geolocation tidak tersedia.'; return; } navigator.geolocation.getCurrentPosition(pos=>{ const lat=pos.coords.latitude, lon=pos.coords.longitude; el('lokasiText').textContent=`Lokasi: ${lat.toFixed(4)}, ${lon.toFixed(4)}`; fetchPrayerTimes(lat,lon); computeQibla(lat,lon); el('coords').textContent = lat.toFixed(4)+', '+lon.toFixed(4); }, err=>{ el('lokasiText').textContent='Izin lokasi ditolak atau tidak tersedia.'; }, {enableHighAccuracy:true, timeout:10000}); }
el('refreshTimes').addEventListener('click', ()=>{ initLocationAndTimes(); });
initLocationAndTimes();

// Quran
async function loadSurahOptions(){ try{ const res = await fetch('https://api.quran.gading.dev/surah'); const data = await res.json(); const sel = el('surahSelect'); sel.innerHTML=''; data.data.forEach(s=>{ const opt=document.createElement('option'); opt.value=s.number; opt.textContent=s.number+'. '+s.name.transliteration.id; sel.appendChild(opt); }); }catch(e){ el('quranContent').textContent='Gagal memuat daftar surah.'; } }
async function loadSurah(){ const num = el('surahSelect').value; if(!num) return; el('quranContent').innerHTML='Memuat...'; try{ const res = await fetch(`https://api.quran.gading.dev/surah/${num}`); const data = await res.json(); const verses = data.data.verses; el('quranContent').innerHTML = verses.map(v=>`<div class="verse"><div class="verse-num">(${v.number.inSurah})</div><div class="arab">${v.text.arab}</div><div class="transliteration">${v.text.transliteration.en}</div><div class="translation">${v.translation.id}</div></div>`).join(''); }catch(e){ el('quranContent').textContent='Gagal memuat surah: '+e.message; } }
el('loadSurah').addEventListener('click', loadSurah); loadSurahOptions();

// Tasbih
const modes = { subhanallah: 'Subhanallah', alhamdulillah: 'Alhamdulillah', allahuakbar: 'Allahu Akbar' };
let currentMode='subhanallah', count=0, historyStack=[];
function updateTasbihUI(){ el('count').textContent=count; el('modeName').textContent=modes[currentMode]; document.querySelectorAll('.mode-btn').forEach(b=>b.classList.toggle('active', b.dataset.mode===currentMode)); }
document.querySelectorAll('.mode-btn').forEach(b=>{ b.addEventListener('click', ()=>{ currentMode=b.dataset.mode; count=0; historyStack=[]; updateTasbihUI(); }); });
el('increment').addEventListener('click', ()=>{ historyStack.push(count); count++; updateTasbihUI(); });
el('undo').addEventListener('click', ()=>{ if(historyStack.length) count=historyStack.pop(); updateTasbihUI(); });
el('reset').addEventListener('click', ()=>{ count=0; historyStack=[]; updateTasbihUI(); });
updateTasbihUI();

// Qibla
function computeQibla(lat, lon){
  const kaabaLat = 21.422487 * Math.PI/180;
  const kaabaLon = 39.826206 * Math.PI/180;
  const phi1 = lat * Math.PI/180; const lambda1 = lon * Math.PI/180;
  const y = Math.sin(kaabaLon - lambda1) * Math.cos(kaabaLat);
  const x = Math.cos(phi1)*Math.sin(kaabaLat) - Math.sin(phi1)*Math.cos(kaabaLat)*Math.cos(kaabaLon - lambda1);
  let brng = Math.atan2(y,x) * 180/Math.PI; brng = (brng + 360) % 360;
  el('qiblaDeg').textContent = brng.toFixed(2); return brng;
}
const canvas = el('compass'); const ctx = canvas.getContext('2d');
function drawCompass(rotationDeg, qiblaDeg){
  const w=canvas.width,h=canvas.height,cx=w/2,cy=h/2,r=Math.min(w,h)/2-10;
  ctx.clearRect(0,0,w,h);
  ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2); ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--card'); ctx.fill();
  ctx.save(); ctx.translate(cx,cy); ctx.rotate((rotationDeg||0)*Math.PI/180);
  ctx.beginPath(); ctx.moveTo(0,-r+10); ctx.lineTo(8,-r+30); ctx.lineTo(-8,-r+30); ctx.closePath(); ctx.fillStyle='#c33'; ctx.fill(); ctx.restore();
  const angle = ((qiblaDeg - (rotationDeg||0)) * Math.PI/180);
  ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(cx + Math.sin(angle)*(r-30), cy - Math.cos(angle)*(r-30)); ctx.strokeStyle='#2a9d8f'; ctx.lineWidth=4; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx,cy,6,0,Math.PI*2); ctx.fillStyle='#333'; ctx.fill();
}
let currentRotation=0;
el('startKiblat').addEventListener('click', ()=>{
  el('kiblatInfo').textContent='Mencoba akses sensor...';
  if(window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function'){
    DeviceOrientationEvent.requestPermission().then(res=>{ if(res==='granted') startOrientation(); else el('kiblatInfo').textContent='Izin sensor ditolak.' }).catch(err=> el('kiblatInfo').textContent='Error permission: '+err.message);
  } else if(window.DeviceOrientationEvent){ startOrientation(); }
  else el('kiblatInfo').textContent='Perangkat tidak mendukung sensor orientasi.';
});
function startOrientation(){ window.addEventListener('deviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation', (ev)=>{ const alpha = ev.alpha; if(alpha===null) return; const heading = 360 - alpha; currentRotation = heading; const qibla = parseFloat(el('qiblaDeg').textContent) || 0; drawCompass(heading, qibla); }); el('kiblatInfo').textContent='Sensor aktif. Putar perangkat untuk melihat arah.'; }

window.addEventListener('offline', ()=>{ console.log('Offline mode'); });
