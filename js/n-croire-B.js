(function(){"use strict";function attendre(ms){return new Promise(function(r){setTimeout(r,ms);});}
function monter(C){var B=[].slice.call(C.querySelectorAll(".n-pp-cr-l button")),piste=C.closest(".n-cq-piste"),vue=C.closest(".n-cq-vue"),ici=0,pris=N.calme(),la=false,h=0;function aller(k){if(k===ici)return;ici=k;C.dataset.ici=k;B.forEach(function(b,i){C.classList.toggle("n-pp-croire-" +(i + 1),i===k - 1);b.parentNode.classList.toggle("n-la",i===k - 1);if(i===k - 1)b.setAttribute("aria-current","true");else b.removeAttribute("aria-current");});}
function colle(){return piste.offsetHeight - vue.offsetHeight > 200;}
function suite(){clearTimeout(h);if(pris || !la || colle())return;h=setTimeout(function(){if(!document.hidden)aller(ici % B.length + 1);suite();},6400);}
if(N.tbTenir && !N.calme())C.closest("section").classList.add("n-cq-colle");B.forEach(function(b,i){b.addEventListener("click",function(){pris=true;clearTimeout(h);if(!colle())aller(i + 1);});});if(N.calme()){aller(1);return;}
new IntersectionObserver(function(l){la=l[l.length - 1].isIntersecting;if(la && !ici)aller(1);suite();},{threshold:.3}).observe(C);if(N.tbTenir)N.tbTenir(piste,vue,{points:B,aller:function(k){if(colle())aller(k);},ici:function(){return ici || 1;}});}
function pret(){[].forEach.call(document.querySelectorAll("[data-n-croire]"),function(C){if(!C.nCq){C.nCq=1;monter(C);}});}
if(document.readyState==="complete")pret();else document.addEventListener("DOMContentLoaded",pret);})();
