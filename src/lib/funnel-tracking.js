(function () {
  if (window.__funnelTracking) return;
  window.__funnelTracking = true;
  var keys = ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','utm_id','fbclid','gclid','ttclid','xcod','sck','src'];
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem('pf_tracking') || '{}') || {}; } catch (e) {}
  var incoming = new URLSearchParams(location.search);
  // A new ad click must not inherit missing attribution fields from a previous campaign.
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
  // Restore before third-party trackers initialise, including returns from payment.
  try { history.replaceState(history.state, '', tracked(location.href).toString()); } catch (e) {}
  function decorate(link) {
    var href = link.getAttribute('href');
    if (!href || href.charAt(0) === '#') return;
    try {
      var target = new URL(href, location.href);
      if (target.origin !== location.origin || !/^\/(?:$|quiz\/?$|quiz-4\/?$|start\/?$|offer\/?$|offer-4(?:\/(?:upsell(?:-[23])?|vip-blessing|members))?\/?$|prosperer(?:\/(?:upsell(?:-[23])?|vip-blessing|members|checkout(?:\/[^/]+)?))?\/?$|prosper-en(?:\/(?:upsell(?:-[23])?|bundle|members|checkout(?:\/[^/]+)?))?\/?$|upsell(?:-[23])?\/?$|privacy\/?$|terms\/?$|refund\/?$|support\/?$|members\/?$|checkout(?:\/|$)|checkout-4(?:\/|$))/.test(target.pathname)) return;
      link.href = tracked(target.toString()).toString();
    } catch (e) {}
  }
  function decorateAll() { document.querySelectorAll('a[href]').forEach(decorate); }
  document.addEventListener('DOMContentLoaded', decorateAll);
  // Reapply at interaction time for dynamically inserted links and third-party rewrites.
  ['click', 'auxclick', 'contextmenu'].forEach(function (event) {
    document.addEventListener(event, function (e) {
      if (e.target instanceof Element) {
        var link = e.target.closest('a[href]');
        if (link) decorate(link);
      }
    }, true);
  });
})();