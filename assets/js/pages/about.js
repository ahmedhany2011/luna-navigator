/* about — static page; entrance animation only */
(function(){
  document.addEventListener("DOMContentLoaded",function(){
    var bars=document.querySelectorAll(".bar-fill");
    bars.forEach(function(b){var w=b.style.width;b.style.width="0%";requestAnimationFrame(function(){setTimeout(function(){b.style.width=w;},40);});});
  });
})();
