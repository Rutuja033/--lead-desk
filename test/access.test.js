import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, addUser } from './helpers.js';

test('a manager cannot list, open or annotate another team\'s lead', async () => {
  const t = await startTestServer();
  addUser(t.db, { id: 2, role: 'manager', team: 'sales' });
  t.db.prepare("INSERT INTO leads (name, email, message, team) VALUES ('A', 'a@mail.example', 'Hi', 'accounts')").run();

  const list = await t.request('/api/leads', { userId: 2 });
  const detail = await t.request('/api/leads/1', { userId: 2 });
  const note = await t.request('/api/leads/1/notes', { method: 'POST', userId: 2, body: { text: 'x' } });

  assert.deepEqual(list.body, []);
  assert.equal(detail.status, 404);
  assert.equal(note.status, 404);
  await t.close();
});
