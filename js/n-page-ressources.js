(function(){"use strict";function pret(){document.querySelectorAll("[data-copie]").forEach(function(b){if(!navigator.clipboard){b.hidden=true;return;}
var m=b.querySelector("span");b.addEventListener("click",function(){navigator.clipboard.writeText(document.getElementById(b.dataset.copie).textContent).then(function(){m.textContent="Copié";setTimeout(function(){m.textContent="Copier";},1800);});});});}
if(document.readyState !=="loading")pret();else document.addEventListener("DOMContentLoaded",pret);})();
