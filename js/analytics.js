/* Microsoft Clarity loader and lightweight event tracking. This file stores nothing itself, but Microsoft Clarity, once an ID is set, sets its own cookies and records sessions. */
(function () {
  var noop = function () {};
  var dnt =
    (typeof navigator !== 'undefined' &&
      (navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true));

  var meta = document.querySelector('meta[name="clarity-project"]');
  var rawId = meta ? (meta.getAttribute('content') || '').trim() : '';
  var logic = window.PortfolioLogic;
  var validId = logic
    ? logic.isClarityId(rawId)
    : /^[a-z0-9]{6,20}$/i.test(rawId);

  if (dnt || !validId) {
    window.portfolioTrack = noop;
    return;
  }

  window.clarity = window.clarity || function () {
    (window.clarity.q = window.clarity.q || []).push(arguments);
  };
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.clarity.ms/tag/' + rawId;
  var first = document.getElementsByTagName('script')[0];
  if (first && first.parentNode) first.parentNode.insertBefore(s, first);
  else if (document.head) document.head.appendChild(s);

  var trackEvent = function (name) {
    try {
      window.clarity('event', name);
    } catch (e) {}
  };
  window.portfolioTrack = trackEvent;

  function init() {
    if (typeof IntersectionObserver !== 'undefined') {
      var seenSections = {};
      var secObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var id = entry.target.id;
          if (!id || seenSections[id]) return;
          seenSections[id] = true;
          trackEvent('view_' + id);
          secObs.unobserve(entry.target);
        });
      }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });

      ['work', 'method', 'journey', 'contact'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) secObs.observe(el);
      });

      var seenCases = {};
      var panelObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          var key = el.id;
          if (!key) {
            var no = el.querySelector('.p-no');
            key = no ? no.textContent.trim() : '';
          }
          if (!key || seenCases[key]) return;
          seenCases[key] = true;
          trackEvent('case_' + key);
          panelObs.unobserve(el);
        });
      }, { threshold: 0.5 });

      var panels = document.querySelectorAll('.panel');
      Array.prototype.forEach.call(panels, function (p) {
        panelObs.observe(p);
      });
    }

    if (logic && typeof logic.classifyLink === 'function') {
      document.addEventListener('click', function (e) {
        var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        if (!a) return;
        var evt = logic.classifyLink({
          href: a.getAttribute('href') || '',
          hostname: a.hostname || '',
          pathname: a.pathname || '',
          protocol: a.protocol || '',
          inPanel: !!(a.closest && a.closest('.panel')),
          targetBlank: a.getAttribute('target') === '_blank'
        });
        if (evt) trackEvent(evt);
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
