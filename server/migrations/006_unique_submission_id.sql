-- Existing duplicate rows are kept (they may have notes); only the repeat loses its id.
UPDATE leads SET submission_id = NULL
WHERE id NOT IN (SELECT MIN(id) FROM leads GROUP BY submission_id);

CREATE UNIQUE INDEX leads_submission_id ON leads (submission_id);
