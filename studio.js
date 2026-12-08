"use strict";

document.documentElement.classList.add("enhanced");

const menu = document.querySelector(".navigation");
const menuButton = document.querySelector(".menu-toggle");
const mobileWidth = window.matchMedia("(max-width: 760px)");

function setMenu(open) {
  menu.classList.toggle("is-open", open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Închide meniul" : "Deschide meniul");
}

function adaptMenu() {
  menuButton.hidden = !mobileWidth.matches;
  setMenu(false);
}

adaptMenu();
mobileWidth.addEventListener("change", adaptMenu);
menuButton.addEventListener("click", () => setMenu(!menu.classList.contains("is-open")));
document.addEventListener("click", event => {
  if (!menu.contains(event.target) && !menuButton.contains(event.target)) setMenu(false);
});
menu.addEventListener("click", () => setMenu(false));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.classList.contains("is-open")) {
    setMenu(false);
    menuButton.focus();
  }
});

const intro = document.querySelector(".intro");
intro.addEventListener("animationend", event => {
  if (event.animationName === "draw-curtain") intro.remove();
});

const slideControl = document.querySelector(".slide-control");
const slideButtons = [...slideControl.querySelectorAll("button")];
const stage = document.querySelector(".hero-media");
const slides = [
  {src: "assets/photos/barbershop.jpg", title: "Interior", image: stage.querySelector("img")},
  {src: "assets/photos/interior.jpg", title: "Fotoliu vintage"},
  {src: "assets/photos/atelier.jpg", title: "Oglinzi de atelier"}
];
let requestedSlide = 0;

async function showSlide(index) {
  requestedSlide = index;
  const slide = slides[index];
  if (!slide.image) {
    slide.image = new Image();
    slide.image.alt = "";
    slide.image.src = slide.src;
    stage.append(slide.image);
  }
  try {
    await slide.image.decode();
  } catch {
    return;
  }
  if (index !== requestedSlide) return;
  slides.forEach((item, position) => {
    item.image?.classList.toggle("active", index === position);
    slideButtons[position].setAttribute("aria-pressed", String(position === index));
  });
  slideControl.querySelector(".slide-name").textContent = slide.title;
}

slideButtons.forEach((button, index) => button.addEventListener("click", () => showSlide(index)));
slideControl.hidden = false;

const hours = {
  Mon: "Luni, 10:00 - 19:00", Tue: "Marți, 10:00 - 19:00",
  Wed: "Miercuri, 10:00 - 19:00", Thu: "Joi, 09:00 - 19:00",
  Fri: "Vineri, 09:00 - 19:00", Sat: "Sâmbătă, 09:00 - 17:00",
  Sun: "Duminică, închis"
};
const localDay = new Intl.DateTimeFormat("en-US", {weekday: "short", timeZone: "Europe/Bucharest"});
function updateHours() {
  document.querySelector("#today-hours").textContent = hours[localDay.format(new Date())];
}
updateHours();
document.addEventListener("visibilitychange", () => { if (!document.hidden) updateHours(); });

const filters = document.querySelector(".filters");
const services = [...document.querySelectorAll(".services details")];
filters.hidden = false;
filters.addEventListener("click", event => {
  const selected = event.target.closest("button");
  if (!selected) return;
  const category = selected.dataset.filter;
  filters.querySelectorAll("button").forEach(button => button.setAttribute("aria-pressed", String(button === selected)));
  services.forEach(service => {
    service.hidden = category !== "toate" && !service.dataset.cat.split(" ").includes(category);
    if (service.hidden) service.open = false;
  });
});

const photos = [...document.querySelectorAll(".gallery-photo")];
const viewer = document.querySelector(".lightbox");
let currentPhoto = 0;
let opener;

function selectPhoto(index) {
  currentPhoto = (index + photos.length) % photos.length;
  const photo = photos[currentPhoto];
  const image = viewer.querySelector(".lb-image");
  image.src = photo.href;
  image.alt = photo.querySelector("img").alt;
  viewer.querySelector("#lb-caption").textContent = photo.querySelector(".photo-caption").textContent;
  viewer.querySelector(".lb-count").textContent = (currentPhoto + 1) + " / " + photos.length;
}

photos.forEach((photo, index) => photo.addEventListener("click", event => {
  if (!viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  opener = photo;
  selectPhoto(index);
  viewer.showModal();
  document.body.classList.add("modal-open");
  viewer.querySelector(".lb-close").focus();
}));

viewer.querySelector(".lb-close").addEventListener("click", () => viewer.close());
viewer.querySelector(".lb-next").addEventListener("click", () => selectPhoto(currentPhoto + 1));
viewer.querySelector(".lb-prev").addEventListener("click", () => selectPhoto(currentPhoto - 1));
viewer.addEventListener("keydown", event => {
  if (event.key === "ArrowRight") selectPhoto(currentPhoto + 1);
  if (event.key === "ArrowLeft") selectPhoto(currentPhoto - 1);
});
viewer.addEventListener("click", event => {
  if (event.target !== viewer) return;
  const box = viewer.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) viewer.close();
});
viewer.addEventListener("close", () => {
  document.body.classList.remove("modal-open");
  opener?.focus({preventScroll: true});
});

const reel = document.querySelector(".projector .gallery-grid");
const transport = document.querySelector(".transport");
const play = document.querySelector("#play-film");
let frame = 0;
let timer;
function displayFrame(index) {
  frame = index;
  photos.forEach((photo,i) => photo.classList.toggle("current", i === index));
  document.querySelector("#frame-count").textContent = "CADRU " + String(index + 1).padStart(2,"0") + " / 10";
}
function advanceFrame(step) {
  const next = (frame + step + photos.length) % photos.length;
  const offset = photos[next].getBoundingClientRect().left - reel.getBoundingClientRect().left;
  reel.scrollBy({left:offset + photos[next].getBoundingClientRect().width / 2 - reel.clientWidth / 2,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
}
function pauseFilm() { clearInterval(timer);timer = null;play.textContent = "Redare";play.setAttribute("aria-pressed","false"); }
play.onclick = () => {
  if (timer) { pauseFilm();return; }
  play.textContent = "Pauză";play.setAttribute("aria-pressed","true");advanceFrame(1);timer = setInterval(()=>advanceFrame(1),3300);
};
document.querySelector("#prev-frame").onclick = ()=>{pauseFilm();advanceFrame(-1)};
document.querySelector("#next-frame").onclick = ()=>{pauseFilm();advanceFrame(1)};
reel.addEventListener("scroll",()=>{
  const center = reel.getBoundingClientRect().left + reel.clientWidth/2;
  const distances = photos.map(photo=>{const box=photo.getBoundingClientRect();return Math.abs(box.left+box.width/2-center)});
  displayFrame(distances.indexOf(Math.min(...distances)));
},{passive:true});
reel.addEventListener("pointerdown",pauseFilm);
reel.addEventListener("click",pauseFilm);
document.addEventListener("visibilitychange",()=>{if(document.hidden)pauseFilm()});
displayFrame(0);transport.hidden=false;

