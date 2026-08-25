(function () {
  function boot() {
    var origin = (document.currentScript && document.currentScript.src)
      ? new URL(document.currentScript.src).origin
      : window.location.origin;
    document.querySelectorAll("[data-eai-form]").forEach(function (el) {
      if (el.getAttribute("data-eai-booted")) return;
      el.setAttribute("data-eai-booted", "1");
      var id = el.getAttribute("data-eai-form");
      var iframe = document.createElement("iframe");
      iframe.src = origin + "/embed/form/" + encodeURIComponent(id);
      iframe.style.width = "100%";
      iframe.style.border = "0";
      iframe.style.minHeight = "640px";
      iframe.title = "Event form";
      el.appendChild(iframe);
    });
    document.querySelectorAll("[data-eai-page]").forEach(function (el) {
      if (el.getAttribute("data-eai-booted")) return;
      el.setAttribute("data-eai-booted", "1");
      var id = el.getAttribute("data-eai-page");
      var iframe = document.createElement("iframe");
      iframe.src = origin + "/embed/page/" + encodeURIComponent(id);
      iframe.style.width = "100%";
      iframe.style.border = "0";
      iframe.style.minHeight = "900px";
      iframe.title = "Event page";
      el.appendChild(iframe);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
