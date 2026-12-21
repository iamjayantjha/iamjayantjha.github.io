/* Pure validation and response helpers shared by browser scripts and Node tests. */
(function (root) {
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var CLARITY_RE = /^[a-z0-9]{6,20}$/i;

  function str(v) {
    return v == null ? '' : String(v).trim();
  }

  function validate(values) {
    var v = values || {};
    var name = str(v.name);
    var email = str(v.email);
    var message = str(v.message);
    var errors = {};

    if (name.length < 2 || name.length > 80) {
      errors.name = 'Please enter your name.';
    }
    if (!EMAIL_RE.test(email) || email.length > 120) {
      errors.email = 'Please enter a valid email address.';
    }
    if (message.length < 10) {
      errors.message = 'Please write at least 10 characters.';
    } else if (message.length > 2000) {
      errors.message = 'Please keep your message under 2000 characters.';
    }

    return {
      ok: !errors.name && !errors.email && !errors.message,
      errors: errors
    };
  }

  function isClarityId(id) {
    return typeof id === 'string' && CLARITY_RE.test(id);
  }

  function isSuccess(status, body) {
    return (
      typeof status === 'number' &&
      status >= 200 &&
      status < 300 &&
      !!body &&
      (body.success === true || body.success === 'true')
    );
  }

  function classifyLink(link) {
    var info = link || {};
    if (info.inPanel && info.targetBlank) return 'click_case_link';
    var proto = typeof info.protocol === 'string' ? info.protocol.toLowerCase() : '';
    var href = typeof info.href === 'string' ? info.href : '';
    if (proto === 'mailto:' || /^mailto:/i.test(href)) return 'click_email';
    var path = typeof info.pathname === 'string' && info.pathname
      ? info.pathname
      : href.split(/[?#]/)[0];
    if (/\.pdf$/i.test(path)) return 'click_resume';
    var host = typeof info.hostname === 'string' ? info.hostname.toLowerCase() : '';
    if (host.charAt(host.length - 1) === '.') host = host.slice(0, -1);
    if (host.slice(0, 4) === 'www.') host = host.slice(4);
    if (host === 'linkedin.com' || (host.length > 13 && host.slice(-13) === '.linkedin.com')) {
      return 'click_linkedin';
    }
    if (host === 'github.com') return 'click_github';
    return '';
  }

  var api = {
    validate: validate,
    isClarityId: isClarityId,
    isSuccess: isSuccess,
    classifyLink: classifyLink
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.PortfolioLogic = api;
  }
})(typeof window !== 'undefined' ? window : this);
