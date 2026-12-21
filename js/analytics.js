/* Microsoft Clarity loader and lightweight event tracking. No cookies or storage of its own. */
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
    window.track = noop;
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

  window.track = function (name) {
    try {
      window.clarity('event', name);
    } catch (e) {}
  };

  function init() {
    if (typeof IntersectionObserver !== 'undefined') {
      var seenSections = {};
      var secObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var id = entry.target.id;
          if (!id || seenSections[id]) return;
          seenSections[id] = true;
          window.track('view_' + id);
          secObs.unobserve(entry.target);
        });
      }, { threshold: 0.35 });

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
          window.track('case_' + key);
          panelObs.unobserve(el);
        });
      }, { threshold: 0.5 });

      var panels = document.querySelectorAll('.panel');
      Array.prototype.forEach.call(panels, function (p) {
        panelObs.observe(p);
      });
    }

    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (/\.pdf($|[?#])/i.test(href)) {
        window.track('click_resume');
      } else if (/linkedin\.com/i.test(href)) {
        window.track('click_linkedin');
      } else if (/github\.com/i.test(href)) {
        window.track('click_github');
      } else if (href.indexOf('mailto:') === 0) {
        window.track('click_email');
      } else if (a.getAttribute('target') === '_blank' && a.closest('.panel')) {
        window.track('click_case_link');
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
