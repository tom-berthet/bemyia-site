(function(){"use strict";function sommaire(s){var L=[].slice.call(s.querySelectorAll('a[href^="#"]')),C=L.map(function(a){return document.getElementById(a.hash.slice(1));}),image=0;function voir(){image=0;var k=0,fin=innerHeight + scrollY >=document.documentElement.scrollHeight - 4;C.forEach(function(c,i){if(c && c.getBoundingClientRect().top < innerHeight * .34)k=i;});if(fin)k=Math.max(k,0);L.forEach(function(a,i){if(i===k)a.setAttribute("aria-current","true");else a.removeAttribute("aria-current");});}
addEventListener("scroll",function(){if(!image)image=requestAnimationFrame(voir);},{passive:true});addEventListener("resize",voir);voir();}
function demande(f){f.hidden=false;f.addEventListener("submit",function(e){e.preventDefault();var c=f.querySelector("input"),q=c.value.trim();if(!q){c.focus();return;}
c.value="";document.dispatchEvent(new CustomEvent("bemyia:chat",{detail:{texte:q,envoyer:true}}));});}
function pret(){document.querySelectorAll("[data-somm]").forEach(sommaire);document.querySelectorAll("[data-qu-demande]").forEach(demande);}
if(document.readyState !=="loading")pret();else document.addEventListener("DOMContentLoaded",pret);})();
