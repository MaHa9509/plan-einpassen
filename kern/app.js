"use strict";
/* UBÜ Maps als App: Service Worker (sw.js) für den Start ohne Netz, „Als App installieren“ im Menü ⋯,
   Hinweis auf eine neue Version, wenn die Seite lange offen war. Manifest: manifest.webmanifest, Symbole: icons/ */
if("serviceWorker" in navigator&&isSecureContext)
  navigator.serviceWorker.register("sw.js").catch(e=>console.warn("Offline-Start nicht verfügbar",e));

/* Installieren: Chrome, Edge und Android bieten einen eigenen Dialog an, iPhone und iPad nur „Zum Home-Bildschirm“ im Teilen-Menü */
let appInstallieren=null;
const alsApp=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
addEventListener("beforeinstallprompt",e=>{ e.preventDefault(); appInstallieren=e; });
menuePunkt({text:"Als App installieren",sichtbar:()=>!alsApp(),klick:async()=>{
  if(appInstallieren){ appInstallieren.prompt(); await appInstallieren.userChoice; appInstallieren=null; return; }
  status(/iPhone|iPad|Macintosh/.test(navigator.userAgent)&&TOUCH
    ?"In Safari „Teilen“ und dann „Zum Home-Bildschirm“ wählen. Als App bleiben Projekte auch nach 7 Tagen ohne Nutzung erhalten."
    :"Im Menü des Browsers „App installieren“ bzw. „Zum Startbildschirm hinzufügen“ wählen.","info",12000);
}});

/* Neue Version: beim Zurückkehren zur Seite (höchstens alle 30 Minuten) die Versionsangabe auf dem Server vergleichen */
let versionGeprueft=Date.now();
async function versionPruefen(){
  if(document.visibilityState!=="visible"||Date.now()-versionGeprueft<30*60000) return;
  versionGeprueft=Date.now();
  try{ const t=await (await fetch("index.html",{cache:"no-store"})).text(), v=(t.match(/\?v=([\w-]+)"/)||[])[1];
    if(v&&VERSION&&v!==VERSION){
      status("Neue Version von UBÜ Maps verfügbar. ","info");
      const a=document.createElement("a"); a.href="#"; a.textContent="Jetzt neu laden"; a.onclick=e=>{ e.preventDefault(); location.reload(); };
      $("status").appendChild(a);
    } }
  catch(e){ /* ohne Netz: beim nächsten Mal */ }
}
document.addEventListener("visibilitychange",versionPruefen);
