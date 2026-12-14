const toggle=$('#toggle');
function showMenu(open){
  toggle.setAttribute('aria-expanded',String(open));
  $('#menu').classList.toggle('open',open);
}
document.addEventListener('click',event=>showMenu(toggle.contains(event.target)&&toggle.getAttribute('aria-expanded')!=='true'));
const sections=all('main section');
// Keep the moving highlight local to backgrounds that are on screen.
const fieldObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    entry.target.classList.toggle('visible', entry.isIntersecting);
  }
});
for (const area of [...sections, $('footer')]) {
  const field = document.createElement('div');
  field.className = 'dot-field';
  field.setAttribute('aria-hidden', 'true');
  area.prepend(field);
  fieldObserver.observe(field);
}

const finePointer = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
for (const card of all('.feature, .grid button, figure, .booking, .hours')) {
  let frame;
  card.addEventListener('pointermove', ({clientX, clientY, pointerType}) => {
    if (!finePointer.matches || pointerType === 'touch') return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const rect = card.getBoundingClientRect();
      const x = (clientX - rect.left) / rect.width;
      const y = (clientY - rect.top) / rect.height;
      card.style.setProperty('--x', x * 100 + '%');
      card.style.setProperty('--y', y * 100 + '%');
      if (!card.matches('.booking, .hours')) {
        card.style.setProperty('--rx', (0.5 - y) * 5 + 'deg');
        card.style.setProperty('--ry', (x - 0.5) * 6 + 'deg');
      }
    });
  });
  card.addEventListener('pointerleave', () => {
    cancelAnimationFrame(frame);
    card.style.removeProperty('--rx');
    card.style.removeProperty('--ry');
  });
}
const links=all('nav a[href^="#"]');
function updateNav(){
  const active=sections.filter(s=>s.getBoundingClientRect().top<=innerHeight*.38).pop();
  const id=scrollY+innerHeight>=document.documentElement.scrollHeight-4?'contact':active?.id;
  links.forEach(a=>{
    if(a.hash==='#'+id)a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
  $('header').classList.toggle('solid',scrollY>60);
}
window.addEventListener('scroll',updateNav,{passive:true});
window.addEventListener('resize',updateNav);
updateNav();

function updateClock(){
  const timeZone='Europe/Bucharest';
  const date=new Date();
  const day=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(date.toLocaleDateString('en-US',{timeZone,weekday:'short'}));
  const time=date.toLocaleTimeString('ro-RO',{timeZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const hour=Number(time.split(':')[0]);
  const open=day>0 && hour>=(day<4?10:9) && hour<(day===6?17:19);
  $('time').textContent='Bacău, '+time;
  $('#status span').textContent=open?'Deschis până la '+(day===6?'17:00':'19:00'):'Închis acum. Vezi programul';
  $('#status').classList.toggle('open',open);
}
updateClock();
setInterval(updateClock,10000);
// Trei bucle instrumentale sintetizate local, fără flux audio extern.
const tracks=[
  ['Soho Nights',76,0,[[45,60,64,67,71],[38,60,65,69,72],[43,59,62,65,69],[36,59,62,64,67]]],
  ['After Hours',65,3,[[41,57,60,64,67],[40,55,59,62,67],[38,53,57,60,64],[43,55,59,64,69]]],
  ['Baker Street',91,-2,[[36,55,59,62,64],[45,55,60,64,67],[41,57,60,64,67],[43,59,62,65,69]]]
];
let audio, timer, track=0, step=0;
function tone(note,length,volume,delay=0){
  const at=audio.currentTime+delay;
  const osc=audio.createOscillator(), gain=audio.createGain();
  osc.frequency.value=440*2**((note-69)/12);
  gain.gain.setValueAtTime(0,at);
  gain.gain.linearRampToValueAtTime(volume,at+.025);
  gain.gain.exponentialRampToValueAtTime(.0001,at+length);
  osc.connect(gain).connect(audio.destination);
  osc.start(at);osc.stop(at+length);
}
function beat(){
  const [,bpm,shift,chords]=tracks[track];
  const chord=chords[Math.floor(step/8)%4];
  if(step%8===0||step%8===5)chord.slice(1).forEach((note,i)=>tone(note+shift,3,.038,i*.025));
  if(step%4===0)tone(chord[0]+shift,1.8,.105);
  const lead=[4,0,3,0,0,2,1,0,0,2,3,4,0,0,2,0][(step+track*2)%16];
  if(lead)tone(chord[lead]+12+shift,1.25,.034);
  step++;
  timer=setTimeout(beat,30000/bpm);
}
function play(active){
  clearTimeout(timer);
  if(audio)audio.close();
  audio=null;
  if(active){
    audio=new AudioContext();
    audio.resume();
    beat();
  }
  $('aside').classList.toggle('playing',active);
  $('#playback use').setAttribute('href',active?'#pause':'#play');
  $('#playback').setAttribute('aria-label',active?'Pauză':'Redă');
}
all('.player button').forEach((button,i)=>button.onclick=()=>{
  if(i===1)return play(!audio);
  track=(track+i-1+tracks.length)%tracks.length;
  step=0;
  $('.track strong').textContent=tracks[track][0];
  play(true);
});


