const $=s=>document.querySelector(s),root=$('#app'),modal=$('#modal');
const day=(offset=0)=>{let d=new Date();d.setDate(d.getDate()+offset);return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')};
const todayIndex=()=>{let [y,m,d]=day().split('-');return Date.UTC(y,m-1,d)/86400000};
const key='vyatka-course-2';
let state={vySaved:[],vyKnown:[],vyErrors:[],vySeen:{},first:todayIndex(),hearts:5,at:0,done:0,peopleSeenThrough:0,gems:0,history:{},chests:[],mistakes:[],saved:[],learned:[],goal:30,name:'Ученик',answers:0,correct:0},storageOK=true;
try{const fresh=localStorage.getItem(key);
 if(fresh)Object.assign(state,JSON.parse(fresh));
 else{
 const old=JSON.parse(localStorage.getItem('kyl-course-v1')||'{}');
 for(const k of ['name','goal','first','history','gems','vyKnown','vySaved','vyErrors','vySeen'])if(old[k]!==undefined)state[k]=old[k];
 }}catch{storageOK=false}
// Keep completed lessons and exam scores. Retired entries must not count as their replacements.
const retiredWords={"1013":"Красноголовик","1015":"Колотун","1042":"Вошкаться","1044":"Затыркаться","1045":"Прикорнуть","2000":"Лисапед","2001":"Портки","2011":"Потёмки","2013":"Хренодёр","2014":"Кокора","2018":"Манатки","2020":"Молоканка","2021":"Изгородь","2023":"Колдобина","2030":"Куды","2031":"Отколь","2032":"Пошто","2039":"Ходко","2040":"Поди","2041":"Больно","2042":"Айда","2044":"Али","2045":"Эдак","2046":"Заколеть","2048":"Форсить","2051":"Пришпандорить","2052":"Шастать","2053":"Усвистать","2059":"Ядрёный","2062":"Куркуль","2063":"Зуда","2064":"Баинка","2067":"Окостыжиться","2071":"Дековаться","2073":"Стютовать","2075":"Чихвостить","2080":"Забарлужило","2081":"Зажулькало","2083":"С крыши прёт","2086":"Шибзик","2089":"Так-то да"};
for (const field of ['vySaved','vyKnown','vyErrors']) {
 const ids=Array.isArray(state[field])?state[field]:[];
 const retired=ids.filter(id=>!word(id));
 if(retired.length){
  const archive=state.previousCourse??={};
  archive[field]=[...new Set([...(archive[field]||[]),...retired])];
 }
 state[field]=ids.filter(id=>word(id));
}
function previousSaved(){
 const names=(state.previousCourse?.vySaved||[]).map(id=>retiredWords[id]).filter(Boolean);
 return names.length?'<details class="dial"><summary>Избранное из прежних уроков · '+names.length+'</summary><div><p>Эти слова больше не входят в задания. Ваши закладки сохранены.</p><p>'+names.join(' · ')+'</p></div></details>':''
}
let page='home',filter='Все',session=null,section=Math.min(sections.length-1,Math.floor(state.done/4)),toastDelay;
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{storageOK=false}}
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const getDay=()=>state.history[day()]??={xp:0,lessons:0,best:0,claimed:false};
const streak=()=>{let i=getDay().lessons?0:1,n=0;while(state.history[day(-i++)]?.lessons)n++;return n};
const dailyWord=()=>words[Math.abs(todayIndex()-state.first)%words.length];
const toggle=(a,id,on)=>{let i=a.indexOf(id);if(on&&i<0)a.push(id);if(!on&&i>=0)a.splice(i,1)};
function regen(){while(state.hearts<5&&Date.now()-state.at>=900000){state.hearts++;state.at+=900000}if(state.hearts===5)state.at=0}
function toast(s){let t=$('#toast');t.textContent=s;t.className='show';clearTimeout(toastDelay);toastDelay=setTimeout(()=>t.className='',2700)}
function button(action,label,cls='primary',more=''){return '<button class="'+cls+'" data-act="'+action+'" '+more+'>'+label+'</button>'}
const iconBtn=(action,icon,label,cls='icon')=>button(action,ic(icon),cls,'aria-label="'+label+'" title="'+label+'"');
icons.people='<g transform="rotate(-12 23 25)"><rect x="4" y="6" width="31" height="38" rx="6" fill="#ec7443"/><rect x="5" y="4" width="31" height="36" rx="5" fill="#ffb238"/></g><rect x="12" y="6" width="32" height="39" rx="6" fill="#9562de"/><rect x="15" y="9" width="26" height="31" rx="4" fill="#f3efff"/><circle cx="28" cy="19" r="6.5" fill="#9868e7"/><path d="M18 36a10 10 0 0 1 20 0" fill="#9868e7"/><circle cx="12" cy="11" r="6" fill="#fd6256"/><path d="M12 7l1.2 2.8L16 11l-2.8 1.2L12 15l-1.2-2.8L8 11l2.8-1.2z" fill="#fff"/>';
let onlyMine=false;
const serial=n=>'№ '+String(n+1).padStart(2,'0');
const earned=p=>p.lesson<=state.done;
function navItem([id,title]){
 // Older saves had exactly two cards per completed lesson.
 const fresh=id==='people'&&vyPeople.filter(earned).length>(state.seenCardCount??2*state.peopleSeenThrough);
 const icon=id==='user'?'<i class="navAvatar" aria-hidden="true">'+avatarIcon(currentPortrait())+'</i>':ic(id);
 const label=fresh?title+', есть новые карточки':title;
 return button(id,icon+'<span>'+title+'</span>',
  'nav'+(page===id?' active':'')+(fresh?' peopleUnread':''),
  'aria-label="'+label+'"'+(page===id?' aria-current="page"':''))
}
const centuries={18:'XVIII',19:'XIX',20:'XX',21:'XXI'};
const external=(href,text,cls)=>'<a class="'+cls+'" href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+esc(text)+' ↗</a>';
function personSource(p,small=false){
 const kind=p.art?'портрета':'фото';
 return external(p.source,'Источник '+kind+(small?'':' · '+p.site),'peopleSource')+
 (!small&&p.credit?'<small>'+esc(p.credit)+(p.lic?' · '+external('https://creativecommons.org/licenses/'+p.lic+'/','CC '+p.lic.toUpperCase().replace('/',' '),''):'')+'</small>':'')
}
function personTile(p,n){
 const number='<span class="albumNo">'+serial(n)+'</span>';
 if(!earned(p))return '<div class="pTile sealed" aria-label="Карточка '+(n+1)+' откроется после урока '+p.lesson+'"><div class="pPhoto">'+number+'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#fff"/><path d="M21 32v-8a11 11 0 0 1 22 0v8" stroke="#9584bc" stroke-width="5" fill="none"/><rect x="15" y="28" width="34" height="25" rx="7" fill="#ab9ad4"/><circle cx="32" cy="39" r="4" fill="#fff"/><path d="M32 40v5" stroke="white" stroke-width="4" stroke-linecap="round"/></svg></div><b>Урок '+p.lesson+'</b></div>';
 return '<div class="pTile found">'+button('person:'+n,'<span class="pPhoto">'+number+'<img alt="" loading="lazy" src="'+vyImages[p.pic]+'" style="object-position:'+p.focus+'% 26%"></span><b>'+esc(p.short)+'</b>','seePerson','aria-label="Открыть карточку '+(n+1)+' — '+esc(p.short)+'"')+personSource(p,true)+'</div>'
}
function peoplePage(){
 const count=vyPeople.filter(earned).length;
 const header='<section class="peopleHead"><div>'+ic('people')+'<h1>Люди Вятки</h1><strong>'+count+' / '+vyPeople.length+'</strong></div><progress aria-label="Собрано карточек" max="'+vyPeople.length+'" value="'+count+'"></progress><p>'+(count===vyPeople.length?'Коллекция собрана! Нажмите на портрет, чтобы прочитать историю.':'За каждый урок открываются две карточки, а за 7-й и 8-й — по три. Нажмите на открытый портрет, чтобы узнать больше.')+'</p></section>';
 const filter=count&&count<vyPeople.length?button('collected',onlyMine?'Показать все карточки':'Только открытые · '+count,'peopleFilter','aria-pressed="'+onlyMine+'"'):'';
 let grid='',prev=0;
 vyPeople.forEach((p,n)=>{
  if(count&&onlyMine&&!earned(p))return;
  const c=Math.ceil(p.year/100);
  if(prev!==c){grid+=(prev?'</div></section>':'')+'<section class="era"><h2>'+centuries[c]+' век</h2><div class="pGrid">';prev=c}
  grid+=personTile(p,n)
 });
 return '<div class="peopleAlbum">'+header+filter+grid+'</div></section></div>'
}
function showPerson(n){
 const p=vyPeople[n];if(!p||!earned(p))return;
 const open=vyPeople.map((x,i)=>earned(x)?i:-1).filter(i=>i>=0),idx=open.indexOf(n);
 const nav=open.length<2?'':'<div class="pNav">'+button('person:'+open[(idx+open.length-1)%open.length],'← Назад','')+button('person:'+open[(idx+1)%open.length],'Дальше →','')+'</div>';
 const other=vyPeople.findIndex(x=>x.pic===p.relatedPic);
 const pair=vyPeople[other];
 const link=!pair?'':earned(pair)?button('person:'+other,esc(p.relation+' · '+pair.short)+' →','pRelated'):'<div class="pRelated">'+esc(p.relation)+' · карточка откроется после урока '+pair.lesson+'</div>';
 popup('<article class="pDetail"><div class="pKicker">Люди Вятки · '+serial(n)+'</div><figure><img src="'+vyImages[p.pic]+'" alt="'+esc(p.full)+'"><figcaption>'+personSource(p)+'</figcaption></figure><h2>'+esc(p.full)+'</h2><div class="pYear">'+p.year+' г. р. · '+p.field+'</div><p>'+esc(p.desc)+'</p><div class="pPlace">'+esc(p.place)+'</div>'+link+external(p.url,'Подробнее о человеке','pBio')+nav+'</article>');
 if(modal.querySelector)modal.querySelector('.close')?.focus({preventScroll:true})
}
function peoplePrize(lesson){
 const count=vyPeople.filter(p=>p.lesson===lesson).length;
 return '<section class="pPrize"><h3>'+(count===3?'Три':'Две')+' новые карточки в «Людях Вятки»</h3><div class="pGrid">'+vyPeople.map((p,n)=>p.lesson===lesson?personTile(p,n):'').join('')+'</div></section>'
}

