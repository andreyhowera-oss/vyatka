let installation=null,offlineMessage='Загружаем уроки для занятий без интернета…';
function updateOffline(message){
 offlineMessage=message;
 const status=document.getElementById('offlineStatus');
 if(status)status.textContent=message;
}
function installPanel(){
 const installed=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone;
 return '<section class="panel"><h2>Вятка на телефоне</h2><p id="offlineStatus">'+offlineMessage+'</p>'+(installed?'':button('installApp','Как установить','outline wide'))+'</section>'
}
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installation=event});
window.addEventListener('appinstalled',()=>{installation=null;toast('Приложение установлено')});
document.addEventListener('click',async e=>{
 if(!e.target.closest('[data-act="installApp"]'))return;
 if(installation){
  const prompt=installation;installation=null;
  try{await prompt.prompt();return}catch{}
 }
 popup('<h2>Как установить «Вятку»</h2><h3>iPhone</h3><p>Откройте ссылку в Safari. В меню «Поделиться» выберите «На экран Домой», включите «Открыть как веб-приложение» и нажмите «Добавить».</p><h3>Android</h3><p>В Chrome нажмите ⋮, затем «Установить и создать ярлык» и «Установить».</p><p>При первом запуске с иконки дождитесь загрузки всех уроков. Прогресс хранится на этом устройстве.</p>'+button('close','Понятно','primary wide'))
});
if('serviceWorker' in navigator&&window.isSecureContext){
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(()=>{
  updateOffline('Все уроки загружены. Можно заниматься без интернета.');
 }).catch(()=>updateOffline('Не удалось сохранить уроки офлайн. Откройте приложение ещё раз при подключении к сети.'));
}else updateOffline('В этом браузере офлайн-режим недоступен.');
