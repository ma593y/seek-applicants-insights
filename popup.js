(function () {
  'use strict';

  const GITHUB_REPO = 'https://github.com/ma593y/seek-applicants-insights';
  const DEFAULT_SEEK_URL = 'https://www.seek.com.au/';

  const manifest = chrome.runtime.getManifest();
  document.title = manifest.name;
  document.querySelector('.title').textContent = manifest.name;
  document.getElementById('version-text').textContent = `v${manifest.version}`;

  const disclaimerLink = document.getElementById('disclaimer-link');
  if (disclaimerLink) {
    disclaimerLink.href = `${GITHUB_REPO}/blob/master/DISCLAIMER.md`;
  }

  const statusDot = document.getElementById('status-dot');
  const statusText = document.getElementById('status-text');
  // Popup status only; content script injection follows manifest host_permissions (com / com.au).
  const SEEK_PATTERN =
    /^https?:\/\/([a-zA-Z0-9-]+\.)?seek\.(com(\.au)?|co\.nz|co\.uk)(\/|$)/;

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    if (tab?.url && SEEK_PATTERN.test(tab.url)) {
      statusDot.className = 'status-dot active';
      statusText.textContent = 'Active on Seek';
    } else {
      statusDot.className = 'status-dot inactive';
      statusText.textContent = 'Not on Seek';
    }

    document.getElementById('open-seek-btn').addEventListener('click', () => {
      if (tab?.id) {
        chrome.tabs.update(tab.id, { url: DEFAULT_SEEK_URL });
      } else {
        chrome.tabs.create({ url: DEFAULT_SEEK_URL });
      }
    });
  });

  document.getElementById('troubleshoot-btn').addEventListener('click', () => {
    chrome.tabs.create({
      url: `${GITHUB_REPO}#troubleshooting`,
    });
  });
})();
