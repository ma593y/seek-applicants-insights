/**
 * Injected script to intercept fetch/XHR and extract ApplicantCount from GraphQL responses.
 * Runs in the page context (not content script sandbox).
 */
(function () {
  'use strict';

  if (window.__seekApplicantsInsightsHooked) return;
  window.__seekApplicantsInsightsHooked = true;

  // Keep in sync with manifest.json "name"
  const LOG_PREFIX = '[Seek Applicants Insights]';
  const log = {
    debug: (...args) => console.debug(LOG_PREFIX, ...args),
    info:  (...args) => console.log(LOG_PREFIX, ...args),
    warn:  (...args) => console.warn(LOG_PREFIX, ...args),
    error: (...args) => console.error(LOG_PREFIX, ...args),
  };

  const TARGET_OPERATIONS = new Set(['jobDetails', 'jobDetailsWithPersonalised']);

  /**
   * Extract ApplicantCount from jobDetails response.
   */
  function extractApplicantCount(data) {
    try {
      const dataKeys = Object.keys(data?.data || {});
      log.debug('Extracting from data keys:', dataKeys);

      const jobDetails = data?.data?.jobDetails;
      if (!jobDetails) {
        log.debug('No jobDetails or jobDetailsPersonalised in response data');
        return null;
      }

      const jobId = jobDetails?.job?.id;
      const insights = jobDetails?.insights;

      if (!insights) {
        log.warn('Response has jobDetails but no insights, jobId:', jobId);
        return null;
      }

      if (Array.isArray(insights)) {
        const applicantCount = insights.find(
          (insight) => insight?.__typename === 'ApplicantCount'
        );

        if (applicantCount && typeof applicantCount.count === 'number') {
          const result = {
            jobId,
            count: applicantCount.count,
            volumeLabel: applicantCount.volumeLabel || null,
          };
          log.info('Extracted applicant data from array:', result);
          return result;
        }

        log.debug('No ApplicantCount insight in array, types found:',
          insights.map(i => i?.__typename).filter(Boolean));
        return null;
      } else {
        const count = insights.ApplicantCount;
        const volumeLabel = insights.volumeLabel;

        if (typeof count === 'number' && volumeLabel) {
          const result = { jobId, count, volumeLabel };
          log.info('Extracted applicant data from object:', result);
          return result;
        }

        log.debug('Invalid object insights structure:', Object.keys(insights));
        return null;
      }
    } catch (e) {
      log.error('Error extracting applicant count:', e);
      return null;
    }
  }

  /**
   * Dispatch event to content script with applicant data.
   */
  function dispatchApplicantEvent(applicantData) {
    if (!applicantData) return;

    window.dispatchEvent(
      new CustomEvent('seek-applicant-count', {
        detail: applicantData,
      })
    );
  }

  /**
   * Extract the request body from fetch arguments, handling both
   * plain config objects and Request objects.
   */
  function extractFetchBody(resource, config) {
    if (config?.body) return config.body;
    if (resource instanceof Request) {
      try {
        return resource.headers?.get('content-type')?.includes('json')
          ? resource.clone().text()
          : undefined;
      } catch {
        return undefined;
      }
    }
    return undefined;
  }

  /**
   * Check if request is a GraphQL jobDetails query.
   * Logs target operations at info level, others at debug.
   */
  function isJobDetailsQuery(url, body) {
    if (!url.includes('/graphql')) return false;

    try {
      const parsed = typeof body === 'string' ? JSON.parse(body) : body;
      const operationName = parsed?.operationName;

      if (TARGET_OPERATIONS.has(operationName)) {
        log.info('GraphQL intercepted:', operationName, 'URL:', url);
        return true;
      }

      log.debug('GraphQL skipped:', operationName);
      return false;
    } catch {
      return false;
    }
  }

  const originalFetch = window.fetch;

  window.fetch = async function (...args) {
    const [resource, config] = args;
    const url = typeof resource === 'string' ? resource : resource?.url || '';
    const body = extractFetchBody(resource, config);

    const response = await originalFetch.apply(this, args);

    if (typeof body === 'string' && isJobDetailsQuery(url, body)) {
      try {
        const clonedResponse = response.clone();
        const json = await clonedResponse.json();
        const applicantData = extractApplicantCount(json);
        dispatchApplicantEvent(applicantData);
      } catch (e) {
        log.error('Error processing fetch response:', e);
      }
    } else if (body instanceof Promise) {
      body.then((text) => {
        if (isJobDetailsQuery(url, text)) {
          response.clone().json().then((json) => {
            const applicantData = extractApplicantCount(json);
            dispatchApplicantEvent(applicantData);
          }).catch((e) => log.error('Error processing fetch response:', e));
        }
      }).catch(() => {});
    }

    return response;
  };

  const originalXHROpen = XMLHttpRequest.prototype.open;
  const originalXHRSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this._seekUrl = url;
    this._seekMethod = method;
    return originalXHROpen.apply(this, [method, url, ...rest]);
  };

  XMLHttpRequest.prototype.send = function (body) {
    const xhr = this;
    const url = xhr._seekUrl || '';

    if (isJobDetailsQuery(url, body)) {
      xhr.addEventListener('load', function () {
        try {
          const json = JSON.parse(xhr.responseText);
          const applicantData = extractApplicantCount(json);
          dispatchApplicantEvent(applicantData);
        } catch (e) {
          log.error('Error processing XHR response:', e);
        }
      });
    }

    return originalXHRSend.apply(this, [body]);
  };

  log.info('Network hook installed');
})();
