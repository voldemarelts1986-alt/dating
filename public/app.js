const STORAGE_KEY = "romantic-date-progress-v3";
const state = {
  step: 1,
  flowers: [],
  customFlowers: "",
  activities: [],
  date: "",
  time: "",
  location: "",
  wishes: "",
  submitted: false
};

const flowerChoices = [
  ["Розы","🌹"],["Тюльпаны","🌷"],["Подсолнухи","🌻"],["Пионы","🌸"],["Мне нравятся разные","💐"]
];

const activityChoices = [
  ["Посидим в уютном кафе","/assets/activity-cafe.jpg"],
  ["Погуляем","/assets/activity-walk.jpg"],
  ["Посмотрим на звёзды","/assets/activity-stars.jpg"],
  ["Встретим рассвет","/assets/activity-sunrise.jpg"],
  ["Посмотрим фильм","/assets/activity-movie.jpg"],
  ["Сходим в музей","/assets/activity-museum.jpg"],
  ["Съедим что-нибудь вкусное","/assets/activity-food.jpg"],
  ["Погуляем по красивому месту","/assets/activity-beautiful.jpg"],
  ["Просто будем разговаривать до ночи","/assets/activity-talk.jpg"],
  ["18+","/assets/activity-18.jpg"]
];

const screens = [...document.querySelectorAll(".screen")];
const toast = document.getElementById("toast");

function save(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
function load(){
  try{
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if(!saved) return;
    Object.assign(state, saved);
    // Never restore the final screen without a successful server submission.
    if(state.step >= 5 && !state.submitted) state.step = 4;
  }catch{}
}
function render(){
  screens.forEach(s => s.classList.toggle("active", Number(s.dataset.step) === state.step));
  renderFlowers();
  renderActivities();
  document.getElementById("customFlowers").value = state.customFlowers || "";
  document.getElementById("date").value = state.date || "";
  document.getElementById("time").value = state.time || "";
  document.getElementById("location").value = state.location || "";
  document.getElementById("wishes").value = state.wishes || "";
  if(state.step === 5) renderSummary();
}
function go(step){
  state.step = step;
  save();
  render();
}
function showToast(msg){
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(()=>toast.classList.remove("show"),2300);
}
function hearts(count=22){
  const box=document.getElementById("hearts");
  for(let i=0;i<count;i++){
    const el=document.createElement("span");
    el.className="heart-particle";
    el.textContent=["❤","♡","✦"][Math.floor(Math.random()*3)];
    el.style.left=(20+Math.random()*60)+"%";
    el.style.top=(45+Math.random()*35)+"%";
    el.style.setProperty("--dx", `${(Math.random()-.5)*220}px`);
    el.style.setProperty("--rot", `${(Math.random()-.5)*80}deg`);
    el.style.animationDelay=(Math.random()*.35)+"s";
    box.appendChild(el);
    setTimeout(()=>el.remove(),2200);
  }
}
function renderFlowers(){
  const root=document.getElementById("flowerOptions");
  root.innerHTML="";
  flowerChoices.forEach(([name,emoji])=>{
    const el=document.createElement("button");
    el.type="button";
    el.className="option-card"+(state.flowers.includes(name)?" selected":"");
    el.innerHTML=`<span class="check">${state.flowers.includes(name)?"✓":""}</span><img alt="" src="data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" rx="20" fill="#fff0ed"/><text x="50" y="66" text-anchor="middle" font-size="50">${emoji}</text></svg>`)}"><strong>${name}</strong>`;
    el.addEventListener("click",()=>{
      if(state.flowers.includes(name)) state.flowers=state.flowers.filter(x=>x!==name);
      else state.flowers.push(name);
      save(); renderFlowers();
    });
    root.appendChild(el);
  });
}
function renderActivities(){
  const root=document.getElementById("activityOptions");
  root.innerHTML="";
  activityChoices.forEach(([name,img])=>{
    const selected=state.activities.includes(name);
    const el=document.createElement("button");
    el.type="button";
    el.className="activity-card"+(selected?" selected":"");
    el.innerHTML=`<span class="heart">${selected?"♥":""}</span><img src="${img}" alt="${name}"><strong>${name}</strong>`;
    el.addEventListener("click",()=>{
      if(state.activities.includes(name)) state.activities=state.activities.filter(x=>x!==name);
      else state.activities.push(name);
      save(); renderActivities();
    });
    root.appendChild(el);
  });
}
function validateFlowers(){
  state.customFlowers=document.getElementById("customFlowers").value.trim();
  if(!state.flowers.length && !state.customFlowers){
    showToast("Выбери хотя бы один вариант 🌷");
    return false;
  }
  save(); return true;
}
function validateActivities(){
  if(!state.activities.length){
    showToast("Выбери хотя бы одно занятие ❤️");
    return false;
  }
  return true;
}
function todayISO(){
  const d=new Date();
  const local=new Date(d.getTime()-d.getTimezoneOffset()*60000);
  return local.toISOString().slice(0,10);
}
function validateDate(){
  const date=document.getElementById("date").value;
  const time=document.getElementById("time").value;
  const location=document.getElementById("location").value.trim();
  state.date=date; state.time=time; state.location=location;
  state.wishes=document.getElementById("wishes").value.trim();
  if(!date || !time || !location){
    showToast("Нужно заполнить дату, время и место ❤️");
    return false;
  }
  if(date < todayISO()){
    showToast("Дата свидания не может быть в прошлом 🌷");
    return false;
  }
  save(); return true;
}

