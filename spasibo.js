'use strict';
const byId=id=>document.getElementById(id);
const wordCards=[
 ['Знаешь, что на Вятке называют гомонком?',1010,'gomonok-koshelek.jpg'],
 ['Как думаешь, из чего на Вятке варят губницу?',1004,'gubnitsa-gribnoy-sup.jpg'],
 ['А у вас дома говорят «обутки»? Угадай, что это за вятское слово.',1020,'obutki-sapogi.jpg']
];
const statusLine=byId('status'),manual=byId('manual');
let selected=0;
const cardData=()=>({title:'Вятка • Слово за словом',text:wordCards[selected][0],url:'https://andreyhowera-oss.github.io/vyatka/veshchi-i-eda.html#slovo-'+wordCards[selected][1]});
const choices=document.querySelectorAll('[data-word]');
choices.forEach(btn=>btn.addEventListener('click',()=>{
 selected=Number(btn.dataset.word);
 choices.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
 byId('wordPic').src=wordCards[selected][2];
 byId('preview').textContent=wordCards[selected][0];
 statusLine.textContent='';manual.hidden=true;
}));
async function copyCard(){
 const {text,url}=cardData(),content=text+'\n'+url;
 try{await navigator.clipboard.writeText(content);statusLine.textContent='Текст и ссылка скопированы';manual.hidden=true}
 catch{manual.hidden=false;manual.value=content;manual.focus();manual.select();statusLine.textContent='Скопируйте текст из поля ниже.'}
}
byId('copy').addEventListener('click',copyCard);
if(typeof navigator.share==='function'){
 byId('send').hidden=false;
 byId('send').addEventListener('click',async()=>{
  try{await navigator.share(cardData())}
  catch(e){if(e.name!=='AbortError')statusLine.textContent='Воспользуйтесь кнопкой копирования ссылки.'}
 })
}
// Only accept published checkout pages. Never take a payee from a URL parameter or browser storage.
const providers=new Map([['tribute.tg','Tribute'],['tribute.top','Tribute'],['web.tribute.tg','Tribute'],['web.tribute.top','Tribute'],['t.me','Tribute'],['boosty.to','Boosty'],['pay.cloudtips.ru','CloudTips'],['yoomoney.ru','ЮMoney'],['www.paypal.com','PayPal'],['paypal.me','PayPal'],['www.paypal.me','PayPal'],['ko-fi.com','Ko-fi'],['www.buymeacoffee.com','Buy Me a Coffee'],['buymeacoffee.com','Buy Me a Coffee'],['revolut.me','Revolut'],['donatty.com','Donatty'],['www.donationalerts.com','DonationAlerts']]);
function checkout(raw){
 if(typeof raw!=='string'||!raw.startsWith('https://'))return null;
 try{
  const url=new URL(raw),name=providers.get(url.hostname);
  if(!name||url.username||url.password||url.port||url.pathname==='/'||url.hash)return null;
  if(url.hostname==='t.me'&&(!/^\/tribute(?:\/app)?\/?$/i.test(url.pathname)||!/^d[\w-]+$/i.test(url.searchParams.get('startapp')||'')))return null;
  return {url:url.href,name};
 }catch{return null}
}
function route(item,title,mark){
 const a=document.createElement('a');
 a.className='pay';a.href=item.url;a.target='_blank';a.rel='noopener noreferrer nofollow';
 const badge=document.createElement('span'),label=document.createElement('span'),source=document.createElement('small');
 badge.setAttribute('aria-hidden','true');badge.className='mark';badge.textContent=mark;
 label.textContent=title;source.textContent=item.name+' · '+new URL(item.url).hostname;
 label.append(source);a.append(badge,label);return a;
}
const slot=byId('payments');
function paymentNote(text,muted=true){
 const p=document.createElement('p');p.textContent=text;if(muted)p.className='wait';return p
}
async function loadDonations(){
 if(navigator.onLine===false){slot.replaceChildren(paymentNote('Для проверки способов поддержки подключитесь к интернету.'));return}
 slot.replaceChildren(paymentNote('Проверяем доступные способы поддержки…'));
 try{
  const response=await fetch('./donations.json',{cache:'no-store',credentials:'omit',redirect:'error'});
  if(!response.ok)throw Error('config unavailable');
  const config=await response.json(),ru=checkout(config.ru),world=checkout(config.world);
  if(!ru&&!world){slot.replaceChildren(paymentNote('Приём донатов пока не подключён. Поддержать «Вятку» можно, поделившись словом с друзьями.'));return}
  const group=document.createElement('div');group.className='routes';
  if(ru&&world&&ru.url===world.url)group.append(route(ru,'Из России и других стран','♥'));
  else{
   if(ru)group.append(route(ru,'Из России','₽'));
   if(world)group.append(route(world,'Из-за рубежа','◎'));
  }
  slot.replaceChildren(group,paymentNote('Сумму выберите на странице сервиса. Перед оплатой проверьте получателя, валюту и периодичность платежа.',false));
 }catch{slot.replaceChildren(paymentNote('Не удалось загрузить способы поддержки. Проверьте подключение и обновите страницу.'))}
}
window.addEventListener('online',loadDonations);
window.addEventListener('offline',loadDonations);
window.addEventListener('pageshow',e=>{if(e.persisted)loadDonations()});
loadDonations();
