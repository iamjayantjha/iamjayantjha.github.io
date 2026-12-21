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

  var api = {
    validate: validate,
    isClarityId: isClarityId,
    isSuccess: isSuccess
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.PortfolioLogic = api;
  }
})(typeof window !== 'undefined' ? window : this);