const tabs={home:'Обучение',practice:'Тренировка',book:'Словарь',people:'Люди',tasks:'Задания',user:'Профиль',settings:'Настройки'};
function popup(html){modal.innerHTML=iconBtn('close','close','Закрыть','close icon')+html;if(!modal.open)modal.showModal();modal.scrollTop=0}
// Each choice leads to a document with its own static icon links and PWA manifest.
const launchIcons=[["fox","Лисёнок"],["horse","Конёк"],["bear","Мишка"],["rooster","Петушок"],["doll","Матрёшка"],["bunny","Зайка"],["ram","Барашек"],["cat","Котёнок"],["owl","Совушка"],["winter","Зимний лис"]];
const launchPath=location.pathname||new URL(location.href).pathname;
const launchEntry=launchIcons.find(([slug])=>launchPath.endsWith('/vy-'+slug+'.html'));
const [launchSlug,launchTitle]=launchEntry||launchIcons[0];
const launchPref='vyatka-launch-icon';
const launchFile=slug=>'vy-'+slug+'.html';
const launchPNG=(slug=launchSlug)=>'vy-'+slug+'-180.png';
// Change this version when the player-facing notes change.
const newsVersion='1.8.1';
const newsKey='vyatka-news-seen';
function showNews(){
 popup(`<section class="news">
  <div class="newsTitle"><img src="logo.svg" width="48" height="45" alt=""><div><small>Вятка · ${newsVersion}</small><h2 id="newsTitle">Что нового</h2></div></div>
  <div class="newsExamples"><strong>Уточнили значения</strong>
   <div><b>Па́згать</b> — хлестать, сечь.</div>
   <div><b>Кры́льца</b> — лопатки, верх спины.</div>
  </div>
  <ul>
   <li>Обновили 41 карточку и переписали все 256 примеров.</li>
   <li>Расставили ударения. При вводе ответа их можно пропускать.</li>
   <li>В 84 карточках появились ссылки на словари. В остальных 44 местные источники ещё уточняем.</li>
   <li>В словаре появился раздел «Как звучит Вятка» с примерами и ссылкой на записи речи.</li>
  </ul>
  ${state.done?'<p>Пройденные уроки и награды сохранены.</p>':''}
  ${button('close','Понятно','primary wide')}
  ${button('book','Открыть словарь','link')}
 </section>`);
 modal.setAttribute?.('aria-labelledby','newsTitle');
 modal.addEventListener('close',()=>{
  modal.removeAttribute?.('aria-labelledby');
  try{localStorage.setItem(newsKey,newsVersion)}catch{/* Storage is optional. */}
 },{once:true});
}
function showNewsOnEntry(){
 if(redirectingToIcon||location.hash||modal.open||session||page!=='home')return;
 try{if(localStorage.getItem(newsKey)===newsVersion)return}catch{/* Show once for this page. */}
 showNews();
}
let redirectingToIcon=false;
function rememberLauncher(){
 try{
  if(launchEntry){localStorage.setItem(launchPref,launchSlug);return}
  const saved=localStorage.getItem(launchPref);
  if(saved&&saved!==launchSlug&&launchIcons.some(([slug])=>slug===saved)&&location.protocol!=='file:'&&
    !navigator.standalone&&!window.matchMedia('(display-mode: standalone)').matches){
   redirectingToIcon=true;
   location.replace(launchFile(saved)+(location.search||'')+(location.hash||''))
  }
 }catch{/* Private browsing may disable storage. The chosen page still works. */}
}
rememberLauncher();
function launchButton(){
 const body='<img src="'+launchPNG()+'" width="30" height="30" alt=""><span>Выбрать иконку</span><b aria-hidden="true">›</b>';
 return button('phone:icons',body,'launchButton','aria-haspopup="dialog" aria-label="Выбрать иконку. Сейчас — '+launchTitle+'"')
}

function phoneIcon(platform){
 const path=platform==='android'
 ? '<path d="M.6 20a11.5 11.5 0 0 1 5.79-9.57L4.15 6.56a.53.53 0 0 1 .92-.54l2.26 3.92a11.93 11.93 0 0 1 9.34 0l2.26-3.92a.53.53 0 0 1 .92.54l-2.24 3.87A11.5 11.5 0 0 1 23.4 20H.6Z"/><g fill="white"><circle cx="7" cy="15.6" r="1.1"/><circle cx="17" cy="15.6" r="1.1"/></g>'
 : '<path d="M17.5 1c.12 2.92-2.3 5.53-5.06 5.44C12.2 3.57 14.9 1.15 17.5 1ZM20.9 8.49c-4.1 2.35-3.6 7.41.58 9.02-.86 2.33-2.89 5.51-4.86 5.48-1.6-.02-2.34-.93-4.2-.93-1.88 0-2.78.97-4.16.94C5.85 22.95 2.4 17.42 2.4 12.64 2.4 8.66 5 6.27 8 6.27c1.72 0 3.09 1.08 4.21 1.08 1.06 0 2.88-1.2 4.57-1.17 1.68.03 3.11.76 4.12 2.31Z"/>'
 return '<svg class="os-'+platform+'" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">'+path+'</svg>'
}
function phoneCard(place){
 const standalone=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone;
 if(standalone && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent))return '';
 const choice=(os,label)=>button('phone:'+os,phoneIcon(os)+label,'osChoice '+os,'aria-haspopup="dialog"');
 return '<section class="phoneCard '+place+'"><h2>Установить на телефон</h2>'+launchButton()+'<div class="osChoices">'+choice('android','Android')+choice('iphone','iPhone')+'</div></section>'
}

