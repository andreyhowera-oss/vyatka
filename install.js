let installation=null,offlineMessage='Загружаем уроки для занятий без интернета…';
const isAndroid=/Android/i.test(navigator.userAgent);
const onPhone=isAndroid||/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const phoneUrl='https://andreyhowera-oss.github.io/vyatka/';
function updateOffline(message){
 offlineMessage=message;
 const status=document.getElementById('offlineStatus');
 if(status)status.textContent=message;
}
function installPanel(){
 return phoneCard('settingsPhone')+'<p id="offlineStatus">'+offlineMessage+'</p>'
}
function androidAction(){
 return isAndroid && installation ? button('androidPrompt','Установить «Вятку»','primary wide') : ''
}
function phoneGuide(os){
 const apple=os==='iphone', name=apple?'iPhone':'Android';
 const share='<svg class="iosShare" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 9H4v13h16V9h-4M12 15V2m-5 5 5-5 5 5"/></svg>';
 const steps=apple?[
  'Откройте «Вятку» в <b>Safari</b> на iPhone.',
  'Нажмите '+share+' <b>«Поделиться»</b>. В некоторых версиях Safari кнопка находится в меню <b>•••</b>.',
  'Прокрутите список и выберите <b>«На экран „Домой“»</b>.',
  'Включите <b>«Открыть как веб-приложение»</b>, если есть такой пункт, и нажмите <b>«Добавить»</b>.'
 ]:[
  'Откройте «Вятку» в <b>Chrome</b> на телефоне.',
  'Нажмите <b class="dotsMenu">⋮</b> рядом с адресной строкой.',
  'Выберите <b>«Установить и создать ярлык»</b> или <b>«Добавить на главный экран»</b>.',
  'Нажмите <b>«Установить»</b> и подтвердите выбор.'
 ];
 const scan=onPhone?'':'<div class="scanPhone"><img width="148" height="148" src="data:image/png;base64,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" alt="QR-код для перехода на сайт «Вятки»"><span>Наведите камеру телефона на QR-код и откройте ссылку.</span></div>';
 popup('<div class="phoneGuide"><h2>'+phoneIcon(os)+'Установка на '+name+'</h2>'+scan+
  (apple?'':'<div id="androidAction">'+androidAction()+'</div>')+
  '<ol>'+steps.map(s=>'<li>'+s+'</li>').join('')+'</ol>'+
  '<div class="phoneTip"><img src="icon-180.png" alt="" width="42" height="42">При первом запуске с иконки дождитесь загрузки уроков. Потом можно учиться без интернета.</div>'+
  '<div class="phoneFooter">'+button('copyPhone','Скопировать ссылку','link')+button('close','Готово','primary')+'</div><div id="copyStatus" role="status"></div></div>')
}
async function copyPhone(){
 const status=document.getElementById('copyStatus');
 try{await navigator.clipboard.writeText(phoneUrl);status.textContent='Ссылка скопирована'}
 catch{status.innerHTML='<input aria-label="Ссылка на приложение" readonly value="'+phoneUrl+'">';status.firstElementChild.select()}
}
window.addEventListener('beforeinstallprompt',event=>{
 if(!isAndroid)return;
 event.preventDefault();installation=event;
 const slot=document.getElementById('androidAction');
 if(slot)slot.innerHTML=androidAction()
});
window.addEventListener('appinstalled',()=>{
 installation=null;
 if(onPhone){
  if(modal.open && document.getElementById('androidAction'))modal.close();
  document.querySelectorAll('.phoneCard').forEach(el=>el.remove());
 }
 toast('Приложение установлено')
});
async function installAndroid(){
 const prompt=installation;
 if(!isAndroid||!prompt)return;
 installation=null;
 const slot=document.getElementById('androidAction');
 if(slot)slot.innerHTML='';
 try{await prompt.prompt()}catch{toast('Установите «Вятку» через меню Chrome')}
}
if('serviceWorker' in navigator&&window.isSecureContext){
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(()=>{
  updateOffline('Все уроки загружены. Можно заниматься без интернета.');
 }).catch(()=>updateOffline('Не удалось сохранить уроки офлайн. Откройте приложение ещё раз при подключении к сети.'));
}else updateOffline('В этом браузере офлайн-режим недоступен.');
