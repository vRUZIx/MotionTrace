'use strict';

// Per-server invalidations only. /state remains responsible for visibility and consent.
module.exports = function eventHub(lookup) {
  const clients = new Map();
  function subscribe(res, id, sid) {
    if (res.destroyed) return;
    const group = clients.get(id) || new Set();
    if (group.size >= 12) {
      res.writeHead(429);
      return res.end();
    }
    clients.set(id, group);
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'private, no-store, no-transform',
      'X-Accel-Buffering': 'no',
    });
    function write(frame) {
      if (!res.destroyed && !res.writableEnded && !res.write(frame)) res.destroy();
    }
    let running = false,
      pending = false;
    async function invalidate() {
      pending = true;
      if (running) return;
      running = true;
      try {
        while (pending && !res.destroyed) {
          pending = false;
          const user = await lookup(sid);
          if (user?.id !== id) {
            res.end();
            return;
          }
          write('data: changed\n\n');
        }
      } catch {
        res.destroy();
      } finally {
        running = false;
      }
    }
    group.add(invalidate);
    const pulse = setInterval(() => write('event: pulse\ndata: ok\n\n'), 15000);
    pulse.unref();
    res.once('close', () => {
      clearInterval(pulse);
      group.delete(invalidate);
      if (!group.size) clients.delete(id);
    });
    write('retry: 3000\ndata: ready\n\n');
  }
  function changed(...ids) {
    for (const id of new Set(ids)) for (const send of clients.get(id) || []) void send();
  }
  return { subscribe, changed };
};
