const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];

$('#intro').onclick = event => event.currentTarget.remove();
$('#intro').onanimationend = event => {
  if (event.animationName === 'leave') event.currentTarget.remove();
};

const services = [
  ['Tuns modern', '35 - 45 min', '80', 'Zero fade cu trecere fină de la piele spre lungimea aleasă. Include spălat și styling.'],
  ['Tuns clasic', '30 min', '60 - 80', 'Păstrăm puțină lungime și pe laterale, fără să coborâm la zero. Include spălat și styling.'],
  ['Tuns și aranjat barbă', '60 min', '100 - 120', 'Tuns, spălat, conturul bărbii și styling într-o singură programare.'],
  ['Tuns copii', '30 min', '50 - 70', 'Pentru copii de la 4 ani. Prețul depinde de alegerea unei tunsori clasice, a unui fade sau a unui model.'],
  ['Aranjat barbă și contur', '30 min', '40 - 50', 'Ajustăm forma, definim conturul și finisăm barba. Prețul depinde de lungime.'],
  ['Vopsit barbă', '30 min', '50', 'Colorarea bărbii, spălat și styling.'],
  ['Vopsit capilar', '30 min', '80 - 300', 'Uniformizarea culorii sau acoperirea firelor albe, cu spălat și styling. Prețul variază în funcție de lungimea părului.']
];
const select = $('#service');
function quote() {
  const [name, time, price] = services[select.selectedIndex];
  $('output').textContent = time + ' / ' + price + ' lei';
  $('#message').href = 'https://wa.me/40756024739?text=' + encodeURIComponent('Bună ziua! Aș dori o programare la Nevo pentru serviciul „' + name + '”. Când aveți un loc liber?');
}
services.forEach(([name,time,price,description],index) => {
  select.add(new Option(name,index));
  const item = document.createElement('details');
  item.name = 'services';
  item.innerHTML = `<summary>${name}<span>${time}</span><b>${price} lei</b></summary>
  <div class="service"><p>${description}</p><a class="btn" href="#programari">Alege serviciul</a></div>`;
  item.querySelector('a').onclick = () => {
    select.selectedIndex = index;
    quote();
  };
  item.addEventListener('toggle',()=>{
    if(!item.open)return;
    const image=$('.feature img');
    image.src='assets/'+[7,6,1,3,1,3,5][index]+'.jpg';
    image.alt='';
    $('.feature strong').textContent=name;
    $('.feature span').textContent=time+' / '+price+' lei';
  });
  $('#list').append(item);
});
select.onchange = quote;
quote();

const gallery = [
  [1,'Bărbierit cu briciul'], [3,'Instrumente de frizerie'], [6,'Tuns din foarfecă'],
  [2,'Scaune de frizerie și oglinzi'], [5,'Stilizarea părului creț'], [7,'Contur la tâmplă']
];
const modal = $('dialog');
let photo = 0;
function showPhoto(index) {
  photo = (index + gallery.length) % gallery.length;
  const [file, alt] = gallery[photo];
  $('dialog img').src = 'assets/' + file + '.jpg';
  $('dialog img').alt = alt;
}
gallery.forEach(([file,alt],i) => {
  const button = document.createElement('button');
  button.innerHTML = `<img loading="lazy" src="assets/${file}.jpg" alt="${alt}">`;
  button.onclick = () => {showPhoto(i); modal.showModal()};
  $('.grid').append(button);
});
$('.close').onclick = () => modal.close();
modal.onclick = event => {if(event.target === modal) modal.close()};
document.addEventListener('keydown', event => {
  if(event.key === 'Escape' && !modal.open) showMenu(false);
  if(!modal.open) return;
  if(event.key === 'ArrowLeft') showPhoto(photo-1);
  if(event.key === 'ArrowRight') showPhoto(photo+1);
});
function carousel(container, change) {
  container.querySelector('.prev').onclick = () => change(-1);
  container.querySelector('.next').onclick = () => change(1);
  let start;
  container.addEventListener('touchstart', e => start = e.touches[0], {passive:true});
  container.addEventListener('touchend', e => {
    if(!start) return;
    const dx = start.clientX - e.changedTouches[0].clientX;
    const dy = start.clientY - e.changedTouches[0].clientY;
    if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.5) change(Math.sign(dx));
  });
}

carousel(modal, step => showPhoto(photo+step));
