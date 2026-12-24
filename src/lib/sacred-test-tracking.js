(function () {
  if (window.__sacredFunnelTracking) return;
  window.__sacredFunnelTracking = true;
  var keys = ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','utm_id','fbclid','gclid','ttclid','xcod','sck','src'];
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem('pf_tracking') || '{}') || {}; } catch (e) {}
  var incoming = new URLSearchParams(location.search);
  if (incoming.get('utm_source') || incoming.get('utm_campaign')) saved = {};
  keys.forEach(function (key) {
    var value = incoming.get(key);
    if (value && value.length <= 2048) saved[key] = value;
  });
  try { localStorage.setItem('pf_tracking', JSON.stringify(saved)); } catch (e) {}
  function tracked(url) {
    var target = new URL(url, location.href);
    keys.forEach(function (key) {
      if (saved[key] && !target.searchParams.get(key)) target.searchParams.set(key, saved[key]);
    });
    return target;
  }
  window.__sacredTrackedUrl = function (url) { return tracked(url).toString(); };
  try { history.replaceState(history.state, '', tracked(location.href).toString()); } catch (e) {}
  function isSacredOrWhop(target) {
    if (target.origin === location.origin) {
      return /^\/sacred-test(?:\/(?:seed|members|privacy|terms|upsell(?:-2|-3)?|vip-blessing|checkout\/(?:27|47|77|97|100|147|sanctuary|seals|vip-147|vip-197|vip-297)))?\/?$/.test(target.pathname);
    }
    return target.hostname === 'whop.com' && /^\/checkout\//.test(target.pathname);
  }
  function decorate(link) {
    var href = link.getAttribute('href');
    if (!href || href.charAt(0) === '#') return;
    try {
      var target = new URL(href, location.href);
      if (!isSacredOrWhop(target)) return;
      link.href = tracked(target.toString()).toString();
    } catch (e) {}
  }
  function decorateAll() { document.querySelectorAll('a[href]').forEach(decorate); }
  document.addEventListener('DOMContentLoaded', decorateAll);
  ['click', 'auxclick', 'contextmenu'].forEach(function (event) {
    document.addEventListener(event, function (e) {
      if (e.target instanceof Element) {
        var link = e.target.closest('a[href]');
        if (link) decorate(link);
      }
    }, true);
  });
})();