const courseIntro=document.getElementById('courseIntro')?.outerHTML||'';
function thanksWidget(){
 return '<a href="spasibo.html" class="thanks"><span class="thanksBadge">'+ic('heart')+'</span><span>Поблагодарить автора</span><span aria-hidden="true">›</span></a>'
}
function render(scroll=false){
 if(!session&&page==='people'){state.peopleSeenThrough=state.done;state.seenCardCount=vyPeople.filter(earned).length}
 regen();save();
 if(session)return renderQuiz();
 let s=state;
 root.innerHTML='<aside><button class="brand" data-act="home"><img src="logo.svg" alt="">Вятка</button><nav>'+Object.entries(tabs).map(navItem).join('')+'</nav></aside><div class="shell"><header><div class="top">'+button('course',ic('vy')+'<span>Говоры<span class="lang"> Вятки</span></span>'+ic('down'),'language')+'<div class="stats">'+[['fire',streak(),'Дни подряд'],['gem',s.gems,'Кристаллы'],['heart',s.hearts,'Жизни']].map(([n,k,t])=>button(n,ic(n)+k,'counter '+n,'aria-label="'+t+' '+k+'" title="'+t+'"')).join('')+'</div></div></header><div class="layout"><main>'+(page==='home'?phoneCard('mobilePhone'):'')+({home:map,practice,book:dictionary,people:peoplePage,user:profile,tasks:tasksPage,settings}[page])()+'</main><div class="side">'+(page==='tasks'?week():taskCard())+wordCard()+(page==='home'?phoneCard('desktopPhone'):'')+'</div></div></div>';
 if(page==='book')fillDictionary();
 if(!storageOK)root.insertAdjacentHTML('beforeend','<div class="notice">Хранилище недоступно. Прогресс сохранится только до закрытия страницы.</div>');
 if(scroll)window.scrollTo(0,0);
}
function banner(j){
 return '<div class="banner '+(j*4>state.done?'later':'')+'">'+embroidery+button('course','<small>Раздел '+(j+1)+ic('down')+'</small><strong>'+sections[j]+'</strong>','chapter')+iconBtn('guide:'+j,'guide','Справочник раздела','guide')+'</div>'
}
function map(){
 let j=section,base=j*4;
 let nodes=[0,1,'chest',2,3].map((n,k)=>{
 let x=[49,34,29,36,51][k],idx=base+n;
 let style='style="left:'+x+'%;top:'+(k*119+102)+'px"';
 if(k===2)return '<div class="point" '+style+'>'+button('chest:'+j,ic('chest')+(state.chests.includes(j)?'<b>'+ic('check')+'</b>':''),'chest '+(state.done>=base+2&&!state.chests.includes(j)?'ready':''),'aria-label="Сундук раздела"')+'</div>';
 let active=idx===state.done,done=idx<state.done;
 let label=lessons[idx].title;
 return '<div class="point" '+style+'>'+(active?button('lesson:'+idx,'Начать','start'):'')+button('lesson:'+idx,ic(active?'star':done?'check':'lock'),'node '+(active?'current':done?'done':'locked'),'title="'+label+'" aria-label="Урок '+(idx+1)+'. '+label+'"')+'</div>';
 }).join('');
 let path=svg('<path d="M294 102C263 150 178 181 174 340C174 450 246 523 306 578" fill="none" stroke="#e6ebf0" stroke-width="9" stroke-linecap="round" stroke-dasharray="4 19"/>','0 0 600 652').replace('<svg','<svg preserveAspectRatio="none" class="track"');
 return banner(j)+(unlocked()&&j===sections.length-1?button('examInfo',ic('crown')+'Контрольный экзамен','examTop wide'):'')+(base<=state.done&&state.done<base+4?'<div class="nextLabel">Урок '+(state.done+1)+' · '+lessons[state.done].title+'</div>':'')+'<div class="map">'+path+'<button class="fox" data-act="wardrobe" aria-label="Образы · '+activeLook().name+'"><span class="speech">'+['Айда!','Баско!','Глянь-ко!','Лико!','Ходко!','Айда!','Баско!','Так-то да!'][j]+'</span>'+mascot()+'<span class="shopTag">'+ic('gem')+'Образы</span></button><div class="trees">'+trees+'</div><div class="sprout a">'+grass+'</div><div class="sprout b">'+grass+'</div><div class="sprout c">'+grass+'</div>'+nodes+'</div>'+(j<sections.length-1?button('section:'+(j+1),'Раздел '+(j+2)+' · '+sections[j+1],'outline wide'):examPanel())+courseIntro;
}
function goals(){let d=getDay();return [['bolt','Наберите '+state.goal+' XP',d.xp,state.goal],['target','Пройдите 2 урока',d.lessons,2],['crown','5 верных ответов подряд',d.best,5]]}
function taskCard(){
 let all=goals().every(g=>g[2]>=g[3]);
 return '<section class="card daily"><div class="between"><h2>Задания на день</h2>'+ (page==='tasks'?'':button('tasks','Все','link'))+'</div>'+goals().map(([icon,title,val,max])=>'<div class="task">'+ic(icon)+'<div><div>'+title+'</div><div class="meter"><div class="bar"><i style="width:'+Math.min(100,val/max*100)+'%"></i></div><b>'+Math.min(val,max)+' / '+max+'</b></div></div></div>').join('')+(all?(getDay().claimed?'<div class="won">Награда получена</div>':button('claim','Забрать 10 '+ic('gem'),'primary wide')):'')+'</section>';
}
function bookmark(w){let saved=state.vySaved.includes(w.id);return iconBtn('star:'+w.id,'save',saved?'Убрать из избранного':'В избранное','bookmark '+(saved?'marked':''))}
function wordCard(){let w=dailyWord();return '<section class="card vday"><div class="between"><h2>Слово дня</h2>'+bookmark(w)+'</div>'+art(w)+'<h3>'+w.display+'</h3>'+w.r+'<p>'+example(w,0)+'</p></section>'}
function tasksPage(){return '<h1>Задания</h1>'+taskCard()+'<section class="panel"><h2>Ежедневная награда</h2><p>Выполните три задания до полуночи и заберите 10 кристаллов. За каждый урок вы получаете 20 XP, за тренировку — 10 XP.</p>'+button('home','К урокам')+'</section>'}
function week(){return '<section class="card"><h2>Последние 7 дней</h2><div class="week">'+Array.from({length:7},(_,i)=>{let d=new Date();d.setDate(d.getDate()+i-6);return '<div>'+d.toLocaleDateString('ru',{weekday:'short'})+'<span class="'+(state.history[day(i-6)]?.lessons?'on':'')+'">'+d.getDate()+'</span></div>'}).join('')+'</div></section>'}
const portraits=['Мужчина в красном картузе','Светловолосый мужчина','Мужчина с рыжей бородой','Мужчина в круглых очках','Дедушка с седыми усами','Женщина в красном платке','Женщина с косой','Рыжеволосая женщина','Женщина в круглых очках','Бабушка в сиреневом платке'];
const validPortrait=i=>Number.isInteger(i)&&i>=0&&i<portraits.length;
const currentPortrait=()=>validPortrait(state.avatar)?state.avatar:-1;
function avatarIcon(i){
 if(!validPortrait(i))return mascot();
 return '<span class="avatarPic" role="img" aria-label="'+portraits[i]+'" style="background-position:'+i%5*25+'% '+Math.floor(i/5)*100+'%"></span>'
}
function profileHeader(){
 return '<div class="profile">'+button('avatars',avatarIcon(currentPortrait()),'avatarEdit','aria-label="Выбрать аватарку"')+'<div class="profileName"><h2>'+esc(state.name)+'</h2>'+button('avatars','Сменить аватарку','link')+'</div>'+iconBtn('settings','settings','Настройки')+'</div>'
}
function avatarPicker(i=currentPortrait()){
 if(i!==-1&&!validPortrait(i))return;
 const choices=portraits.map((label,j)=>button('previewAvatar:'+j,avatarIcon(j),'avatarChoice','aria-pressed="'+(i===j)+'" aria-label="'+label+'"'));
 const group=(title,list)=>'<h3>'+title+'</h3><div class="avatarGroup">'+list.join('')+'</div>';
 popup('<div class="avatarPicker"><h2>Аватарка профиля</h2><div class="avatarPreview">'+avatarIcon(i)+'</div>'+group('Мужчины',choices.slice(0,5))+group('Женщины',choices.slice(5))+button('previewAvatar:-1',mascot()+'Мой спутник · '+activeLook().name,'avatarPet','aria-pressed="'+(i===-1)+'"')+button('saveAvatar:'+i,'Сохранить','primary wide',i===currentPortrait()?'disabled':'')+'</div>');
 if(arguments.length)modal.querySelector?.('[aria-pressed="true"]')?.focus({preventScroll:true})
}
function saveAvatar(i){
 if(page!=='user'||(i!==-1&&!validPortrait(i)))return;
 try{localStorage.setItem(key,JSON.stringify({...state,avatar:i}))}
 catch{return popup('<h2>Аватарка не сохранена</h2><p>Проверьте, разрешено ли сайту сохранять данные.</p>'+button('close','Закрыть','outline wide'))}
 state.avatar=i;modal.close();render();toast('Аватарка сохранена')
}

