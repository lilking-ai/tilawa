/* Tilawa - Verse of the day. One ayah per calendar day, saved on the device so it still shows offline. */
(function(){
"use strict";
var KEY="tilawa.dv";
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function dayKey(){var d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()}
function ayahFor(key){var p=key.split("-").map(Number);var day=Math.floor(Date.UTC(p[0],p[1]-1,p[2])/864e5);return ((day*7919)%6236)+1}
function load(){try{return JSON.parse(localStorage.getItem(KEY)||"null")}catch(e){return null}}
function save(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch(e){}}
function render(v){
  var el=document.getElementById("dailyVerse");
  if(!el||!v)return;
  el.innerHTML='<div class="dv-k">Verse of the day \u00b7 \u0622\u064a\u0629 \u0627\u0644\u064a\u0648\u0645</div>'+
    '<p class="dv-ar">'+esc(v.ar)+'</p><p class="dv-en">'+esc(v.en)+'</p><div class="dv-ref">'+esc(v.ref)+'</div>';
}
function init(){
  var key=dayKey(), cached=load();
  if(cached&&cached.day===key){render(cached);return}
  if(cached)render(cached);
  fetch("https://api.alquran.cloud/v1/ayah/"+ayahFor(key)+"/editions/quran-uthmani,en.sahih")
    .then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.json()})
    .then(function(j){
      var a=j.data[0], e=j.data[1];
      var v={day:key,ar:a.text,en:e.text,ref:a.surah.englishName+" "+a.surah.number+":"+a.numberInSurah};
      save(v);render(v);
    })
    .catch(function(){});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
