import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';

process.env.TZ = 'UTC';

test('every copy of the API reports the same Leads today', async () => {
  const first = await startTestServer();
  await first.request('/api/leads', { method: 'POST', body: { name: 'A', email: 'a@mail.example', message: 'Hi' } });
  const second = await startTestServer({ db: first.db }); // a fresh Lambda copy

  const res = await second.request('/api/stats');

  assert.equal(res.body.leadsToday, 1);
  await first.close();
  await second.close();
});

test('Leads today starts at IST midnight', async () => {
  const t = await startTestServer({ clock: () => new Date('2026-03-10T00:30:00+05:30') });
  const insert = t.db.prepare("INSERT INTO leads (name, email, message, created_at) VALUES ('A', 'a@mail.example', 'Hi', ?)");
  insert.run(new Date('2026-03-09T23:59:00+05:30').toISOString());
  insert.run(new Date('2026-03-10T00:01:00+05:30').toISOString());

  const res = await t.request('/api/stats');

  assert.equal(res.body.leadsToday, 1);
  await t.close();
});
