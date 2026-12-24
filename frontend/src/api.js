import axios from 'axios';

export const API_URL = (
  import.meta.env?.VITE_API_URL || 'https://ojhxryeefkzhgwxwgsxj.supabase.co/functions/v1/loan-application-api'
).replace(/\/+$/, '');

export const WHATSAPP_ADMIN_URL = (
  import.meta.env?.VITE_WHATSAPP_ADMIN_URL || 'https://whatsapp-admin-a8gv.onrender.com'
).replace(/\/+$/, '');

const healthClient = axios.create({
  baseURL: API_URL,
  timeout: 25000,
});

export const api = axios.create({
  baseURL: API_URL,
  timeout: 65000,
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function isOffline() {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

export function isTransientWakeError(error) {
  if (!error || error.code === 'ERR_CANCELED' || axios.isCancel?.(error)) {
    return false;
  }
  if (isOffline()) {
    return false;
  }
  if (!error.response) {
    return true;
  }
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return true;
  }
  const status = error.response.status;
  return [502, 503, 504, 520, 521, 522, 524].includes(status);
}

let inFlightWakePromise = null;

async function runHealthWakeLoop({
  maxWaitMs = 120000,
  probeTimeoutMs = 25000,
  retryDelayMs = 2000,
  onAttempt,
}) {
  const startedAt = Date.now();
  let attempt = 0;

  while (Date.now() - startedAt < maxWaitMs) {
    if (isOffline()) {
      const offlineErr = new Error('No internet connection');
      offlineErr.code = 'ERR_OFFLINE';
      throw offlineErr;
    }

    attempt += 1;
    onAttempt?.(attempt, Date.now() - startedAt);

    const remainingMs = maxWaitMs - (Date.now() - startedAt);
    const timeout = Math.max(5000, Math.min(probeTimeoutMs, remainingMs));

    try {
      await healthClient.get('/health', {
        baseURL: api.defaults.baseURL || API_URL,
        timeout,
        params: { t: Date.now() },
      });
      return true;
    } catch (err) {
      if (isOffline()) {
        const offlineErr = new Error('No internet connection');
        offlineErr.code = 'ERR_OFFLINE';
        throw offlineErr;
      }

      const elapsed = Date.now() - startedAt;
      if (elapsed + retryDelayMs >= maxWaitMs) {
        throw err;
      }
      await sleep(retryDelayMs);
    }
  }

  const timeoutErr = new Error('Server wake-up timed out');
  timeoutErr.code = 'ECONNABORTED';
  throw timeoutErr;
}

/**
 * Polls /health until the backend responds 200 OK or maxWaitMs elapses.
 * Shares one in-flight wake loop across concurrent callers so login/pages do not duplicate probes.
 */
export async function waitForServerReady({
  maxWaitMs = 120000,
  probeTimeoutMs = 25000,
  retryDelayMs = 2000,
  signal,
  onAttempt,
} = {}) {
  if (signal?.aborted) {
    throw new axios.CanceledError('Server health check canceled');
  }

  if (!inFlightWakePromise) {
    inFlightWakePromise = runHealthWakeLoop({
      maxWaitMs,
      probeTimeoutMs,
      retryDelayMs,
      onAttempt,
    }).finally(() => {
      inFlightWakePromise = null;
    });
  }

  if (!signal) {
    return inFlightWakePromise;
  }

  return new Promise((resolve, reject) => {
    const onAbort = () => reject(new axios.CanceledError('Server health check canceled'));
    signal.addEventListener('abort', onAbort, { once: true });

    inFlightWakePromise.then(
      (res) => {
        signal.removeEventListener('abort', onAbort);
        resolve(res);
      },
      (err) => {
        signal.removeEventListener('abort', onAbort);
        reject(err);
      }
    );
  });
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config;
    if (!config) return Promise.reject(error);

    const method = (config.method || 'get').toLowerCase();
    const isSafeMethod = ['get', 'head', 'options'].includes(method);
    const allowRetry = isSafeMethod || Boolean(config._retryOnWake);
    const retryCount = config._wakeRetryCount || 0;

    if (allowRetry && retryCount < 3 && isTransientWakeError(error)) {
      config._wakeRetryCount = retryCount + 1;
      config._onWaking?.(true);

      try {
        await waitForServerReady({
          maxWaitMs: 120000,
          signal: config.signal,
        });
        return await api.request(config);
      } catch (wakeErr) {
        return Promise.reject(wakeErr);
      } finally {
        config._onWaking?.(false);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
