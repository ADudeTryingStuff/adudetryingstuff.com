(function () {
  var script = document.currentScript;
  var copyLabel = (script && script.dataset.copyLabel) || 'Copy';
  var copiedLabel = (script && script.dataset.copiedLabel) || 'Copied';
  var copyFailedLabel = (script && script.dataset.copyFailedLabel) || 'Failed';
  var copySuccessMessage = (script && script.dataset.copySuccessMessage) || 'Code copied to clipboard.';
  var copyErrorMessage = (script && script.dataset.copyErrorMessage) || 'Unable to copy code.';

  function extractLanguage(value, allowRaw) {
    if (!value) return '';

    var source = String(value).trim();
    var match = source.match(/language-([A-Za-z0-9_+-]+)/);

    if (match) return match[1].toLowerCase();

    return allowRaw ? source.toLowerCase() : '';
  }

  function getCodeLanguage(pre, code) {
    var dataLanguage = extractLanguage(pre.getAttribute('data-lang') || code.getAttribute('data-lang'), true);

    if (dataLanguage) return dataLanguage;

    var classLanguage = extractLanguage(code.className || pre.className, false);

    if (classLanguage) return classLanguage;

    return 'text';
  }

  document.querySelectorAll('.content pre').forEach(function (pre) {
    if (pre.parentNode && pre.parentNode.classList && pre.parentNode.classList.contains('code-block')) return;

    var code = pre.querySelector('code');
    if (!code) return;

    var wrapper = document.createElement('div');
    wrapper.className = 'code-block';

    var header = document.createElement('div');
    header.className = 'code-block-header';

    var language = document.createElement('span');
    language.className = 'code-block-language';
    language.textContent = getCodeLanguage(pre, code);

    header.appendChild(language);

    pre.parentNode.insertBefore(wrapper, pre);
    wrapper.appendChild(header);
    wrapper.appendChild(pre);

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      var button = document.createElement('button');
      button.className = 'code-copy-button';
      button.type = 'button';
      button.textContent = copyLabel;
      header.appendChild(button);

      var status = document.createElement('span');
      status.className = 'code-copy-status';
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');
      status.setAttribute('aria-atomic', 'true');
      header.appendChild(status);

      var resetTimer = null;
      var announcementTimer = null;
      var copyRequest = 0;

      function showFeedback(buttonLabel, announcement) {
        window.clearTimeout(resetTimer);
        window.clearTimeout(announcementTimer);

        button.textContent = buttonLabel;
        status.textContent = '';

        announcementTimer = window.setTimeout(function () {
          status.textContent = announcement;
        }, 20);

        resetTimer = window.setTimeout(function () {
          button.textContent = copyLabel;
        }, 1500);
      }

      button.addEventListener('click', function () {
        var request = ++copyRequest;
        window.clearTimeout(resetTimer);

        navigator.clipboard.writeText(code.textContent).then(function () {
          if (request !== copyRequest) return;
          showFeedback(copiedLabel, copySuccessMessage);
        }).catch(function () {
          if (request !== copyRequest) return;
          showFeedback(copyFailedLabel, copyErrorMessage);
        });
      });
    }
  });
})();
