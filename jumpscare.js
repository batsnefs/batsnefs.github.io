/* Jumpscare slot. Loaded after overlay.js.
   Replace the function below with the real jumpscare. The debug menu's FIRE JUMPSCARE button calls it,
   and so can anything else:  window.CATSO.jumpscare();

   Example (put a picture called jumpscare.jpg and a sound called jumpscare.mp3 next to index.html):

   window.CATSO.jumpscare = function () {
     var img = document.createElement("img");
     img.src = "/jumpscare.jpg";
     img.style.cssText = "position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:2147483500";
     document.body.appendChild(img);
     new Audio("/jumpscare.mp3").play().catch(function () {});
     setTimeout(function () { img.remove(); }, 1200);
   };
*/
