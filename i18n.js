'use strict';
// Display-only translations. Racer IDs, seeds, saved rewards and race simulation
// remain independent of the chosen language.
(function(root){
 const ja={
  'racer.0':'こむぎ','racer.1':'もも','racer.2':'まめ','racer.3':'そら','racer.4':'すみれ','racer.5':'はちみつ',
  'course.0':'クローバー草原','course.1':'こもれび峠','course.2':'夕焼けの岩場',
  scene:'マーモットのレースを観戦する3D画面',audio:'音の設定',bgm:'BGM',se:'効果音',
  bgmFirst:'最初の操作でBGMが鳴ります',bgmUnavailable:'このブラウザはBGMに対応していません',
  bgmToggle:'BGMを切り替え',seToggle:'効果音を切り替え',
  raceStatus:'レースの状況',trackPosition:'コース上の位置',commentary:'レース実況',
  enter:'タップして遊ぶ',picker:'マーモット選択',favoriteToday:'今日の推し',outfits:'衣装',outfitMode:'衣装の設定方式',outfitModeAll:'全員おそろい',outfitModeIndividual:'個別設定',outfitTarget:'衣装を設定する子',outfitRemove:'外す','outfit.none':'なし',outfitForRacer:name=>name+'の衣装',outfitToggleIndividual:(r,name)=>r+'の'+name+'を切り替え',
  outfitAll:'全員の衣装','outfit.glasses':'メガネ','outfit.mustache':'ヒゲメガネ','outfit.hat':'黒ハット',
  'outfit.straw':'麦わら帽子','outfit.scarf':'スカーフ','outfit.crown':'王冠','outfit.shades':'サングラス','outfit.grass':'腰蓑',
  wardrobeToggle:'特別な衣装',wardrobeClose:'衣装選択へ戻る',wardrobeCopy:'5種類すべて無料。1位の着用者だけ特別なゴール演出。勝敗は変わりません。',
  wardrobeShowcase:(r,n)=>r+'：'+n+'の優勝演出',
  correctHits:n=>'1位的中 '+n+'回',outfitUnlock:n=>n+'戦目から',outfitToggle:name=>'全員の'+name+'を切り替え',
  outfitLocked:(name,n)=>name+'は'+n+'戦目から選べます',
  result:'レース結果',scold:'コラッ！',remaining:n=>'残り'+n+'回',camera:'カメラ',packCamera:'全体カメラ',
  favoriteCamera:'推しカメラ',autoCamera:'自動カメラ',leaderCamera:'先頭追従',
  start:'レース開始',watching:'観戦中',next:'次のレース',ready:'レース前',
  rankFinish:n=>n+'位でゴール',rankRace:(n,total)=>n+' / '+total+' 位',picked:name=>'推し：'+name,
  gainedOutfit:name=>'次のレースから'+name+'を選べます',hit:n=>'1位的中！ 通算 '+n+'回',
  resultHead:(name,n)=>name+'、'+n+'位！',resultLine:(name,seconds)=>name+' '+seconds+'秒',
  leaderCaption:name=>'先頭カメラ：'+name,leaderWaiting:'先頭カメラ：待機中',
  'caption.shock':'びっくりした','caption.meal':'食事中','caption.fight':'喧嘩だ！','caption.trick':'寿司で妨害',
  'event.trick':(name,n)=>name+'、お皿で'+n+'匹を足止め！','event.beetleOther':name=>name+'、カブトムシにびっくり！',
  'event.spar':(a,b)=>a+'と'+b+'、相撲中！','event.sushi':name=>name+'、恵方巻きを発見！',
  'event.sushiMeal':name=>name+'、恵方巻きをもぐもぐ…','event.scold':name=>'コラッ！ '+name+'がビクッ！',
  'event.nap':name=>name+'、ふて寝…','event.rush':name=>name+'、二足ダッシュ！',
  'event.beetle':name=>name+'「キャッ！」','event.eat':name=>name+'、草をもぐもぐ…',
  'event.alert':name=>name+'、立ち止まった！','event.other':(...names)=>names.join('と')+'が取っ組み合い！',
  'event.resume':'走り出した！',languageButton:'EN',languageLabel:'英語に切り替える',languageTitle:'Switch to English',
 };
 const ordinal=n=>n%100>=11&&n%100<=13?n+'th':n+({1:'st',2:'nd',3:'rd'}[n%10]||'th');
 const en={
  'racer.0':'Komugi','racer.1':'Momo','racer.2':'Mame','racer.3':'Sora','racer.4':'Sumire','racer.5':'Hachimitsu',
  'course.0':'Clover Meadow','course.1':'Sunlit Pass','course.2':'Sunset Rocks',
  scene:'3D marmot race viewing area',audio:'Sound settings',bgm:'Background music',se:'Sound effects',
  bgmFirst:'The music starts with your first tap',bgmUnavailable:'This browser does not support background music',
  bgmToggle:'Toggle background music',seToggle:'Toggle sound effects',
  raceStatus:'Race status',trackPosition:'Positions on the course',commentary:'Race commentary',
  enter:'Tap to play',picker:'Choose a marmot',favoriteToday:'Pick your favorite',outfits:'Outfits',outfitMode:'Outfit mode',outfitModeAll:'Matching',outfitModeIndividual:'Individual',outfitTarget:'Choose a racer to dress',outfitRemove:'Remove','outfit.none':'None',outfitForRacer:name=>name+'’s outfit',outfitToggleIndividual:(r,name)=>'Toggle '+name.toLowerCase()+' for '+r,
  outfitAll:'Outfits for everyone','outfit.glasses':'Glasses','outfit.mustache':'Mustache glasses','outfit.hat':'Black hat',
  'outfit.straw':'Straw hat','outfit.scarf':'Scarf','outfit.crown':'Crown','outfit.shades':'Sunglasses','outfit.grass':'Grass skirt',
  wardrobeToggle:'Special outfits',wardrobeClose:'Back to outfits',wardrobeCopy:'All five are free. Winner-only finish shows. No effect on results.',
  wardrobeShowcase:(r,n)=>r+' · '+n+' victory show',
  correctHits:n=>'Correct picks: '+n,outfitUnlock:n=>'Race '+n+' onward',outfitToggle:name=>'Toggle '+name.toLowerCase()+' for everyone',
  outfitLocked:(name,n)=>name+' — available from race '+n,
  result:'Race results',scold:'Hey!',remaining:n=>n+' left',camera:'Camera',packCamera:'Pack cam',
  favoriteCamera:'My marmot',autoCamera:'Auto cam',leaderCamera:'Follow leader',
  start:'Start race',watching:'Racing',next:'Next race',ready:'Ready to race',
  rankFinish:n=>'Finished '+ordinal(n),rankRace:(n,total)=>n+' / '+total,picked:name=>'Pick: '+name,
  gainedOutfit:name=>name+' unlocked for the next race!',hit:n=>'Winner picked! Total: '+n,
  resultHead:(name,n)=>name+' — '+ordinal(n)+'!',resultLine:(name,seconds)=>name+' '+seconds+'s',
  leaderCaption:name=>'Leader: '+name,leaderWaiting:'Leader: waiting',
  'caption.shock':'STARTLED!','caption.meal':'SNACK TIME','caption.fight':'SUMO!','caption.trick':'SUSHI TRAP',
  'event.trick':(name,n)=>name+' blocked '+n+(n===1?' racer':' racers')+' with a plate!',
  'event.beetleOther':name=>name+' got a fright from a beetle!',
  'event.spar':(a,b)=>a+' and '+b+' are wrestling!',
  'event.sushi':name=>name+' found a sushi roll!','event.sushiMeal':name=>name+' is munching a sushi roll…',
  'event.scold':name=>'Hey! '+name+' jumped!','event.nap':name=>name+' is taking a sulky nap…',
  'event.rush':name=>name+' is sprinting on two legs!','event.beetle':name=>name+' squeaked!',
  'event.eat':name=>name+' is munching grass…','event.alert':name=>name+' stopped!',
  'event.other':(...names)=>names.join(' and ')+' are tussling!',
  'event.resume':'Back to the race!',languageButton:'日本語',languageLabel:'Switch to Japanese',languageTitle:'日本語に切り替える',
 };
 const tables={ja,en};
 function translate(lang,key,...args){
  const value=tables[lang]?.[key]??tables.ja[key];
  if(value===undefined)throw new Error('Missing localized string: '+key);
  return typeof value==='function'?value(...args):value;
 }
 if(typeof module!=='undefined')module.exports={tables,translate,ordinal};
 if(typeof document==='undefined')return;
 const storageKey='go-marmot-language-v1';
 const params=new URLSearchParams(location.search);
 const valid=lang=>lang==='ja'||lang==='en';
 let saved=null;try{saved=localStorage.getItem(storageKey)}catch{}
 const explicit=params.get('lang');
 let language=valid(explicit)?explicit:valid(saved)?saved:(navigator.language||'ja').toLowerCase().startsWith('ja')?'ja':'en';
 const t=(key,...args)=>translate(language,key,...args);
 function apply(){
  document.documentElement.lang=language;
  for(const el of document.querySelectorAll('[data-i18n]'))el.textContent=t(el.dataset.i18n);
  for(const el of document.querySelectorAll('[data-i18n-aria]'))el.setAttribute('aria-label',t(el.dataset.i18nAria));
  for(const el of document.querySelectorAll('[data-i18n-title]'))el.title=t(el.dataset.i18nTitle);
 }
 function set(lang){
  if(!valid(lang))return false;
  language=lang;try{localStorage.setItem(storageKey,lang)}catch{}
  // Explicit URL selection should not undo a later user choice on reload.
  try{const u=new URL(location.href);if(u.searchParams.has('lang')){u.searchParams.set('lang',lang);history.replaceState(null,'',u)}}catch{}
  apply();return true;
 }
 root.MarmotLocale={t,apply,set,get language(){return language},toggle(){return set(language==='ja'?'en':'ja')}};
})(typeof window==='undefined'?globalThis:window);
