(function(){"use strict";function pret(){[].forEach.call(document.querySelectorAll("[data-n-suit]"),function(v){if(v.nSuit)return;v.nSuit=1;var L=[].slice.call(v.querySelectorAll("[data-ia]"));function suivre(){var b=v.querySelector('[role="tab"][aria-selected="true"]');L.forEach(function(e){e.classList.toggle("n-la",!!b && e.dataset.ia===b.dataset.va);});}
suivre();new MutationObserver(suivre).observe(v,{subtree:true,attributes:true,attributeFilter:["aria-selected"]});});}
if(document.readyState !=="loading")pret();else document.addEventListener("DOMContentLoaded",pret);})();
