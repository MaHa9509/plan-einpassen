"use strict";
/* Symbole der Oberfläche (docs/entscheidungen/design.md): einfarbige Linien-Symbole aus vendor/lucide-1.89.0/symbole.js,
   sie nehmen die Textfarbe an. In JS sym("search"), im festen HTML <i data-sym="search"></i>. */
document.body.insertAdjacentHTML("afterbegin",'<svg aria-hidden="true" style="position:absolute;width:0;height:0">'+
  Object.entries(LUCIDE).map(([n,i])=>`<symbol id="s-${n}" viewBox="0 0 24 24">${i}</symbol>`).join("")+"</svg>");
const sym=n=>`<svg class="sym" aria-hidden="true"><use href="#s-${n}"/></svg>`;
document.querySelectorAll("[data-sym]").forEach(e=>{ e.outerHTML=sym(e.dataset.sym); });
