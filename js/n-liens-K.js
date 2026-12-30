(function(){"use strict";function monter(v){if(N.calme()|| !window.IntersectionObserver){v.classList.add("n-part");return;}var la=false,t=0;function jouer(){clearTimeout(t);if(!la)return;v.classList.add("n-part");t=setTimeout(function(){v.classList.remove("n-part");t=setTimeout(jouer,1300);},7600);}
new IntersectionObserver(function(l){var x=l[l.length - 1],oui=x.isIntersecting;if(oui===la)return;la=oui;clearTimeout(t);if(la)t=setTimeout(jouer,600);else v.classList.remove("n-part");},{threshold:.5}).observe(v);}
function pret(){[].forEach.call(document.querySelectorAll("[data-n-liens]"),function(v){if(!v.nLi){v.nLi=1;monter(v);}});}
if(document.readyState !=="loading")pret();else document.addEventListener("DOMContentLoaded",pret);})();
