/**
 * Content script entry point.
 * Injects the network hook and sets up event listeners.
 */

(function () {
  'use strict';

  const EXTENSION_NAME = chrome.runtime.getManifest().name;
  const LOG_PREFIX = `[${EXTENSION_NAME}]`;
  const log = {
    debug: (...args) => console.debug(LOG_PREFIX, ...args),
    info:  (...args) => console.log(LOG_PREFIX, ...args),
    warn:  (...args) => console.warn(LOG_PREFIX, ...args),
    error: (...args) => console.error(LOG_PREFIX, ...args),
  };

  const APPLICANT_COUNT_ATTR = 'data-seek-applicant-count';
  const MAX_STORE_SIZE = 50;
  const applicantCountStore = new Map();
  let retryTimeouts = [];

  function formatCount(count) {
    return count.toLocaleString();
  }

  function createBadgeElement(count) {
    const badge = document.createElement('span');
    badge.setAttribute(APPLICANT_COUNT_ATTR, 'true');
    badge.textContent = ` · ${formatCount(count)} applicants`;
    return badge;
  }

  /**
   * Build a short DOM path string for diagnostic logging.
   */
  function getDomPath(element) {
    const parts = [];
    let el = element;
    for (let i = 0; i < 5 && el && el !== document.body; i++) {
      let desc = el.tagName.toLowerCase();
      if (el.id) desc += `#${el.id}`;
      const automation = el.getAttribute('data-automation');
      if (automation) desc += `[data-automation="${automation}"]`;
      const jobId = el.getAttribute('data-job-id');
      if (jobId) desc += `[data-job-id="${jobId}"]`;
      parts.unshift(desc);
      el = el.parentElement;
    }
    return parts.join(' > ');
  }

  /**
   * Find jobId associated with a target element.
   * Walks the DOM tree aggressively with multiple strategies.
   */
  function findJobIdForElement(element) {
    const jobIdEl = element.closest('[data-job-id]');
    if (jobIdEl) {
      log.debug('findJobId: resolved via [data-job-id] ancestor:', jobIdEl.tagName);
      return jobIdEl.getAttribute('data-job-id');
    }

    const urlMatch = window.location.href.match(/jobId=(\d+)|\/job\/(\d+)/);
    if (urlMatch) {
      const id = urlMatch[1] || urlMatch[2];
      log.debug('findJobId: resolved via URL:', id);
      return id;
    }

    let container = element.parentElement;
    for (let i = 0; i < 10 && container; i++) {
      const link = container.querySelector('a[href*="/job/"]');
      if (link) {
        const match = link.href.match(/\/job\/(\d+)/);
        if (match) {
          log.debug('findJobId: resolved via ancestor link at level', i, ':', match[1]);
          return match[1];
        }
      }
      container = container.parentElement;
    }

    if (applicantCountStore.size === 1) {
      const id = applicantCountStore.keys().next().value;
      log.debug('findJobId: resolved via single-entry store fallback:', id);
      return id;
    }

    log.debug('findJobId: all strategies failed, DOM path:', getDomPath(element));
    return null;
  }

  /**
   * Evict oldest entries when store exceeds max size.
   */
  function evictStoreIfNeeded() {
    while (applicantCountStore.size > MAX_STORE_SIZE) {
      const oldestKey = applicantCountStore.keys().next().value;
      applicantCountStore.delete(oldestKey);
      log.debug('Store evicted oldest entry:', oldestKey);
    }
  }

  /**
   * Schedule retries to handle race conditions where data arrives before DOM renders.
   * All retries are scheduled upfront; a new call cancels all pending retries
   * and starts fresh, so rapid job clicks always get a full retry sequence.
   */
  function scheduleRetry() {
    retryTimeouts.forEach(t => clearTimeout(t));
    retryTimeouts = [];

    const delays = [200, 500, 1000];
    delays.forEach((delay, i) => {
      retryTimeouts.push(setTimeout(() => {
        log.debug(`Retry render ${i + 1}/${delays.length} (after ${delay}ms)`);
        renderApplicantCounts();
      }, delay));
    });
  }

  /**
   * Update applicant count for a specific job.
   * Stores data and triggers deferred render with retries.
   */
  function updateApplicantCount(jobId, count, volumeLabel) {
    log.info('Updating count for jobId:', jobId, 'count:', count, 'label:', volumeLabel);
    if (!jobId || count === undefined || !volumeLabel) return;

    applicantCountStore.set(jobId, { count, volumeLabel });
    evictStoreIfNeeded();
    log.debug('Store updated:', { size: applicantCountStore.size, keys: [...applicantCountStore.keys()] });

    renderApplicantCounts();
    scheduleRetry();
  }

  /**
   * Find all target elements and render/update badges.
   * Logs diagnostic info for every exit path to aid debugging.
   */
  function renderApplicantCounts() {
    const allElements = Array.from(document.querySelectorAll('span'))
      .filter(el => el.textContent && el.textContent.includes('application volume'));
    log.debug('Rendering applicant counts, found', allElements.length, 'potential targets');

    allElements.forEach((target) => {
      let existingBadge = target.nextElementSibling;
      if (existingBadge?.hasAttribute(APPLICANT_COUNT_ATTR)) {
        return;
      }

      const jobId = findJobIdForElement(target);
      if (!jobId) {
        log.warn('renderApplicantCounts: could not resolve jobId for element', {
          text: target.textContent.trim(),
          parentTag: target.parentElement?.tagName,
          closestArticle: !!target.closest('article'),
          closestDataAttr: target.closest('[data-automation]')?.getAttribute('data-automation'),
          domPath: getDomPath(target),
        });
        return;
      }

      const data = applicantCountStore.get(jobId);
      if (!data || data.count === undefined) {
        log.warn('renderApplicantCounts: no store data for jobId', jobId,
          'store keys:', [...applicantCountStore.keys()]);
        return;
      }

      if (target.textContent.trim() !== data.volumeLabel) {
        log.warn('renderApplicantCounts: text mismatch', {
          actual: JSON.stringify(target.textContent.trim()),
          expected: JSON.stringify(data.volumeLabel),
        });
        return;
      }

      const badge = createBadgeElement(data.count);
      badge.className = target.className;
      target.parentNode.insertBefore(badge, target.nextSibling);
      log.info('Badge inserted for jobId:', jobId, 'count:', data.count);
    });
  }

  /**
   * Single MutationObserver handles both React re-renders and SPA navigation.
   */
  function initObserver() {
    let lastUrl = location.href;

    const observer = new MutationObserver(() => {
      if (location.href !== lastUrl) {
        lastUrl = location.href;
        handleNavigation();
      }

      if (observer._renderTimeout) {
        clearTimeout(observer._renderTimeout);
      }
      observer._renderTimeout = setTimeout(() => {
        renderApplicantCounts();
      }, 100);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return observer;
  }

  function injectHookScript() {
    const script = document.createElement('script');
    script.src = chrome.runtime.getURL('src/injected/hook.js');
    script.onload = function () {
      this.remove();
    };
    (document.head || document.documentElement).appendChild(script);
  }

  function setupEventListeners() {
    window.addEventListener('seek-applicant-count', (event) => {
      const { jobId, count, volumeLabel } = event.detail || {};
      log.info('Received event:', { jobId, count, volumeLabel });

      if (jobId && typeof count === 'number' && volumeLabel) {
        updateApplicantCount(jobId, count, volumeLabel);
      }
    });
  }

  /**
   * Parse and extract applicant data from SEEK_REDUX_DATA script content.
   */
  function parseAndExtractReduxData(scriptText) {
    const match = scriptText.match(/window\.SEEK_REDUX_DATA\s*=\s*(\{.*?\});/s);
    if (!match) {
      log.warn('No regex match for SEEK_REDUX_DATA in script content');
      return false;
    }

    try {
      const data = JSON.parse(match[1]);
      log.info('Parsed SEEK_REDUX_DATA, keys:', Object.keys(data));

      const jobData = data.jobdetails;
      if (!jobData?.result?.insights) {
        log.warn('No result or insights in SEEK_REDUX_DATA.jobdetails');
        return false;
      }

      const insights = jobData.result.insights;
      if (!Array.isArray(insights)) {
        log.warn('Insights is not an array:', typeof insights);
        return false;
      }

      const applicantCount = insights.find(item => item.__typename === 'ApplicantCount');
      if (!applicantCount) {
        log.warn('No ApplicantCount in insights array, types found:',
          insights.map(i => i?.__typename).filter(Boolean));
        return false;
      }

      const { count, volumeLabel } = applicantCount;
      const jobId = jobData.result.job.id;
      log.info('Extracted from SEEK_REDUX_DATA:', { jobId, count, volumeLabel });

      if (count !== undefined && volumeLabel && jobId) {
        updateApplicantCount(jobId, count, volumeLabel);
        return true;
      }
      return false;
    } catch (e) {
      log.error('Failed to parse SEEK_REDUX_DATA:', e);
      return false;
    }
  }

  /**
   * Poll for SEEK_REDUX_DATA by scanning inline script elements
   * instead of serializing the entire DOM with outerHTML.
   */
  function waitForReduxData(attempt = 0) {
    const MAX_ATTEMPTS = 10;
    const INTERVAL = 500;

    const scripts = document.querySelectorAll('script:not([src])');
    for (const script of scripts) {
      if (script.textContent.includes('SEEK_REDUX_DATA')) {
        log.info(`SEEK_REDUX_DATA found in script element (attempt ${attempt + 1})`);
        parseAndExtractReduxData(script.textContent);
        return;
      }
    }

    if (attempt < MAX_ATTEMPTS) {
      log.debug(`SEEK_REDUX_DATA not found yet, retrying (${attempt + 1}/${MAX_ATTEMPTS})`);
      setTimeout(() => waitForReduxData(attempt + 1), INTERVAL);
    } else {
      log.warn(`SEEK_REDUX_DATA not found after ${MAX_ATTEMPTS} attempts (${MAX_ATTEMPTS * INTERVAL}ms)`);
    }
  }

  /**
   * Handle SPA navigation -- re-evaluate page type on URL changes.
   */
  function handleNavigation() {
    log.info('SPA navigation detected, new URL:', location.href);

    if (window.location.pathname.match(/\/job\/\d+/)) {
      log.info('Navigated to individual job page, starting Redux data polling');
      waitForReduxData();
    }

    renderApplicantCounts();
  }

  /**
   * Initialize the extension.
   */
  function init() {
    log.info('Initializing, URL:', location.href);

    injectHookScript();
    setupEventListeners();

    if (window.location.pathname.match(/\/job\/\d+/)) {
      log.info('Detected individual job page, starting Redux data polling');
      waitForReduxData();
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        initObserver();
      });
    } else {
      initObserver();
    }
  }

  init();
})();