function profile(){
 let xp=Object.values(state.history).reduce((a,d)=>a+d.xp,0);
 return '<h1>Профиль</h1>'+profileHeader()+button('wardrobe',ic('gem')+'Образы · '+activeLook().name,'outline wide')+'<div class="grid">'+[['bolt',xp,'Всего XP'],['fire',streak(),'Дней подряд'],['book',state.vyKnown.length,'Слов и выражений'],['target',state.done+' / '+lessons.length,'Уроков курса']].map(([icon,v,t])=>'<div class="panel">'+ic(icon)+'<strong>'+v+'</strong>'+t+'</div>').join('')+'</div>'+examPanel()+week()+'<p>Правильных ответов за всё время — '+state.correct+' из '+state.answers+'.</p>'
}
function settings(){return '<h1>Настройки</h1><label>Ваше имя<input id="name" value="'+esc(state.name)+'" maxlength="24"></label><h3>Цель на день</h3><div class="chips">'+[20,30,50].map(g=>button('goal:'+g,g+' XP','chip '+(state.goal===g?'selected':''))).join('')+'</div>'+button('apply','Сохранить')+'<p>Прогресс хранится на этом устройстве в текущем браузере. Задания обновляются в полночь по местному времени.</p>'+button('news','Что нового в версии '+newsVersion,'outline wide')+installPanel()+button('sources','Материалы курса','link')}
function lives(){
 regen();
 let minutes=Math.max(1,Math.ceil((state.at+900000-Date.now())/60000));
 popup('<div class="big">'+ic('heart')+'</div><h2>Жизни · '+state.hearts+' из 5</h2><p>На каждом задании теряется не больше одной жизни. Если они закончатся, вы сможете завершить урок и повторить ошибки. В тренировках жизни не тратятся.</p>'+(state.hearts<5?'<p>Следующая жизнь через '+minutes+' мин. За тренировку можно вернуть одну сразу.</p>'+(state.gems>=5?button('refill','Все жизни за 5 '+ic('gem'),'primary wide'):'')+button('train:mix','Тренироваться','outline wide'):'')+(session?button('close','Продолжить','link'):''))
}
const norm=s=>normalize(s.replaceAll('́','')).replaceAll('ё','е').replace(/[-‐‑]/g,' ').replace(/\s+/g,' ').trim();
const pictures=[["obutki-sapogi","красные резиновые сапоги"],["gomonok-koshelek","кошелёк с монетами"],["silki-tsyplyata","три жёлтых цыплёнка"],["alyabysh-karavay","круглый румяный каравай"],["baraluzhina-luzha","большая лужа с кругами на воде"],["vichka-vetka","тонкая ветка с листьями"],["teneta-pautina","паутина с пауком"],["krasnogolovik-podosinovik","подосиновик с красной шляпкой"],["gubnitsa-gribnoy-sup","миска грибного супа"],["zharekha-griby","жареные грибы на сковороде"],["kislenka-shchavel","листья щавеля"],["gorokhovitsa-sup","гороховый суп"],["lisaped-velosiped","красный велосипед"],["portki-shtany","синие штаны"],["vyodro-pogoda","солнечная поляна в ясную погоду"],["izgorod","деревянная ограда с калиткой"],["sokhach-los","лось с большими рогами"],["potka-ptitsa","воробей"],["mizgir-pauk","мохнатый паук"],["paut-slepen","слепень с прозрачными крыльями"],["ukhobotye-odezhda","рваная одежда"],["bakhary-lapti","пара плетёных лаптей"],["prometok-seno","большая копна сена"],["beremya-drov","охапка дров"],null,["permeni-pelmeni","тарелка пельменей"],["khrenoder","закуска из помидоров и хрена"],null,["obabok-podberezovik","подберёзовик"],["veres-mozhzhevelnik","ветка можжевельника с тёмными ягодами"],["kolotun-moroz","снежинка как символ сильного мороза"],["popleskunchiki-dozhdi","дождевые тучи над лужами"]];
const art=(w)=>w.pic<0?'':'<img width="312" height="312" decoding="async" class="art" src="'+pictures[w.pic][0]+'.jpg" alt="'+esc((session?'':w.display+' — ')+pictures[w.pic][1])+'">';
const moods={idle:['lisenok-dymkovo','Лисёнок в наряде с дымковским узором'],yes:['lisenok-raduetsya','Лисёнок радуется'],no:['lisenok-grustit','Лисёнок загрустил']};
// Each row contains the greeting, success and retry poses, in that order.
const looks=[
 ['fox','Огонёк','Дымковский лисёнок',0,0,0,'Айда учить вятские слова!'],
 ['scarf','Марфуша','Лисичка в платочке',3,1,0,'Поболтаем по-вятски?'],
 ['bear','Потап','Медвежонок',6,1,1,'Слово за словом — и дело в шляпе!'],
 ['hare','Дуня','Зайка с бантом',9,1,2,'Прыг-скок, и мы на уроке!'],
 ['wolf','Егор','Волчонок в картузе',12,2,0,'Глянь-ко, сколько слов нас ждёт!'],
 ['squirrel','Ася','Белочка в бусах',16,2,1,'Соберём слова про запас?'],
 ['badger','Проша','Барсучок-художник',20,2,2,'Я рисую узоры, а ты собираешь слова!'],
 ['music','Тимоша','Лисёнок с балалайкой',25,4,0,'С тебя словечко, с меня частушка!'],
 ['snow','Морозка','Зимняя лисичка',32,4,1,'Мороз щиплет за нос, а мы учимся!'],
 ['owl','Снежана','Полярная совушка',45,3,0,'Днём и ночью я за новые слова!'],
 ['moose','Яромир','Лось-княжич',60,3,1,'Айда в лес по следам старых слов!'],
 ['lynx','Злата','Рысь-царица',80,3,2,'Покажем, как на Вятке говорят?']
].map(([id,name,title,price,sheet,row,hello],i)=>({id,name,title,price,sheet,row,hello,tier:Math.floor(i/3)}));
const tiers=['Классические','Редкие','Сказочные','Легендарные'];
const findLook=id=>looks.find(l=>l.id===id);
const ownedIds=ids=>looks.filter(l=>!l.price||(Array.isArray(ids)&&ids.includes(l.id))).map(l=>l.id);
state.ownedLooks=ownedIds(state.ownedLooks);
if(!state.ownedLooks.includes(state.look))state.look='fox';
const activeLook=()=>findLook(state.look)||looks[0];
function frame(l,m){
 const col=['idle','yes','no'].indexOf(m),rows=l.sheet===4?2:3;
 return l.sheet?{src:'animals-'+l.sheet+'.jpg',col,row:l.row,rows,cols:3}:
 {src:moods[m][0]+'.jpg',col:0,row:0,rows:1,cols:1}
}
function mascot(m='idle',l=activeLook()){
 if(!['idle','yes','no'].includes(m))m='idle';
 const f=frame(l,m),label=l.name+' — '+({idle:'приветствует',yes:'радуется',no:'грустит'})[m];
 const style='background-image:url('+f.src+');background-size:'+f.cols*100+'% '+f.rows*100+'%;background-position:'+f.col*50+'% '+f.row*100/Math.max(1,f.rows-1)+'%';
 return '<span role="img" aria-label="'+label+'" class="mascot '+m+' friend-'+l.id+'" style="'+style+'"></span>'
}
const crystal=n=>'<span class="jewel">'+ic('gem')+n+'</span>';
let shopScroll=0;
function wardrobe(back=false){
 if(!back)shopScroll=0;
 const cards=looks.map((l,i)=>{
 const on=l.id===state.look,owned=state.ownedLooks.includes(l.id);
 const badge=on?'✓ Выбран':owned?'В коллекции':crystal(l.price);
 return (i%3===0?'<h3 class="shelf tier'+l.tier+'">'+tiers[l.tier]+'</h3>':'')+
 button('viewLook:'+l.id,'<span class="portrait">'+mascot('idle',l)+'</span><strong>'+l.name+'</strong><span class="badge">'+badge+'</span>','lookCard tier'+l.tier+(on?' wearing':owned?' acquired':''),'aria-label="'+l.name+', '+l.title+', '+(on?'выбран':owned?'в коллекции':l.price+' кр.')+'"')
 }).join('');
 popup('<div class="wardrobe"><h2>Лавка образов</h2><div class="collection"><span>Собрано '+state.ownedLooks.length+' из '+looks.length+'</span>'+button('gem',crystal(state.gems),'purse','aria-label="Кристаллы, '+state.gems+'. Как заработать"')+'</div><div class="shelves">'+cards+'</div></div>');
 modal.scrollTop=shopScroll
}
function viewLook(id,m){
 const l=findLook(id);if(!l)return;
 if(!m)shopScroll=modal.scrollTop;
 if(!['idle','yes','no'].includes(m))m='idle';
 const owned=state.ownedLooks.includes(id),left=state.gems-l.price;
 const action=id===state.look?button('close','Уже выбран','outline wide'):
 owned?button('chooseLook:'+id,'Выбрать бесплатно','primary wide'):
 left<0?'<p class="missing">Не хватает '+crystal(-left)+' из '+l.price+'</p>'+button('gem','Как заработать?','outline wide'):
 button('buyLook:'+id,'Купить за '+crystal(l.price),'primary wide')+'<div class="remaining">После покупки останется '+crystal(left)+'</div>';
 const preview=['Привет','Верно','Ошибка'].map((t,i)=>{
 const pose=['idle','yes','no'][i];
 return button('viewLook:'+id+':'+pose,t,'pose '+pose,'aria-pressed="'+(pose===m)+'"')
 }).join('');
 popup('<div class="fitting tier'+l.tier+'"><div class="shopNav">'+button('wardrobe:back','‹ Все образы','backLooks')+crystal(state.gems)+'</div><div class="showcase"><h2>'+l.name+'</h2><span>'+l.title+'</span>'+mascot(m,l)+'</div><div class="poses">'+preview+'</div><div class="greeting" aria-live="polite">'+(m==='idle'?l.hello:m==='yes'?'Баско! Так держать!':'Попробуем ещё раз?')+'</div>'+action+'</div>');
 if(arguments.length>1&&arguments[1])modal.querySelector?.('[aria-pressed="true"]')?.focus({preventScroll:true})
}
function chooseLook(id,buy){
 const l=findLook(id);if(!l||id===state.look)return;
 const owned=state.ownedLooks.includes(id);
 if(owned===buy||(!owned&&(!Number.isSafeInteger(state.gems)||state.gems<l.price)))return;
 const prev={look:state.look,ownedLooks:state.ownedLooks,gems:state.gems};
 if(!owned){state.gems-=l.price;state.ownedLooks=[...state.ownedLooks,id]}
 state.look=id;
 try{localStorage.setItem(key,JSON.stringify(state))}catch{
 Object.assign(state,prev);
 return popup('<h2>Образ не сохранён</h2><p>Кристаллы остались у вас. Проверьте, разрешено ли сайту сохранять данные.</p>'+button('close','Понятно','outline wide'))
 }
 render();
 popup('<div class="fitting tier'+l.tier+'"><div class="showcase">'+mascot('yes',l)+'<h2>'+l.name+' теперь с вами!</h2></div><p>Образ можно менять бесплатно. На счету '+crystal(state.gems)+'</p>'+button('home','К урокам','primary wide')+button('wardrobe:back','Все образы','link')+'</div>')
}
// Keep the wallet and the collection together when another tab spends or earns crystals.
window.addEventListener('storage',e=>{
 if(e.key!==key||!e.newValue)return;
 let latest;try{latest=JSON.parse(e.newValue)}catch{return}
 if(!Number.isSafeInteger(latest?.gems)||latest.gems<0)return;
 const ids=ownedIds(latest.ownedLooks),id=ids.includes(latest.look)?latest.look:'fox';
 if(state.gems===latest.gems&&state.look===id&&ids.join()===ownedIds(state.ownedLooks).join())return;
 state.gems=latest.gems;state.look=id;state.ownedLooks=ids;
 if(!session&&!scoreView&&['home','user'].includes(page)){
 if(!modal.open||modal.querySelector?.('.wardrobe,.fitting'))Object.assign(state,latest,{look:id,ownedLooks:ids});
 if(modal.querySelector?.('.wardrobe,.fitting'))wardrobe(true);
 if(!modal.open||modal.querySelector?.('.wardrobe'))render()
 }
});

function formIn(template,display){
 const prefix=template.split('_')[0].trim();
 return /(?:^|[.!?…])\s*[«„“"—–-]*\s*$/u.test(prefix)||/[«„“"]$/u.test(prefix)?display:display.toLowerCase();
}
function example(w,j){const line=w.examples[j];return line.replace('_','<b>'+formIn(line,w.display)+'</b>')}
function citation(w){
 const area=w.area?'<span>'+w.area+'</span>':'';
 const link=(url,txt)=>'<a href="'+url+'" target="_blank" rel="noopener">'+txt+' ↗</a>';
 return '<div class="dialInfo">'+area+(w.note?'<p>'+w.note+'</p>':'')+(w.url?link(w.url,w.source):'<span class="recheck">Местный источник и ударение уточняются</span>')+(w.u==='Буровить'?' · '+link('https://ruslang.ru/doc/anikin/Anikin-RES-V.pdf#page=179','Аникин, т. 5'):'')+'</div>';
}

