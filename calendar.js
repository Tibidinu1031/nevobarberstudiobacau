"use strict";
(() => {
  const form = document.querySelector("#request-booking");
  const {client,phone,service} = form.elements;
  const submit = document.querySelector("#book-submit");
  const status = document.querySelector("#booking-status");
  const times = document.querySelector("#times");
  const days = document.querySelector("#days");
  const api = document.querySelector('meta[name="booking-api"]').content ||
    (["127.0.0.1","localhost"].includes(location.hostname) ? location.protocol+"//"+location.hostname+":8174" : "");
  const today = new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Bucharest",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const first = new Date(today+"T12:00:00Z");
  const end = new Date(first); end.setUTCDate(end.getUTCDate()+90);
  let month = new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth(),1,12));
  let day = "", hour = "", revision = 0, step = 1;
  const selection = document.querySelector("#selection");
  const back = document.querySelector("#step-back");
  function showStep(next) {
    step = next;
    form.querySelector(".calendar").hidden = step !== 1;
    times.closest("fieldset").hidden = step !== 2;
    selection.hidden = step === 1;
    for (const field of [client,phone]) {
      field.closest("label").hidden = step !== 3;
      field.disabled = step !== 3;
    }
    submit.hidden = step !== 3;
    submit.disabled = step !== 3;
    if (day) selection.querySelector("span").textContent = new Date(day+"T12:00:00Z").toLocaleDateString("ro-RO",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}) + (step===3 ? ", "+hour : "");
    back.textContent = step===3 ? "Schimbă ora" : "Schimbă ziua";
  }
  back.onclick = () => {
    status.textContent="";
    if(step===3) { load(); back.focus(); }
    else { revision++; showStep(1); days.querySelector('[aria-pressed="true"]')?.focus(); }
  };
  function button(label, action) {
    const b=document.createElement("button"); b.type="button";b.textContent=label;b.onclick=action;return b;
  }
  function render() {
    days.replaceChildren();
    const label=month.toLocaleDateString("ro-RO",{month:"long",year:"numeric",timeZone:"UTC"});
    document.querySelector("#month-label").textContent=label;
    for(const text of ["Lu","Ma","Mi","Jo","Vi","Sâ","Du"]){const el=document.createElement("small");el.textContent=text;days.append(el);}
    for(let i=0;i<(month.getUTCDay()+6)%7;i++)days.append(document.createElement("span"));
    const d=new Date(month);
    while(d.getUTCMonth()===month.getUTCMonth()){
      const iso=d.toISOString().slice(0,10);
      const b=button(d.getUTCDate(),()=>{day=iso;render();load();back.focus();});
      b.disabled=iso<today||d>end||d.getUTCDay()===0;
      b.setAttribute("aria-label",d.toLocaleDateString("ro-RO",{dateStyle:"full",timeZone:"UTC"}));
      b.setAttribute("aria-pressed",String(day===iso));days.append(b);d.setUTCDate(d.getUTCDate()+1);
    }
    for(const [id,delta] of [["back-month",-1],["next-month",1]]){
      const b=document.getElementById(id);
      b.disabled=delta<0?month.toISOString().slice(0,7)<=today.slice(0,7):month.toISOString().slice(0,7)>=end.toISOString().slice(0,7);
      b.onclick=()=>{month.setUTCMonth(month.getUTCMonth()+delta);render();};
    }
  }
  async function load(){
    const token=++revision;hour="";showStep(2);submit.disabled=true;times.textContent="Se încarcă orele…";status.textContent="";
    try {
      if(!api)throw Error();
      const response=await fetch(api+"/slots?"+new URLSearchParams({day,service:service.value}));
      if(!response.ok)throw Error();
      const slots=await response.json();if(token!==revision)return;
      times.replaceChildren();
      for(const value of slots){
        const b=button(value,()=>{hour=value;for(const item of times.children)item.setAttribute("aria-pressed",String(item===b));showStep(3);client.focus();});
        b.setAttribute("aria-pressed","false");times.append(b);
      }
      if(!slots.length)times.textContent="Nu mai sunt ore pentru această zi. Alege altă dată.";
    } catch {if(token===revision){times.textContent="Calendarul este temporar indisponibil. ";times.append(button("Reîncearcă",load));}}
  }
  form.onsubmit=async event=>{
    event.preventDefault();if(!hour||submit.disabled)return;
    const payload={name:client.value.trim(),phone:phone.value,service:service.value,day,hour};
    const controls=[...form.querySelectorAll("button,input,select")];controls.forEach(c=>c.disabled=true);
    let note, saved=false;
    try{
      const response=await fetch(api+"/bookings",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      if(response.status===409){note="Ora a fost ocupată. Alege alt interval.";}
      else if(response.ok){const result=await response.json();note="Cererea nr. "+result.reference+" a fost înregistrată pentru "+payload.service+", "+day.split("-").reverse().join(".")+", ora "+payload.hour+". Studioul te va contacta la "+payload.phone+" pentru confirmare.";client.value="";phone.value="";saved=true;}
      else note="Cererea nu a fost salvată. Verifică datele și reîncearcă.";
    } catch {note="Conexiunea s-a întrerupt. Verifică la studio dacă cererea a ajuns.";}
    controls.forEach(c=>c.disabled=false);if(saved){day="";hour="";render();showStep(1);}else{render();await load();}status.textContent=note;
  };
  service.onchange=()=>{status.textContent="";if(step!==1)load();};render();showStep(1);
})();
