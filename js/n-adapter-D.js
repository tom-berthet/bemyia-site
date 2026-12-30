(function(){"use strict";function monter(v){if(N.calme()|| !window.IntersectionObserver){v.classList.add("n-en-vue");return;}
var t=0;new IntersectionObserver(function(l){clearTimeout(t);if(l[l.length - 1].isIntersecting)t=setTimeout(function(){v.classList.add("n-en-vue");},250);},{rootMargin:"0px 0px -52% 0px"}).observe(v);new IntersectionObserver(function(l){if(!l[l.length - 1].isIntersecting){clearTimeout(t);v.classList.remove("n-en-vue");}},{rootMargin:"40px 0px 40px 0px"}).observe(v);}
function pret(){[].forEach.call(document.querySelectorAll("[data-n-reglages]"),function(v){if(!v.nAd){v.nAd=1;monter(v);}});}
if(document.readyState !=="loading")pret();else document.addEventListener("DOMContentLoaded",pret);})();
