import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';

process.env.TZ = 'UTC'; // AWS Lambda's default time zone

test('summary covers the whole IST day, midnight to midnight', async () => {
  const t = await startTestServer({ clock: () => new Date('2026-03-10T09:00:00+05:30') });
  const insert = t.db.prepare("INSERT INTO leads (name, email, message, created_at) VALUES (?, 'a@mail.example', 'Hi', ?)");
  const add = (name, ist) => insert.run(name, new Date(ist).toISOString());
  add('day before', '2026-03-08T23:59:59.999+05:30');
  add('just after midnight', '2026-03-09T00:00:00.000+05:30');
  add('late night', '2026-03-09T23:59:59.999+05:30');
  add('today', '2026-03-10T00:00:00.000+05:30');

  const res = await t.request('/api/internal/digest', { method: 'POST' });

  assert.deepEqual(res.body.leads.map((l) => l.name), ['just after midnight', 'late night']);
  await t.close();
});
