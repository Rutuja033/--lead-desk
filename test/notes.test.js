import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb, migrate } from '../server/db.js';

test('notes written before the content column keep their text', () => {
  const dir = mkdtempSync(join(tmpdir(), 'lead-desk-'));
  for (const file of ['001_init.sql', '002_notes.sql']) copyFileSync(join('server/migrations', file), join(dir, file));
  const db = openDb();
  migrate(db, dir);
  db.exec(`INSERT INTO users VALUES (1, 'U', 'u@test.example', 'admin', 'sales');
    INSERT INTO leads (id, name, email, message) VALUES (1, 'A', 'a@mail.example', 'Hi');
    INSERT INTO notes (lead_id, author_id, body) VALUES (1, 1, 'Called back');`);

  migrate(db);

  assert.equal(db.prepare('SELECT content FROM notes').get().content, 'Called back');
  rmSync(dir, { recursive: true });
});
