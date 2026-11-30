let balance=1000,latestDrop='',inventory=[],caseCatalog=[],openedCases=0;
const CASE_PRICE=100;
try{const saved=JSON.parse(localStorage.getItem('cs2cases-save')||'null');if(saved&&Number.isFinite(saved.balance)){balance=Math.max(0,saved.balance);latestDrop=typeof saved.latestDrop==='string'?saved.latestDrop:'';inventory=Array.isArray(saved.inventory)?saved.inventory:[];inventory=Array.isArray(saved.inventory)?saved.inventory.filter(x=>x&&typeof x.name==='string'&&Number.isFinite(x.price)) : [];openedCases=Number.isInteger(saved.openedCases)&&saved.openedCases>=0?saved.openedCases:0}}catch(e){}
const $=id=>document.getElementById(id),money=n=>Math.round(n).toLocaleString('ru-RU')+' ₽';
function saveGame(){try{localStorage.setItem('cs2cases-save',JSON.stringify({balance,latestDrop,inventory,openedCases}))}catch(e){}}
function escapeHTML(value){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))}
function render(){
 saveGame();
 $('balance').textContent=money(balance);
 renderInventory();
}
render();
function renderInventory(){
 const grid=$('inventory-grid'),count=$('inventory-count');
 if(!grid||!count)return;
 count.textContent=inventory.length+' предметов';
 grid.innerHTML=inventory.length?inventory.map((item,index)=>({item,index})).reverse().map(({item,index})=>'<article class="inventory-item"><div class="inventory-item-art">'+(item.image?'<img src="'+escapeHTML(item.image)+'" alt="" onerror="this.remove()">':'')+'<span class="inventory-item-fallback">🔫</span></div><div class="inventory-item-info"><b>'+escapeHTML(item.name)+'</b><span>'+escapeHTML(item.rarity||'CS2 skin')+'</span><strong>≈ '+money(item.price)+'</strong></div><button class="inventory-sell-button" type="button" data-sell-item="'+index+'">ПРОДАТЬ · '+money(item.price)+'</button></article>').join(''):'<div class="inventory-empty"><span>🎒</span><b>Инвентарь пока пуст</b><p>Открой кейс и забери первый предмет — он появится здесь</p><button data-page="cases">Перейти к кейсам</button></div>';
 grid.querySelectorAll('[data-page="cases"]').forEach(button=>button.onclick=()=>showPage('cases'));
 grid.querySelectorAll('[data-sell-item]').forEach(button=>button.onclick=()=>{
  const index=Number(button.dataset.sellItem),item=inventory[index];
  if(!Number.isInteger(index)||!item||!Number.isFinite(item.price)||item.price<0)return;
  inventory.splice(index,1);balance+=item.price;render();
  const toast=document.createElement('div');toast.className='topup-toast';toast.textContent='Продано: +'+money(item.price);document.body.appendChild(toast);
  window.setTimeout(()=>toast.remove(),2200);
 });
}
function showPage(page){
 const isInventory=page==='inventory';
 $('case-catalog').classList.toggle('hidden',isInventory);
 $('inventory-page').classList.toggle('hidden',!isInventory);
 $('nav-cases').classList.toggle('active',!isInventory);
 $('nav-inventory').classList.toggle('active',isInventory);
 window.scrollTo({top:0,behavior:'smooth'});
}
$('nav-cases').addEventListener('click',()=>showPage('cases'));
$('nav-inventory').addEventListener('click',()=>showPage('inventory'));

