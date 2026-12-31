// EventSource carries no diary content. Fetch fresh state after every reconnect.
function startRealtime(refresh) {
  let stream = null,
    lastSignal = 0,
    connected = false,
    lastCheck = 0;
  const sync = () => {
    lastCheck = Date.now();
    Promise.resolve(refresh()).then((ok) => {
      if (ok === false) lastCheck = 0;
    });
  };
  function stop() {
    stream?.close();
    stream = null;
    connected = false;
  }
  function start() {
    stop();
    if (document.hidden) return;
    if (!window.EventSource) {
      sync();
      return;
    }
    const source = (stream = new EventSource('/events'));
    lastSignal = Date.now();
    source.onmessage = () => {
      if (source !== stream) return;
      lastSignal = Date.now();
      connected = true;
      sync();
    };
    source.addEventListener('pulse', () => {
      if (source === stream) lastSignal = Date.now();
    });
    source.onerror = () => {
      if (source !== stream) return;
      connected = false;
      sync();
    };
  }
  // Recover from unavailable SSE, silent proxies, and changes outside this process.
  const timer = setInterval(() => {
    if (document.hidden) return;
    if (stream && Date.now() - lastSignal > 35000) {
      start();
      return;
    }
    if (!connected || Date.now() - lastCheck >= 45000) sync();
  }, 6000);
  document.addEventListener('visibilitychange', start);
  window.addEventListener(
    'pagehide',
    () => {
      clearInterval(timer);
      stop();
    },
    { once: true },
  );
  start();
}
