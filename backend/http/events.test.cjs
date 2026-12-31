'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { setImmediate: tick } = require('node:timers/promises');
const hub = require('./events.cjs');
function stream() {
  const res = new EventEmitter();
  res.frames = [];
  res.writeHead = (status, headers) => {
    res.status = status;
    res.headers = headers;
  };
  res.write = (data) => {
    res.frames.push(data);
    return true;
  };
  res.end = () => {
    res.writableEnded = true;
    res.emit('close');
  };
  return res;
}
test('Only active matching users receive invalidations, without record data', async () => {
  let active = true;
  const events = hub(async (sid) => (active ? { id: sid } : null));
  const one = stream(),
    other = stream(),
    second = stream();
  events.subscribe(one, 'A', 'A');
  events.subscribe(second, 'A', 'A');
  events.subscribe(other, 'B', 'B');
  assert.match(one.headers['Content-Type'], /^text\/event-stream/);
  events.changed('A', 'A');
  await tick();
  assert.deepEqual(one.frames.slice(1), ['data: changed\n\n']);
  assert.deepEqual(second.frames, one.frames);
  assert.equal(other.frames.length, 1);
  second.end();
  active = false;
  events.changed('A');
  await tick();
  assert(one.writableEnded);
  assert.equal(one.frames.length, 2);
  assert.equal(other.frames.length, 1);
  other.end();
});
test('Reconnect releases slots and stream count is bounded per member', () => {
  const events = hub(async () => null);
  const tabs = Array.from({ length: 13 }, stream);
  tabs.forEach((tab) => events.subscribe(tab, 'A', 'sid'));
  assert.equal(tabs[12].status, 429);
  tabs[0].end();
  const retry = stream();
  events.subscribe(retry, 'A', 'sid');
  assert.equal(retry.status, 200);
  retry.end();
  tabs.forEach((tab) => tab.end());
});
test('EventSource errors resume polling, reconnect refreshes and hidden tabs disconnect', () => {
  const vm = require('node:vm'),
    fs = require('node:fs');
  let source,
    interval,
    visibility,
    calls = 0;
  class EventSource {
    constructor(url) {
      assert.equal(url, '/events');
      source = this;
    }
    addEventListener() {}
    close() {
      this.closed = true;
    }
  }
  const document = { hidden: false, addEventListener: (_, fn) => (visibility = fn) };
  const context = {
    document,
    window: { EventSource, addEventListener() {} },
    EventSource,
    setInterval: (fn) => (interval = fn),
    refresh: () => calls++,
  };
  vm.runInNewContext(fs.readFileSync('realtime.js', 'utf8') + '\nstartRealtime(refresh)', context);
  source.onmessage();
  const previous = calls;
  interval();
  assert.equal(calls, previous);
  source.onerror();
  const disconnected = calls;
  interval();
  assert.equal(calls, disconnected + 1);
  source.onmessage();
  assert.equal(calls, disconnected + 2);
  document.hidden = true;
  visibility();
  assert(source.closed);
  document.hidden = false;
  visibility();
  assert(!source.closed);
});