const learnedPool=()=>words.filter(w=>w.i<=state.done||state.vyKnown.includes(w.id));
const tip=['Рассмотрите картинки. Новое слово можно увидеть в предложении, раскрыв его в словаре.','Запоминайте слова по смыслу. Подсказка поможет вспомнить нужное значение.','Одно слово может иметь несколько значений. Обращайте внимание на ситуацию.','Попробуйте сначала ответить на вопрос сами, затем сравните варианты.','Обратите внимание, какое действие описано в предложении.','Различайте похвалу, дружеское обращение и насмешку.','Улавливайте оттенки значения по деталям разговора.','Восстановите выражения целиком. Вспомните, когда и кому так говорят.'];
function entry(w){
 return '<div class="entry ventry">'+(w.pic>=0?button('zoom:'+w.id,art(w),'zoom','aria-label="Увеличить рисунок"'):'')+'<details><summary><b>'+w.display+'</b>'+(state.vyKnown.includes(w.id)?'<em>✓</em>':'')+'<span>'+w.r+'</span></summary><p>'+example(w,0)+'</p><p>'+example(w,1)+'</p>'+citation(w)+'</details>'+bookmark(w)+'</div>'
}
function dictionary(){return '<h1>Словарь</h1><details class="dial"><summary>Как звучит Вятка</summary><div><p>Прислушайтесь к речи из разных районов. Жители двух соседних деревень могут говорить по-разному.</p><h3>Слышите «о»?</h3><p>Скажите «вода́». Если в первом слоге отчётливо слышно «о», это оканье. Оно есть, например, в лальских говорах на северо-западе области. А в Шурме Уржумского района можно услышать и аканье.</p><h3>Один звук вместо двух</h3><p>В некоторых центральных говорах «ц» и «ч» звучат одинаково. Представьте, что «чай» начинается с мягкого «ц». Это цоканье. Если, наоборот, в «улица» звучит «ч», это чоканье.</p><h3>Куда делся слог?</h3><p>«Он зна́ет» может звучать как «он знат». В середине слова исчезает звук й, а два гласных сливаются. Так же из «быва́ет» получается «быва́т». Такое сокращение называют стяжением.</p><h3>«Дом-от» и «изба-та»</h3><p>В части севернорусских говоров частица после слова меняет форму. Сравните «дом-от», «изба-та», «окно-то», «дома-те». Она помогает выделить то, о чём идёт речь. На Вятке встречается и неизменяемое «-то», например «корова-то».</p><h3>Ушёл и сейчас отсутствует</h3><p>В некоторых русских говорах вместо «он уже ушёл» можно услышать «он уже ушедши». Мы узнаём и о прошлом действии, и о его результате сейчас. Это пример перфекта для сравнения. Чтобы отнести его к конкретному вятскому селу, нужна местная запись.</p><p><a href="https://orgvyatka.vyatsu.ru/audio_map/index.php" target="_blank" rel="noopener">Послушать записи на аудиокарте ВятГУ ↗</a></p><p><a href="https://orgvyatka.vyatsu.ru/" target="_blank" rel="noopener">Группы говоров Вятки</a> · <a href="https://ru.wikipedia.org/wiki/Вятские_говоры" target="_blank" rel="noopener">Стяжение</a> · <a href="https://nirs.hse.ru/nirs/results/nirs-2015.pdf#page=197" target="_blank" rel="noopener">Частицы</a> · <a href="https://rjano.ruslang.ru/sites/default/files/journals/2002/2002-2.pdf#page=171" target="_blank" rel="noopener">Формы на -ши</a></p></div></details><a class="allTerms" href="slovar.html">Все слова по алфавиту →</a><p>'+words.length+' слов и выражений. Нажмите на слово, чтобы увидеть примеры и источники. Реплики составлены для занятий. Даты относятся к записям в словарях. Место записи не ограничивает распространение слова. Ударения предварительные и могут различаться по районам.</p><label class="search">'+ic('search')+'<input id="query" type="search" placeholder="Слово, значение или район" aria-label="Поиск"></label><div class="chips vyFilters">'+['Все','Изученные','Избранное','Ошибки'].map(f=>button('filter:'+f,f,'chip '+(f===filter?'selected':''))).join('')+'</div><div id="list"></div><p>В разных районах значения могут отличаться. Часть слов встречается и в других говорах.</p>'+button('sources','Источники словаря','link')}
function fillDictionary(){
 const q=norm($('#query').value),pool={'Изученные':state.vyKnown,'Избранное':state.vySaved,'Ошибки':state.vyErrors}[filter];
 let h='';
 lessons.forEach((l,i)=>{const a=l.words.filter(w=>(!pool||pool.includes(w.id))&&norm([w.u,w.r,w.area,l.title].join(' ')).includes(q));
 if(a.length)h+='<div class="between vtopic"><h3>'+l.title+'</h3>'+button('train:topic:'+i,'Упражнение','link')+'</div>'+a.map(entry).join('')});
 $('#list').innerHTML=(filter==='Избранное'&&!q?previousSaved():'')+(h||((filter==='Избранное'&&!q&&previousSaved())?'':'<p>'+(q?'Ничего не найдено.':filter==='Ошибки'?'Ошибок пока нет.':filter==='Избранное'?'Добавьте слова с помощью закладок.':'Завершите первый урок.')+'</p>'))
}
function practice(){
 return '<h1>Тренировка</h1><p>За каждую тренировку вы получите 10 XP и восстановите одну жизнь.</p>'+[
 ['practice','Смешанная тренировка','Повторите слова из пройденных уроков и текущей темы.','mix',1],
 ['vy','Вставьте слово или выражение','Выберите подходящее слово по смыслу предложения.','context',1],
 ['star','По картинкам','Вспомните названия предметов, блюд и животных.','image',1],
 ['book','Письмо по памяти','Ударение можно не ставить. Букву ё можно заменить на е.','writing',1],
 ['target','Работа над ошибками',state.vyErrors.length?'Осталось слов для повторения — '+state.vyErrors.length:'Здесь появятся слова, в которых вы ошиблись.','errors',state.vyErrors.length],
 ['heart','Избранное',state.vySaved.length?'Сохранено слов — '+state.vySaved.length:'Добавляйте слова в избранное в словаре.','stars',state.vySaved.length]
 ].map(([icon,title,sub,kind,ready])=>'<section class="panel exercise"><div>'+ic(icon)+'<h2>'+title+'</h2></div><p>'+sub+'</p>'+(ready?button('train:'+kind,'Начать'):'')+'</section>').join('')
}
function showCourse(){popup('<h2>Говоры Вятки</h2><p>'+state.done+' из '+lessons.length+' уроков · '+words.length+' слов и выражений</p>'+sections.map((s,j)=>button('section:'+j,'<small>Раздел '+(j+1)+'</small><b>'+s+'</b><span>'+Math.max(0,Math.min(4,state.done-4*j))+' / 4</span>','courseRow '+(section===j?'selected':''))).join('')+button('examInfo',ic(unlocked()?'crown':'lock')+'Контрольный экзамен','outline wide examLink'))}
function guide(j){popup('<h2>'+sections[j]+'</h2><p>'+tip[j]+'</p>'+lessons.slice(j*4,j*4+4).map(l=>'<h3>'+l.title+'</h3>'+l.words.map(entry).join('')).join('')+button('close','Закрыть','outline wide'))}
function start(i,kind,topic){
 if(kind==='exam')return examInfo();
 regen();
 if(!kind&&i>state.done)return popup('<div class="big gray">'+ic('lock')+'</div><h2>'+lessons[i].title+'</h2><p>Сначала пройдите урок «'+lessons[state.done].title+'».</p>'+button('lesson:'+state.done,'К текущему уроку','primary wide'));
 if(!kind&&!state.hearts)return lives();
 let pool=kind==='topic'?lessons[topic].words:kind==='errors'?state.vyErrors.map(word):kind==='stars'?state.vySaved.map(word):kind==='image'?words.filter(w=>w.pic>=0):kind?learnedPool():lessons[i].words;
 let a=kind?shuffle(pool.filter(Boolean)).slice(0,6):pool;
 if(!a.length)return;
 const queue=[];
 function add(w,t){if(!w)return;queue.push({w,t,variant:state.vySeen[w.id]===1?0:1})}
 if(!kind){
 for(let j=0;j<a.length;j++){
 const w=a[j];
 add(w,w.pic>=0?['image','picture'][j%2]:i<8?'choose':j%2?'reverse':'choose')
 }
 if(i<4)add(a[2],'choose');
 add(a[0],'pairs');
 add(a[1],'gap');
 add(a[2],'context');
 add(a[3],i<4?'reverse':'truth');
 if(i>=4)add(a[0],i>=12?'build':'spell');
 if(i>=8)add(a[3],'type');
 if(i>=12)add(a[1],'spell');
 if(i>=16)add(a[0],'write');
 if(i>=20)add(a[2],'usage');
 if(i>=24)add(a[3],'build');
 }else{
 a.forEach((w,j)=>add(w,kind==='image'?(j%2?'picture':'image'):kind==='writing'?(j%2?'type':'write'):['topic','context','errors'].includes(kind)?'context':['choose','reverse','gap','truth','spell','usage'][j%6]));
 if(a.length<3)a.forEach(w=>add(w,'type'))
 }
 session={i,kind,queue,items:a,total:queue.length,hits:0,combo:0,tries:0,before:state.correct,missed:[],review:[],reviewed:0,phase:'main',intro:!kind,label:kind?'Тренировка':lessons[i].title};
 modal.close();window.scrollTo(0,0);
 if(!kind)return renderQuiz();
 nextQuestion()
}
function intro(s){
 return '<div class="lesson"><div class="quizTop">'+iconBtn('exit','close','Выйти')+'<small>Урок '+(s.i+1)+' из '+lessons.length+'</small></div><section class="quiz intro">'+mascot()+'<h1>'+s.label+'</h1><p>Запомните четыре слова. Нажмите на любое, чтобы посмотреть примеры.</p>'+s.items.map(entry).join('')+'</section><footer><div><span>'+s.total+' заданий</span>'+button('begin','Начать урок')+'</div></footer></div>'
}
function nextQuestion(){
 const s=session;
 if(!s.queue.length&&s.kind==='exam')return examFinish(s);
 if(!s.queue.length&&s.phase==='main'&&s.review.length){
 s.phase='review';s.queue=shuffle(s.review);s.review=[];
 }
 if(!s.queue.length)return finish();
 const q=s.queue.shift(),{w,t}=q;
 Object.assign(s,{q,choice:null,built:[],feedback:null,input:'',help:false,failed:false,blocked:[],left:null,right:null,pairs:[],mood:'idle',message:'',pairErrors:[],pairBad:[],lockedTokens:0});
 let pool=lessons[w.i].words.filter(x=>x!==w);
 if(t==='picture')pool=words.filter(x=>x!==w&&x.pic>=0);
 s.opts=shuffle([w,...shuffle(pool).slice(0,w.i<8||t==='picture'?2:3)]);
 if(t==='truth')s.claim=Math.random()<.5?w:shuffle(pool)[0];
 if(t==='pairs'){s.l=shuffle(lessons[w.i].words);s.r=shuffle(s.l)}
 if(t==='gap'){
 let arr=[...w.u.toLowerCase()],pos=shuffle(arr.map((c,i)=>/[а-яё]/i.test(c)?i:-1).filter(i=>i>0))[0];
 s.letter=arr[pos];arr[pos]='＿';s.mask=arr.join('');s.letters=shuffle([s.letter,...shuffle([...'аоиеызлмрнсткпвд'].filter(c=>c!==s.letter)).slice(0,3)])
 }
 if(t==='spell'||t==='build'){
 let parts=w.u.toLowerCase().split(' ');
 if(t==='spell')parts=[...w.u.toLowerCase()];
 else if(parts.length<2){
 let full=w.examples[q.variant].replace('_',formIn(w.examples[q.variant],w.display)).split(/\s+/);
 let index=full.findIndex(x=>norm(x).includes(norm(w.u)));
 let size=Math.min(full.length,6),from=Math.max(0,Math.min(index-2,full.length-size));
 parts=full.slice(from,from+size);s.leading=full.slice(0,from).join(' ');s.trailing=full.slice(from+size).join(' ');
 }else{s.leading='';s.trailing=''}
 s.parts=parts;s.tokens=shuffle(parts);
 if(s.tokens.join('')===s.parts.join(''))s.tokens.push(s.tokens.shift())
 }
 renderQuiz();window.scrollTo(0,0)
}
const titles={choose:'Что значит это слово?',reverse:'Как говорят на Вятке?',image:'Что на картинке?',picture:'Выберите картинку',type:'Напишите по-вятски',write:'Впишите слово или выражение',pairs:'Найдите пары',gap:'Вставьте букву',build:'Соберите фразу',context:'Вставьте слово или выражение',spell:'Соберите слово',truth:'Верно ли значение?',usage:'Где подходит это слово?'};
function ready(s){
 let t=s.q.t;
 if(['write','type'].includes(t))return !!s.input.trim();
 if(['build','spell'].includes(t))return s.built.length===s.parts.length;
 if(t==='pairs')return false;
 return s.choice!==null
}
function renderQuiz(){
 let s=session;if(s.finished)return;
 if(s.intro){root.innerHTML=intro(s);return}
 let {q:{w,t,variant},feedback:f}=s, html='',prompt='',review=s.phase==='review';
 let option=(id,txt)=>button('pick:'+id,txt,'answer '+(s.choice===id?'selected ':'')+(s.blocked.includes(id)?'bad':''),s.blocked.includes(id)||f?'disabled':'');
 if(['choose','reverse','picture','image','usage'].includes(t)){
 prompt=t==='image'?art(w):t==='reverse'?w.r:w.display;
 html='<div class="options '+t+'">'+s.opts.map((a,j)=>option(a.id,t==='picture'?art(a):'<small>'+(j+1)+'</small>'+(t==='choose'?a.r:t==='usage'?a.examples[variant].replace('_','___'):a.display))).join('')+'</div>'
 }
 if(t==='truth'){prompt=w.display+' — '+s.claim.r;html='<div class="options">'+option(1,'Верно')+option(0,'Неверно')+'</div>'}
 if(t==='context'||t==='write'){
 const selected=f?w:word(s.choice);
 prompt=w.examples[variant].replace('_','<mark>'+(selected?formIn(w.examples[variant],selected.display):'…')+'</mark>');
 if(t==='context')html='<div class="options">'+s.opts.map((a,j)=>option(a.id,'<small>'+(j+1)+'</small>'+formIn(w.examples[variant],a.display))).join('')+'</div>'
 }
 if(t==='gap'){prompt=s.mask+'<sub>'+w.r+'</sub>';html='<div class="letters">'+s.letters.map((c,i)=>option(i,c)).join('')+'</div>'}
 if(t==='type'||t==='write'){
 if(t==='type')prompt=w.r;
 html='<input type="text" id="typing" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Ваш ответ" placeholder="Введите слово или выражение" '+(f?'readonly':'')+' value="'+esc(s.input)+'">'
 }
 if(t==='pairs'){
 prompt='Соедините слова слева со значениями справа.';
 html='<div class="pairs">'+['l','r'].map((col,c)=>'<div>'+s[col].map(a=>button('pair:'+col+':'+a.id,c?a.r:a.display,'answer '+(s.pairs.includes(a.id)?'paired':(c?s.right:s.left)===a.id?'selected':s.pairBad.includes(col+a.id)?'bad':''),s.pairs.includes(a.id)?'disabled':'')).join('')+'</div>').join('')+'</div>'
 }
 if(t==='build'||t==='spell'){
 const spell=t==='spell',label=x=>x===' '?'␣':esc(x);
 prompt=spell?w.r+(w.u.includes(' ')?'<sub>␣ обозначает пробел</sub>':''):w.u.includes(' ')?w.r:'Восстановите пример со словом «'+w.display.toLowerCase()+'»';
 html='<div class="'+(spell?'spelling':'phrase')+'"><div class="sentence">'+(spell?'':s.leading)+s.built.map((n,j)=>button('undo:'+j,label(s.tokens[n]),'answer',j<s.lockedTokens||f?'disabled':'')).join('')+(spell?'':s.trailing)+'</div><div class="tokens">'+s.tokens.map((p,n)=>button('add:'+n,label(p),'answer',s.built.includes(n)||f?'disabled':'')).join('')+'</div></div>'
 }
 const heading=review?'Повтор ошибок':s.label, total=review?s.reviewTotal:s.total;
 const pos=review?s.reviewed:s.hits;
 const answer=t==='pairs'?'Все пары найдены':w.display+' — '+w.r;
 let help=t==='pairs'?s.l.filter(a=>!s.pairs.includes(a.id)).map(a=>a.display+' — '+a.r).join(' · '):t==='build'?s.parts.join(' '):answer;
 let message=f?'Верно!':s.message;
 let foot=f?'<div><h2>'+message+'</h2>'+answer+'</div>'+button('next','Далее'):'<div>'+(message?'<strong role="status">'+message+'</strong>':'')+(s.kind==='exam'?'':button('help',s.help?'Скрыть подсказку':'Подсказка','link'))+'</div>'+(t==='pairs'?'<b>'+s.pairs.length+' / 4</b>':button('check','Проверить','primary',ready(s)?'':'disabled'));
 if(s.kind==='exam'&&f)foot='<div><h2>'+(s.failed?'Исправлено!':'Верно!')+'</h2>'+answer+'</div>'+button('next',pos===total?'Результат':'Далее');
 root.innerHTML='<div class="lesson"><div class="quizTop">'+iconBtn('exit','close',s.kind==='exam'?'Выйти из экзамена':'Выйти из урока')+'<div class="bar"><i style="width:'+100*pos/total+'%"></i></div>'+(s.kind==='exam'?'<b class="examCount">'+examWords(s.review.length)+'</b>':'<b class="heart">'+ic('heart')+(s.kind?'∞':state.hearts)+'</b>')+'</div><div class="quiz"><small>'+heading+' · '+Math.min(total,pos+(f?0:1))+' из '+total+'</small><h1>'+titles[t]+'</h1><div class="question '+(t==='pairs'?'pairHead':'')+'">'+mascot(s.mood)+'<div>'+prompt+'</div></div>'+html+(s.help&&!f?'<p class="hint">'+help+'</p>':'')+'</div><footer class="'+(f?'right':s.mood==='no'?'incorrect':'')+'"><div aria-live="polite">'+foot+'</div></footer></div>'
}

