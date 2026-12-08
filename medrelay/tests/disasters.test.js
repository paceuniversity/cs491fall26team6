import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import handler from '../api/disasters.js';

const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });
const nasa = { events: [{ id: 'fire1', title: 'Fire', closed: null,
    categories: [{id: 'wildfires', title: 'Wildfires'}], geometry: [
        {type: 'Point', date: '2025-04-01', coordinates: [10, 20]},
        {type: 'Point', date: '2025-04-03', coordinates: [11, 21]},
    ]}, {id: 'bad', geometry: [{type: 'Point', date: '2025-04-01', coordinates: [300, 100]}]},
    {id: 'quake', closed: '2025-04-02', categories: [{id: 'earthquakes'}], geometry: [{type: 'Point', date: '2025-04-01', coordinates: [10, 20]}]},
] };
function mockFetch() {
    globalThis.fetch = async (url) => {
        assert.equal(url.hostname, 'eonet.gsfc.nasa.gov');
        assert.equal(url.searchParams.get('start'), '2024-11-01');
        assert.equal(url.searchParams.get('end'), '2025-05-01');
        assert.equal(url.searchParams.get('status'), 'all');
        return {ok: true, json: async () => nasa};
    };
}
async function request(url = '/api/disasters?to=2025-05-01', method = 'GET') {
    const res = {headers: {}, setHeader(k,v) {this.headers[k] = v;},
        status(code) {this.statusCode = code; return this;}, json(body) {this.body = body; return this;}};
    await handler({url, method}, res);
    return res;
}
test('uses only NASA, selects latest valid point, and includes all NASA categories', async () => {
    mockFetch();
    const {statusCode, body} = await request();
    assert.equal(statusCode, 200);
    assert.equal(body.disasters.length, 2);
    const fire = body.disasters.find(e => e.id === 'eonet-fire1');
    assert.equal(fire.latitude, 21);
    assert.equal(fire.longitude, 11);
    assert.equal(fire.isCurrent, true);
    assert.equal(fire.country, null);
    const quake = body.disasters.find(e => e.id === 'eonet-quake');
    assert.equal(quake.latitude, 20);
    assert.equal(quake.longitude, 10);
    assert.equal(quake.isCurrent, false);
    assert.equal(quake.alertLevel, null);
    assert.ok(body.disasters.every(event => event.source === 'NASA EONET'));
});
test('NASA failure returns 502 instead of an empty success', async () => {
    globalThis.fetch = async () => { throw new TypeError('Network unavailable'); };
    assert.equal((await request()).statusCode, 502);
});
test('NASA timeout returns 504', async () => {
    globalThis.fetch = async () => { throw new DOMException('Timeout', 'TimeoutError'); };
    assert.equal((await request()).statusCode, 504);
});
test('historical timeout falls back to recent open events and labels partial coverage', async () => {
    const urls = [];
    globalThis.fetch = async (url) => {
        urls.push(url);
        if (url.searchParams.has('start')) throw new DOMException('Timeout', 'TimeoutError');
        return {ok: true, json: async () => ({events: [nasa.events[0],
            {id: 'old', closed: null, geometry: [{type: 'Point', date: '2024-01-01', coordinates: [10, 20]}]},
            {id: 'future', closed: null, geometry: [{type: 'Point', date: '2025-06-01', coordinates: [10, 20]}]},
        ]})};
    };
    const res = await request();
    assert.equal(res.statusCode, 200);
    assert.equal(urls.length, 2);
    assert.equal(urls[1].search, '?limit=100');
    assert.equal(res.body.partial, true);
    assert.match(res.body.coverage, /Limited results/);
    assert.match(res.body.coverage, /closed events are missing/);
    assert.deepEqual(res.body.disasters.map(event => event.id), ['eonet-fire1']);
});
test('successful history does not request the fallback', async () => {
    let calls = 0;
    globalThis.fetch = async () => {
        calls++;
        return {ok: true, json: async () => nasa};
    };
    const res = await request();
    assert.equal(calls, 1);
    assert.equal(res.body.partial, false);
});
test('empty NASA results are a successful empty response', async () => {
    globalThis.fetch = async () => ({ok: true, json: async () => ({events: []})});
    const res = await request();
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body.disasters, []);
});
test('malformed provider payload is treated as unavailable', async () => {
    globalThis.fetch = async () => ({ok: true, json: async () => ({})});
    assert.equal((await request()).statusCode, 502);
});
test('invalid dates and methods do not call providers', async () => {
    globalThis.fetch = async () => { assert.fail('Unexpected fetch'); };
    assert.equal((await request('/api/disasters?to=2025-02-30')).statusCode, 400);
    assert.equal((await request('/api/disasters', 'POST')).statusCode, 405);
});
test('six-month range clamps month-end dates, including leap years', async () => {
    for (const [to, from] of [['2025-08-31', '2025-02-28'], ['2024-08-31', '2024-02-29']]) {
        globalThis.fetch = async (url) => {
            assert.equal(url.searchParams.get('start'), from);
            assert.equal(url.searchParams.get('end'), to);
            return {ok: true, json: async () => ({events: []})};
        };
        const res = await request(`/api/disasters?to=${to}`);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.body.range, {from, to});
    }
});
