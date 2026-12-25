-- 003 copied `body` only where `content` was already set, so it copied nothing.
UPDATE notes SET content = body WHERE content IS NULL;