const CASES_API='https://cdn.jsdelivr.net/gh/ByMykel/CSGO-API@main/public/api/en/crates.json';
const CASES_API_BACKUP='https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/crates.json';
const DEMO_CASES=[
 {name:'Kilowatt Case',type:'Case',image:'',contains:[{name:'AK-47 | Inheritance',rarity:{name:'Covert'}},{name:'AWP | Chrome Cannon',rarity:{name:'Covert'}},{name:'USP-S | Jawbreaker',rarity:{name:'Classified'}},{name:'M4A1-S | Black Lotus',rarity:{name:'Classified'}},{name:'Zeus x27 | Olympus',rarity:{name:'Restricted'}},{name:'Glock-18 | Block-18',rarity:{name:'Mil-Spec Grade'}}]},
 {name:'Revolution Case',type:'Case',image:'',contains:[{name:'AK-47 | Head Shot',rarity:{name:'Classified'}},{name:'M4A4 | Temukau',rarity:{name:'Covert'}},{name:'AWP | Duality',rarity:{name:'Restricted'}},{name:'P2000 | Wicked Sick',rarity:{name:'Restricted'}},{name:'UMP-45 | Wild Child',rarity:{name:'Classified'}}]},
 {name:'Dreams & Nightmares Case',type:'Case',image:'',contains:[{name:'AK-47 | Nightwish',rarity:{name:'Covert'}},{name:'MP9 | Starlight Protector',rarity:{name:'Covert'}},{name:'FAMAS | Rapid Eye Movement',rarity:{name:'Classified'}},{name:'USP-S | Ticket to Hell',rarity:{name:'Restricted'}}]},
 {name:'Fracture Case',type:'Case',image:'',contains:[{name:'Desert Eagle | Printstream',rarity:{name:'Covert'}},{name:'AK-47 | Legion of Anubis',rarity:{name:'Covert'}},{name:'M4A4 | Tooth Fairy',rarity:{name:'Classified'}},{name:'Glock-18 | Vogue',rarity:{name:'Classified'}}]}
];
const rarityWeights={'Consumer Grade':79.92,'Industrial Grade':15.98,'Mil-Spec Grade':3.2,'Restricted':0.64,'Classified':0.128,'Covert':0.0256,'Extraordinary':0.0064};
const rarityPrices={'Consumer Grade':[8,22],'Industrial Grade':[20,55],'Mil-Spec Grade':[45,120],'Restricted':[100,260],'Classified':[220,650],'Covert':[600,1800],'Extraordinary':[2500,9000]};
function normalizeDrop(item,forceRare=false){
 const rarity=item.rarity||item.rarity_name||{},rarityName=typeof rarity==='string'?rarity:(rarity.name||rarity.localized_name||(forceRare?'Extraordinary':'Mil-Spec Grade'));
 return {name:item.name||'Неизвестный предмет',image:item.image||'',rarity:rarityName,icon:'🔫'};
}
function getCaseDrops(crate){
 const normal=Array.isArray(crate.contains)?crate.contains:[];
 const rare=Array.isArray(crate.contains_rare)?crate.contains_rare:[];
 return [...normal.map(x=>normalizeDrop(x)),...rare.map(x=>normalizeDrop(x,true))].filter(x=>x.name!=='Неизвестный предмет');
}
function chooseDrop(crate,forceRare=false){
 const all=getCaseDrops(crate);if(!all.length)return null;
 const rare=(Array.isArray(crate.contains_rare)?crate.contains_rare:[]).map(x=>normalizeDrop(x,true));
 let drop;
 if(forceRare&&rare.length){drop={...rare[Math.floor(Math.random()*rare.length)]};}
 else{
  const groups={};
  all.forEach(item=>{const key=item.rarity in rarityWeights?item.rarity:'Mil-Spec Grade';(groups[key]??=[]).push(item)});
  const keys=Object.keys(groups),total=keys.reduce((sum,key)=>sum+rarityWeights[key],0);
  let roll=Math.random()*total,grade=keys[keys.length-1];
  for(const key of keys){roll-=rarityWeights[key];if(roll<=0){grade=key;break}}
  const pool=groups[grade]||all;drop={...pool[Math.floor(Math.random()*pool.length)]};
 }
 const range=rarityPrices[drop.rarity]||(forceRare?[2500,9000]:[45,120]);
 drop.price=Math.round(range[0]+Math.random()*(range[1]-range[0]));
 return drop;
}
function dropCard(drop,index,isWinner=false){
 return '<div class="cs2-reel-item'+(isWinner?' reel-winner':'')+'" data-reel-index="'+index+'"><div class="cs2-reel-art">'+(drop.image?'<img class="cs2-reel-image" src="'+escapeHTML(drop.image)+'" alt="" draggable="false" onerror="this.style.display=\'none\'">':'<span class="skin-fallback">🔫</span>')+'</div><b>'+escapeHTML(drop.name)+'</b></div>';
}
function showOpening(crate){
 const modal=document.createElement('div');modal.className='modal';modal.id='case-opening-modal';
 modal.innerHTML='<div class="dialog"><button class="close" id="opening-close" aria-label="Закрыть">×</button><div class="opening-top"><span class="opening-kicker">CS2 CASE OPENING</span><h2>'+escapeHTML(crate.name)+'</h2><p>Каждый 40-й кейс гарантирует редкий предмет, если он есть в кейсе</p></div><div class="opening-stage"><div class="cs2-reel"><div class="cs2-reel-track" id="reel-track"></div></div><div class="opening-pointer"></div><div class="case-burst" id="case-burst"><i class="burst-ring"></i><div class="burst-box">📦</div><span>ГОТОВИМ РУЛЕТКУ</span></div></div><div class="opening-status" id="opening-status"><i class="opening-pulse"></i>ПОДГОТОВКА</div><div id="opening-result" class="hidden"><h3 class="opening-drop-name" id="opening-drop-name"></h3><b class="opening-drop-price" id="opening-drop-price"></b><button class="opening-claim" id="opening-claim">Забрать предмет</button></div><div class="opening-footnote">Демо-режим · стоимость открытия '+money(CASE_PRICE)+'</div></div>';
 document.body.appendChild(modal);
 let closed=false,claimed=false;
 const close=()=>{if(closed)return;closed=true;modal.remove()};
 $('opening-close').onclick=close;modal.addEventListener('click',e=>{if(e.target===modal)close()});
 openedCases++;
 const isFortieth=openedCases%40===0;
 saveGame();
 const winner=chooseDrop(crate,isFortieth);
 if(!winner){$('opening-status').textContent='В этом кейсе пока нет предметов.';return}
 const drops=getCaseDrops(crate),track=$('reel-track'),winnerIndex=38,reelLength=48;
 const reel=Array.from({length:reelLength},()=>drops[Math.floor(Math.random()*drops.length)]);
 reel[winnerIndex]=winner;
 track.innerHTML=reel.map((drop,index)=>dropCard(drop,index,index===winnerIndex)).join('');
 const status=$('opening-status'),burst=$('case-burst'),result=$('opening-result');
 const startSpin=()=>{
  if(closed)return;
  burst.classList.add('burst-out');status.innerHTML='<i class="opening-pulse"></i>РУЛЕТКА КРУТИТСЯ…';
  track.style.transition='none';track.style.transform='translate3d(0,0,0)';
  track.getBoundingClientRect();
  const stage=modal.querySelector('.opening-stage'),card=track.querySelector('[data-reel-index="'+winnerIndex+'"]');
  const stageRect=stage.getBoundingClientRect(),cardRect=card.getBoundingClientRect();
  const targetX=(stageRect.left+stageRect.width/2)-(cardRect.left+cardRect.width/2);
  const duration=6200;
  requestAnimationFrame(()=>{if(closed)return;track.style.transition='transform '+duration+'ms cubic-bezier(.08,.72,.08,1)';track.style.transform='translate3d('+targetX+'px,0,0)'});
  window.setTimeout(()=>{
   if(closed)return;
   // Keep the actual winning reel card visible; no separate image is layered over a different card.
   status.textContent='ВЫПАЛ ПРЕДМЕТ!';
   card.classList.add('reel-winner-final');
   $('opening-drop-name').textContent=winner.name;
   $('opening-drop-price').textContent='≈ '+money(winner.price);
   result.classList.remove('hidden');
   $('opening-claim').onclick=()=>{
    if(closed||claimed)return;claimed=true;
    latestDrop=winner.name;inventory.push({...winner});render();close();
   };
  },duration+180);
 };
 window.setTimeout(startSpin,650);
}
function paintCaseCatalog(data){
 const grid=$('case-catalog-grid'),count=$('case-count');if(!grid||!count)return;
 const catalog=data.filter(item=>item&&item.type==='Case'&&/case/i.test(item.name||'')&&getCaseDrops(item).length)
  .sort((a,b)=>String(b.first_sale_date||'').localeCompare(String(a.first_sale_date||'')));
 if(!catalog.length)return false;
 caseCatalog=catalog;count.textContent=caseCatalog.length+' кейсов';
 grid.innerHTML=caseCatalog.map((item,index)=>'<article class="case-catalog-card"><div class="case-catalog-art"><img src="'+escapeHTML(item.image||'')+'" alt="'+escapeHTML(item.name)+'" loading="lazy" decoding="async"><span class="case-image-fallback" aria-hidden="true">📦</span></div><div class="case-catalog-info"><h3>'+escapeHTML(item.name)+'</h3><span>'+(item.first_sale_date?new Date(item.first_sale_date+'T00:00:00').toLocaleDateString('ru-RU'):'CS2')+'</span></div><button class="case-open-button" data-open-case="'+index+'">ОТКРЫТЬ · '+money(CASE_PRICE)+'</button></article>').join('');
 grid.querySelectorAll('.case-catalog-art img').forEach(img=>img.addEventListener('error',()=>{img.style.display='none';img.nextElementSibling.style.display='grid'},{once:true}));
 grid.querySelectorAll('[data-open-case]').forEach(button=>button.onclick=()=>{if(balance<CASE_PRICE){alert('Недостаточно средств! Нужно '+money(CASE_PRICE)+'.');return}const crate=caseCatalog[Number(button.dataset.openCase)];balance-=CASE_PRICE;render();showOpening(crate)});
 return true;
}
async function renderCaseCatalog(){
 const grid=$('case-catalog-grid'),count=$('case-count');if(!grid||!count)return;
 const cacheName='cs2-case-catalog-v2';let hadCache=false;
 try{
  if('caches' in window){
   const cache=await caches.open(cacheName),cached=await cache.match(CASES_API);
   if(cached){const data=await cached.json();hadCache=paintCaseCatalog(data);}
  }
 }catch(error){console.warn('CS2 catalog cache:',error)}
 const sources=[CASES_API,CASES_API_BACKUP];
 for(const url of sources){
  try{
   const controller=new AbortController(),timeout=window.setTimeout(()=>controller.abort(),9000);
   const response=await fetch(url,{cache:'no-cache',signal:controller.signal});
   window.clearTimeout(timeout);
   if(!response.ok)throw new Error('HTTP '+response.status);
   const data=await response.json();
   if(!Array.isArray(data)||!paintCaseCatalog(data))throw new Error('Список кейсов пуст');
   if('caches' in window){try{const cache=await caches.open(cacheName);await cache.put(CASES_API,new Response(JSON.stringify(data),{headers:{'Content-Type':'application/json'}}));}catch(error){console.warn('Не удалось сохранить каталог:',error)}}
   return;
  }catch(error){console.warn('CS2 catalog source failed:',url,error)}
 }
 if(!hadCache){
  paintCaseCatalog(DEMO_CASES);
  count.textContent='Демо-каталог · 4 кейса';
  const note=document.createElement('p');note.className='case-catalog-loading';note.textContent='Основной каталог временно недоступен — показаны демо-кейсы.';
  grid.prepend(note);
 }
}

renderCaseCatalog();

$('topup-open').onclick=()=>$('topup-modal').classList.remove('hidden');
$('topup-close').onclick=()=>$('topup-modal').classList.add('hidden');
$('topup-modal').addEventListener('click',e=>{if(e.target===$('topup-modal'))$('topup-modal').classList.add('hidden')});
document.querySelectorAll('[data-topup]').forEach(button=>button.onclick=()=>{balance+=Number(button.dataset.topup)||0;render();$('topup-modal').classList.add('hidden')});