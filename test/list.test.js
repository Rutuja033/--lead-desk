import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, addUser } from './helpers.js';

test('lead list uses the same number of queries however many leads there are', async () => {
  const t = await startTestServer();
  addUser(t.db, { id: 1, role: 'admin', team: 'sales' });
  const insert = t.db.prepare("INSERT INTO leads (name, email, message, owner_id) VALUES ('A', 'a@mail.example', 'Hi', 1)");
  for (let i = 0; i < 50; i++) insert.run();
  t.db.prepare("INSERT INTO notes (lead_id, author_id, body) VALUES (1, 1, 'x'), (1, 1, 'y')").run();

  let queries = 0;
  const prepare = t.db.prepare.bind(t.db);
  t.db.prepare = (sql) => {
    const statement = prepare(sql);
    for (const method of ['get', 'all', 'run']) {
      const original = statement[method].bind(statement);
      statement[method] = (...args) => (queries++, original(...args));
    }
    return statement;
  };

  const res = await t.request('/api/leads', { userId: 1 });

  assert.equal(queries, 2); // the signed-in user, then the list
  assert.equal(res.body.length, 50);
  const lead = res.body.find((l) => l.id === 1);
  assert.equal(lead.notes_count, 2);
  assert.equal(lead.owner_name, 'User 1');
  await t.close();
});