function record(ok,ids){
 const s=session;
 state.answers++;s.tries++;
 if(ok){
 state.correct++;s.combo++;
 const d=getDay();d.best=Math.max(d.best,s.combo);
 s.mood='yes';s.message='';
 if(s.kind==='errors')ids.forEach(id=>toggle(state.vyErrors,id,false))
 }else{
 s.combo=0;s.mood='no';s.message='Попробуйте ещё раз';
 for(let id of ids){toggle(s.missed,id,true);toggle(state.vyErrors,id,true)}
 if(!s.failed){
 if(s.phase==='main'){
 s.review.push({...s.q});s.reviewTotal=s.review.length;
 if(!s.kind&&state.hearts){regen();if(state.hearts===5)state.at=Date.now();state.hearts--}
 }
 s.failed=true;
 }
 }
 save()
}
function solved(){
 let s=session;
 s.feedback=true;s.mood='yes';s.message='';
 if(s.phase==='review')s.reviewed++;else s.hits++;
 if(s.q.t!=='pairs')state.vySeen[s.q.w.id]=s.q.variant;
 save()
}
function pair(col,id){
 const s=session;
 if(s.pairs.includes(id))return;
 let side=col==='l'?'left':'right';
 s[side]=s[side]===id?null:id;
 s.pairBad=[];s.mood='idle';s.message='';
 if(s.left!==null&&s.right!==null){
 let ok=s.left===s.right;
 record(ok,[s.left,s.right]);
 if(ok){s.pairs.push(id);if(s.pairs.length===s.l.length)solved()}
 else{s.pairBad=['l'+s.left,'r'+s.right];s.message='Эти слова не подходят. Найдите другую пару.'}
 s.left=s.right=null
 }
 renderQuiz()
}
function check(){
 const s=session;if(s.feedback||!ready(s))return;
 const {w,t}=s.q;
 let ok=s.choice===w.id;
 if(t==='truth')ok=s.choice===Number(s.claim.id===w.id);
 if(t==='gap')ok=s.letters[s.choice]===s.letter;
 if(t==='type'||t==='write')ok=norm(s.input)===norm(w.u);
 if(t==='build'||t==='spell')ok=s.built.every((n,i)=>s.tokens[n]===s.parts[i]);
 record(ok,[w.id]);
 if(ok)solved();
 else if(t==='type'||t==='write'){
 s.message='Исправьте ответ. Верно — «'+w.display.toLowerCase()+'».';
 }else if(t==='build'||t==='spell'){
 const k=s.built.findIndex((n,j)=>s.tokens[n]!==s.parts[j]);
 s.built=s.built.slice(0,k);s.lockedTokens=k;s.message='Следующая часть — «'+(s.parts[k]===' '?'пробел':s.parts[k])+'».'
 }else{
 s.blocked.push(s.choice);s.choice=null;
 if(['context','image','choose','reverse','picture'].includes(t)){
 const other=word(s.blocked[s.blocked.length-1]);
 s.message=other.display+' — '+other.r+'. Попробуйте ещё раз.'
 }
 if(t==='truth')s.message='Вспомните значение «'+w.r+'».';
 if(t==='gap')s.message='Проверьте букву. Ищем «'+w.r+'».'
 }
 renderQuiz();
 if(!ok&&['type','write'].includes(t)){$('#typing').focus();$('#typing').select()}
}
function finish(){
 let s=session;if(s.finished)return;s.finished=true;
 let d=getDay(),xp=s.kind?10:20;
 d.xp+=xp;d.lessons++;
 const firstCompletion=!s.kind&&s.i===state.done;
 if(!s.kind){if(firstCompletion)state.done++;
 section=Math.min(sections.length-1,Math.floor(state.done/4));
 if(state.done===s.i+1&&state.done%4===0&&!state.chests.includes(Math.floor(s.i/4)))section=Math.floor(s.i/4)
 }else{regen();state.hearts=Math.min(5,state.hearts+1)}
 s.items.forEach(w=>toggle(state.vyKnown,w.id,true));
 state.gems+=s.kind?1:3;save();
 const showThanks=firstCompletion&&(state.done%5===0||state.done===lessons.length);
 const report=s.missed.length?'<h3>Разобрали ошибки</h3>'+s.missed.map(id=>'<div class="entry"><b>'+word(id).display+'</b><span>'+word(id).r+'</span></div>').join(''):'<p>Все задания с первой попытки!</p>';
 root.innerHTML='<div class="result">'+mascot('yes')+'<h1>'+(s.kind?'Тренировка завершена!':state.done===lessons.length?'Все уроки пройдены!':'Урок пройден!')+'</h1><div class="prizes"><b>'+ic('bolt')+'+'+xp+' XP</b><b>'+ic('target')+Math.round(100*(state.correct-s.before)/Math.max(s.tries,1))+'%</b><b>'+ic('gem')+'+'+(s.kind?1:3)+'</b></div>'+(firstCompletion?peoplePrize(state.done):"")+report+(!s.kind&&unlocked()&&s.i===lessons.length-1?button('examInfo','К экзамену','primary wide')+button('quit','К карте','link'):button('quit','Продолжить','primary wide'))+(showThanks?thanksWidget():'')+'</div>';window.scrollTo(0,0)
}
function act(a){
 let [k,v,z]=a.split(':'),n=Number(v),s=session;
 if(k==='person'&&(!s||s.finished))return showPerson(n);
 if(k==='collected'&&!s){onlyMine=!onlyMine;render();return}
 if(k==='close')return modal.close();
 if(k==='examInfo'&&(!s||s.finished))return examInfo();
 if(k==='examStart'&&(!s||s.finished))return examStart();
 if(k==='examResult'&&!s)return showExamResult(v);
 if(k==='examBack'&&!s){scoreView=null;sharedFile=null;modal.close();return render(true)}
 if(k==='examReview'&&!s&&scoreView)return examReview(scoreView);
 if(['examShare','examPng','examCopy'].includes(k)&&scoreView&&!s)return exportExam(k);
 if(k==='exit'&&s?.kind==='exam')return popup('<h2>Прервать экзамен?</h2><p>Текущая попытка не сохранится. Уже полученные звания останутся в профиле.</p>'+button('close','Продолжить','primary wide')+button('quit','Выйти','link'));
 if(k==='quit'){session=null;modal.close();return render(true)}
 if(k==='exit')return popup('<h2>Выйти из урока?</h2><p>Этот урок придётся начать заново. Пройденные уроки сохранятся.</p>'+button('close','Продолжить','primary wide')+button('quit','Выйти','link'));
 if(k==='zoom'){
 const w=word(n);
 return popup('<div class="enlarged">'+art(w)+'<div class="between"><h2>'+w.display+'</h2>'+bookmark(w)+'</div><p class="def">'+w.r+'</p><p>'+example(w,0)+'</p><p>'+example(w,1)+'</p>'+citation(w)+'</div>')
 }
 if(k==='star'){
 let add=!state.vySaved.includes(n);toggle(state.vySaved,n,add);save();
 document.querySelectorAll('[data-act="star:'+n+'"]').forEach(el=>el.outerHTML=bookmark(word(n)));
 if(!s&&page==='book'&&filter==='Избранное')fillDictionary();
 toast(add?'Добавлено в избранное':'Удалено из избранного');return
 }
 if(k==='refill'&&state.gems>=5){state.hearts=5;state.gems-=5;regen();save();modal.close();return render()}
 if(s){
 if(s.finished)return;
 if(k==='begin'&&s.intro){s.intro=false;return nextQuestion()}
 if(s.intro)return;
 if(k==='next'&&s.feedback)return nextQuestion();
 if(s.feedback)return;
 if(k==='pair')return pair(v,+z);
 if(k==='check')return check();
 if(k==='pick'&&!s.blocked.includes(n))s.choice=n;
 if(k==='add'&&!s.built.includes(n))s.built.push(n);
 if(k==='undo'&&n>=s.lockedTokens)s.built.splice(n,1);
 if(k==='help'&&s.kind!=='exam')s.help=!s.help;
 if(['pick','add','undo'].includes(k)){s.message='';s.mood='idle'}
 return renderQuiz()
 }

if(k in tabs){page=k;modal.close();if(k==='home')section=Math.min(sections.length-1,Math.floor(state.done/4));return render(true)}
 switch(k){
 case 'news':return showNews();
 case 'phone':return phoneGuide(v);
 case 'copyPhone':return copyPhone();
 case 'androidPrompt':return installAndroid();
 case 'course':return showCourse();
 case 'section':section=n;page='home';modal.close();return render(true);
 case 'guide':return guide(n);
 case 'lesson':return start(n);
 case 'train':return start(null,v,+z);
 case 'heart':return lives();
 case 'fire':return popup('<div class="big">'+ic('fire')+'</div><h2>Дней подряд · '+streak()+'</h2><p>Проходите хотя бы один урок или тренировку в день, чтобы поддерживать серию.</p>'+week());
 case 'avatars':return avatarPicker();
 case 'previewAvatar':return avatarPicker(n);
 case 'saveAvatar':return saveAvatar(n);
 case 'wardrobe':return wardrobe(v==='back');
 case 'viewLook':return viewLook(v,z);
 case 'buyLook':return chooseLook(v,true);
 case 'chooseLook':return chooseLook(v,false);
 case 'gem':return popup('<div class="big">'+ic('gem')+'</div><h2>Кристаллы · '+state.gems+'</h2><p>За урок вы получаете 3 кристалла, за тренировку — 1, за сундук — 5, за все задания дня — 10.</p><p>Образы стоят от 3 кристаллов. Менять купленные образы можно бесплатно. За 5 кристаллов можно восстановить все жизни.</p>'+button('wardrobe','Лавка образов','primary wide')+button('heart','Мои жизни','link'));
 case 'claim':if(!getDay().claimed&&goals().every(g=>g[2]>=g[3])){getDay().claimed=true;state.gems+=10;toast('Вы получили 10 кристаллов!');render()}return;
 case 'chest':{
 if(state.done<n*4+2)return popup('<div class="big">'+ic('chest')+'</div><h2>Сундук с наградой</h2><p>Пройдите первые два урока раздела, чтобы получить 5 кристаллов.</p>'+button('close','Понятно'));
 if(state.chests.includes(n))return toast('Вы уже получили эту награду');
 state.chests.push(n);state.gems+=5;render();return popup('<div class="big">'+ic('chest')+'</div><h2>Вы нашли 5 кристаллов!</h2>'+button('close','Отлично','primary wide'))}
 case 'filter':{filter=v;document.querySelectorAll('.chip').forEach(el=>el.classList.toggle('selected',el.textContent===v));return fillDictionary()}
 case 'goal':document.querySelectorAll('.chip').forEach(el=>el.classList.toggle('selected',el.dataset.act===a));return;
 case 'apply':state.goal=Number($('.selected').dataset.act.split(':')[1]);state.name=$('#name').value.trim()||'Ученик';save();toast('Настройки сохранены');return;
 case 'sources':return popup("<h2>Источники и пометы</h2><p>Реплики составлены для занятий. Даты относятся к записям в словарях. Место записи не ограничивает распространение слова. Ударения предварительные и могут различаться по районам.</p><p>СРНГ — «Словарь русских народных говоров». Номер листа в ссылке относится к PDF. РЭС — «Русский этимологический словарь» А. Е. Аникина.</p><p><a href=\"https://govori.vyatsu.ru/\" target=\"_blank\" rel=\"noopener\">Сетевой словарь ВятГУ</a> · <a href=\"https://www.vyatsu.ru/special/main/detail.php?ID=24333\" target=\"_blank\" rel=\"noopener\">Об областном словаре</a></p><p>В первоначальную подборку вошли также слова из новостных и учебных публикаций. Ссылки на словарные статьи и примеры приведены в 84 карточках. Для остальных 44 местный источник уточняется. Сплошная сверка по областному словарю ещё не завершена.</p>");
 }
}
const levels=[
 [1,'Вятский модник'],[3,'Вятский хват'],[5,'Знаток говора'],
 [7,'Бойкий балагур'],[10,'Вятский подмастерье'],[Infinity,'Олух молодой']
];
const rankFor=n=>levels.find(([high])=>n<=high)[1];
const unlocked=()=>state.done===lessons.length;
const examWords=n=>n+' '+(n%10===1&&n!==11?'ошибка':n%10>=2&&n%10<=4&&(n<12||n>14)?'ошибки':'ошибок');
const examStatus=r=>r.errors<=10?'Экзамен сдан':'Экзамен не сдан';
function levelTable(){
 return '<div class="levels">'+levels.map(([limit,title],i)=>{
 const low=i?levels[i-1][0]+1:0;
 return '<div><span>'+title+'</span><b>'+(isFinite(limit)?low+'–'+limit:low+' и больше')+'</b></div>'
 }).join('')+'</div>'
}
function examPanel(){
 let last=state.examLast,best=state.examBest;
 return '<section class="examGate '+(unlocked()?'open':'')+'"><div class="examHeading">'+ic(unlocked()?'crown':'lock')+'<div><small>Финал курса</small><h2>Контрольный экзамен</h2></div></div>'+
 (!unlocked()?'<p>Пройдите все уроки, чтобы получить доступ.</p><div class="vyProgress"><div class="bar"><i style="width:'+100*state.done/lessons.length+'%"></i></div><b>'+state.done+' / '+lessons.length+'</b></div>':last?'<p>Лучшее звание — <b>'+rankFor(best.errors)+'</b></p>'+button('examResult:last','Последний результат · '+(last.total-last.errors)+' из '+last.total,'outline wide')+(best.at!==last.at?button('examResult:best','Лучший результат · '+(best.total-best.errors)+' из '+best.total,'link'):''):'<p>Все уроки пройдены. Осталось узнать своё звание!</p>')+
 button('examInfo',unlocked()?(last?'Пересдать экзамен':'К экзамену'):'Условия и звания',unlocked()?'primary wide':'outline wide')+'</section>'
}
function examInfo(){
 popup('<div class="examHeading">'+ic(unlocked()?'crown':'lock')+'<h2>Контрольный экзамен</h2></div><p>По одному вопросу из каждого урока. Для зачёта нужно ответить верно минимум на 22 из 32 вопросов с первой попытки.</p><p>Ошибку можно сразу исправить. За один вопрос засчитывается не больше одной ошибки. Подсказок до ответа нет, жизни не тратятся.</p><div class="between"><strong>Звание</strong><strong>Ошибки</strong></div>'+levelTable()+(unlocked()?button('examStart','Начать экзамен','primary wide'):'<p>Завершено уроков — '+state.done+' из '+lessons.length+'.</p>'+button('home','К урокам','outline wide')))
}
function examStart(){
 if(!unlocked())return examInfo();
 const modes=['picture','image','choose','reverse','context','gap','image','picture',
 'usage','context','reverse','choose','spell','truth','usage','context',
 'type','gap','context','usage','reverse','spell','choose','write',
 'usage','write','context','type','reverse','choose','write','context'];
 let queue=lessons.map((l,i)=>{
 let t=modes[i],pool=l.words.filter(w=>w.u!=='Чё ли чё');
 if(t==='picture'||t==='image')pool=pool.filter(x=>x.pic>=0);
 if(!pool.length){pool=l.words;t='choose'}
 return {w:shuffle(pool)[0],t,variant:Math.random()<.5?0:1}
 });
 session={kind:'exam',queue:shuffle(queue),total:queue.length,hits:0,combo:0,tries:0,before:state.correct,missed:[],review:[],reviewed:0,phase:'main',label:'Экзамен'};
 modal.close();nextQuestion()
}
function examFinish(s){
 if(!unlocked()||s.finished||s.hits!==s.total)return;
 s.finished=true;
 const r={look:state.look,total:s.total,errors:s.review.length,at:Date.now(),miss:s.review.map(q=>({id:q.w.id,t:q.t,variant:q.variant}))};
 state.examLast=r;
 if(!state.examBest||r.errors<=state.examBest.errors)state.examBest=r;
 state.examCount=(state.examCount||0)+1;
 save();session=null;showExamResult('last',true)
}
function examReview(r){
 if(!unlocked()||!r?.miss.length)return;
 const queue=r.miss.filter(q=>word(q.id)).map(({id,t,variant})=>{
  const w=word(id);
  return {w,t:w.pic<0&&['picture','image'].includes(t)?'choose':t,variant}
 });
 if(!queue.length)return;
 session={kind:'errors',queue,items:queue.map(q=>q.w),total:queue.length,hits:0,combo:0,tries:0,before:state.correct,missed:[],review:[],reviewed:0,phase:'main',label:'Ошибки экзамена'};
 modal.close();nextQuestion()
}
let scoreView=null,sharedFile=null;
function showExamResult(which,justFinished=false){
 const r=which==='best'?state.examBest:state.examLast;
 if(!unlocked()||!r)return examInfo();
 modal.close();session=null;scoreView=r;sharedFile=null;
 const passed=r.errors<=10;
 root.innerHTML='<main class="examPage"><div class="between">'+button('examBack','К курсу','link')+'<small>'+(which==='best'?'Лучший результат':'Последний результат')+'</small></div><section class="diploma '+(passed?'':'retry')+'"><small>Говоры Вятки · Экзамен</small>'+mascot(passed?'yes':'no',findLook(r.look)||activeLook())+'<h1>'+rankFor(r.errors)+'</h1><h2>'+examStatus(r)+'</h2><div class="scoreRow"><b>'+(r.total-r.errors)+' из '+r.total+' верно</b><b>'+examWords(r.errors)+'</b></div></section><div class="exportRow">'+button('examShare','Поделиться результатом','primary wide')+button('examPng','Скачать PNG','outline')+button('examCopy','Копировать текст','outline')+'</div><div id="shareNote" role="status"></div>'+
 (r.errors?'<details class="examErrors"><summary>Разбор ошибок · '+r.errors+'</summary>'+r.miss.map(({id,variant})=>{let w=word(id);if(!w)return '<div><b>'+(retiredWords[id]||'Карточка')+'</b><p>Слово из прежней версии курса</p></div>';return '<div><b>'+w.display+' — '+w.r+'</b><p>'+example(w,variant)+'</p></div>'}).join('')+'</details>'+(r.miss.some(q=>word(q.id))?button('examReview','Закрепить ошибки','outline wide'):''):'')+
 '<details class="examErrors"><summary>Звания по числу ошибок</summary>'+levelTable()+'</details>'+button('examInfo','Пройти ещё раз','link')+(justFinished?thanksWidget():'')+'</main>';
 window.scrollTo(0,0);
 prepareCard(r).then(file=>{if(scoreView===r)sharedFile=file}).catch(()=>{})
}
function shareText(r){
 return 'Моё звание в «Говорах Вятки» — «'+rankFor(r.errors)+'»! '+examStatus(r)+'. Верных ответов — '+(r.total-r.errors)+' из '+r.total+', '+examWords(r.errors)+'.\n'+new URL('./',location.href).href
}
async function prepareCard(r){
 const canvas=document.createElement('canvas');
 canvas.width=1080;canvas.height=1080;
 const ctx=canvas.getContext('2d'),passed=r.errors<=10,ink='#2d3350',accent=passed?'#ed4941':'#6258bb';
 const drawText=(t,y,sz,c=ink)=>{ctx.fillStyle=c;ctx.font='900 '+sz+'px "Avenir Next",Arial,sans-serif';ctx.textAlign='center';ctx.fillText(t,540,y,960)};
 const circle=(x,y,r,c)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()};
 ctx.fillStyle='#fff';ctx.fillRect(0,0,1080,1080);
 for(const y of [8,1072])for(let x=0;x<=1080;x+=135){
 circle(x,y,56,x%270?'#ffc03a':accent);circle(x,y,38,'#fff');circle(x,y,25,'#25b7ad');circle(x,y,11,'#fff')
 }
 drawText('Г О В О Р Ы   В Я Т К И',151,39,accent);
 const img=new Image();
 const pose=frame(findLook(r.look)||activeLook(),passed?'yes':'no');img.src=pose.src;
 try{
 await img.decode();
 const w=img.naturalWidth/pose.cols,h=img.naturalHeight/pose.rows;
 ctx.drawImage(img,w*pose.col,h*pose.row,w,h,331,188,418,418)
 }catch{circle(540,390,138,'#ffb63c');drawText(String(r.total-r.errors),425,94,'white')}
 drawText(rankFor(r.errors),696,83);
 drawText(examStatus(r),779,51,accent);
 drawText((r.total-r.errors)+' из '+r.total+' верно   ·   '+examWords(r.errors),878,43);
 drawText(new Date(r.at).toLocaleDateString('ru-RU'),953,30,'#68738b');
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
 if(!blob)throw Error('PNG');
 return new File([blob],'Vyatka-result.png',{type:'image/png'})
}
async function exportExam(k){
 const r=scoreView,note=$('#shareNote');
 if(!r||!note)return;
 const text=shareText(r);
 note.textContent='';
 if(k==='examShare'&&typeof navigator.share==='function'){
 try{
 const files=sharedFile?[sharedFile]:[];
 const data=files.length&&navigator.canShare?.({files})?{files,text}:{text};
 await navigator.share(data);return
 }catch(e){if(e.name==='AbortError')return}
 }
 if(k==='examPng'){
 try{
 const file=sharedFile||await prepareCard(r);
 const url=URL.createObjectURL(file),a=document.createElement('a');
 a.href=url;a.download=file.name;document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),20000);return
 }catch{note.textContent='Не удалось создать PNG. Скопируйте результат текстом.';return}
 }
 try{await navigator.clipboard.writeText(text);note.textContent='Текст скопирован. Вставьте его в сообщение.'}
 catch{
 note.innerHTML='<label>Скопируйте результат<textarea readonly>'+esc(text)+'</textarea></label>';
 const area=note.querySelector('textarea');area.focus();area.select()
 }
}