document.getElementById("yesBtn").addEventListener("click",()=>{
  hearts(28);
  setTimeout(()=>go(2),420);
});

const noBtn=document.getElementById("noBtn");
function escapeNo(){
  const pad=18, rect=noBtn.getBoundingClientRect();
  const maxX=Math.max(pad,window.innerWidth-rect.width-pad);
  const maxY=Math.max(90,window.innerHeight-rect.height-pad);
  noBtn.style.position="fixed";
  noBtn.style.left=(pad+Math.random()*(maxX-pad))+"px";
  noBtn.style.top=(90+Math.random()*Math.max(0,maxY-90))+"px";
  noBtn.classList.remove("shake"); void noBtn.offsetWidth; noBtn.classList.add("shake");
}
noBtn.addEventListener("mouseenter",escapeNo);
noBtn.addEventListener("pointerdown",(e)=>{e.preventDefault(); escapeNo();});
noBtn.addEventListener("touchstart",(e)=>{e.preventDefault(); escapeNo();},{passive:false});

document.getElementById("flowersNext").addEventListener("click",()=>{if(validateFlowers()) go(3)});
document.getElementById("activitiesNext").addEventListener("click",()=>{if(validateActivities()) go(4)});
document.getElementById("customFlowers").addEventListener("input",()=>{state.customFlowers=document.getElementById("customFlowers").value;save()});
["date","time","location","wishes"].forEach(id=>document.getElementById(id).addEventListener("input",()=>{state[id]=document.getElementById(id).value;save()}));

async function submit(){
  if(!validateDate()) return;
  const btn=document.getElementById("submitBtn");
  const status=document.getElementById("submitStatus");
  btn.disabled=true;
  btn.textContent="Сохраняю твой ответ… ❤️";
  status.textContent="";
  const payload={
    flowers:[...state.flowers],
    customFlowers:state.customFlowers || "",
    activities:[...state.activities],
    date:state.date,
    time:state.time,
    location:state.location,
    wishes:state.wishes || ""
  };
  try{
    const res=await fetch("/api/responses",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
    const data=await res.json().catch(()=>({}));
    if(!res.ok || !data.success) throw new Error(data.error || "Ошибка сервера");
    state.submitted=true; state.step=5;
    save();
    hearts(42);
    btn.textContent="Готово ❤️";
    setTimeout(render,550);
  }catch(err){
    status.textContent="Кажется, что-то пошло не так. Давай попробуем ещё раз ❤️";
    btn.disabled=false;
    btn.textContent="Повторить отправку";
  }
}
document.getElementById("submitBtn").addEventListener("click",submit);

function renderSummary(){
  const box=document.getElementById("summaryItems");
  const rows=[];
  const flowers=[...state.flowers];
  if(state.customFlowers) flowers.push(state.customFlowers);
  if(flowers.length) rows.push(["🌷 Цветы",flowers.join(", ")]);
  if(state.activities.length) rows.push(["✨ Занятия",state.activities.join(", ")]);
  if(state.date) rows.push(["📅 Дата",new Date(state.date+"T12:00:00").toLocaleDateString("ru-RU",{day:"numeric",month:"long"})]);
  if(state.time) rows.push(["🕐 Время",state.time]);
  if(state.location) rows.push(["📍 Место",state.location]);
  if(state.wishes) rows.push(["💌 Пожелания",state.wishes]);
  box.innerHTML=rows.map(([a,b])=>`<div class="summary-row"><b>${a}</b><span>${escapeHTML(b)}</span></div>`).join("");
}
function escapeHTML(s){
  return String(s).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]));
}

// Block scrolling/navigation gestures while preserving form interaction.
window.addEventListener("wheel",e=>e.preventDefault(),{passive:false});
window.addEventListener("touchmove",e=>{
  if(!["INPUT","TEXTAREA"].includes(e.target.tagName)) e.preventDefault();
},{passive:false});
window.addEventListener("keydown",e=>{
  const blocked=["ArrowUp","ArrowDown","PageUp","PageDown","Home","End"," "];
  if(blocked.includes(e.key) && !["INPUT","TEXTAREA"].includes(document.activeElement.tagName)) e.preventDefault();
});
window.addEventListener("resize",()=>{
  if(noBtn.style.position==="fixed") escapeNo();
});

load();
if(state.step===5 && state.submitted) render();
else { state.step=Math.min(Math.max(state.step,1),4); render(); }