document.addEventListener('click',e=>{let b=e.target.closest('[data-act]');if(b&&!b.disabled)act(b.dataset.act)});
document.addEventListener('input',e=>{
 if(e.target.id==='query')fillDictionary();
 if(e.target.id==='typing'){session.input=e.target.value;$('[data-act=check]').disabled=!session.input.trim()}
});
document.addEventListener('keydown',e=>{
 if(!session||modal.open||e.repeat||session.finished)return;
 if(e.key==='Escape')return act('exit');
 if(session.intro)return;
 if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();act(session.feedback?'next':'check')}
 if(!session.feedback&&e.target.tagName!=='INPUT'&&/^[1-4]$/.test(e.key))document.querySelectorAll('[data-act^="pick:"]')[Number(e.key)-1]?.click()
});
let date=day();setInterval(()=>{let h=state.hearts;regen();if(day()!==date||state.hearts!==h){date=day();if(!session&&page!=='settings'&&page!=='book')render();else if(!session&&$('.counter.heart'))$('.counter.heart').innerHTML=ic('heart')+state.hearts}},15000);
if(location.hash==='#people')page='people';
render();
const practiceLink=/^#tema-([1-9]|[12][0-9]|3[0-2])$/.exec(location.hash||'');
if(practiceLink){
 try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 start(null,'topic',Number(practiceLink[1])-1)
}else showNewsOnEntry();
