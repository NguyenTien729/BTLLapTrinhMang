# Message pagination, search and reconnect

History uses keyset pagination ordered by `createdAt DESC, _id DESC`. The compound
index `{conversationId:1, createdAt:-1, _id:-1}` supports the range query, including
messages with identical timestamps. No history count or offset scan is needed.

```
GET /api/messages/:conversationId?limit=30
GET /api/messages/:conversationId?limit=30&before=<nextCursor>
```

Responses contain `messages` (oldest first), `hasMore`, `nextCursor`, and `syncedAt`.
`page`, `total`, and `totalPages` have been removed from the history contract;
clients must follow the returned cursor instead of requesting page numbers.
Cursors are opaque range boundaries, not authorization tokens. Membership is
checked on every page.

Search also uses cursors and returns newest results first:

```
GET /api/messages/search?conversationId=<id>&q=<query>&mode=text&limit=30
GET /api/messages/search?conversationId=<id>&q=<query>&mode=text&before=<nextCursor>
```

`mode=text` uses the existing MongoDB text index. The chat UI selects this mode by
default; it matches words rather than arbitrary fragments. Case and diacritic
sensitivity are disabled. This is MongoDB's built-in tokenizer, not a dedicated
Vietnamese word segmenter. Search language follows the existing text index.
`mode=substring` uses escaped, case-insensitive regex for literal fragments and
punctuation, preserving the original behavior. The API defaults to substring mode
for existing callers. Regex searches still cost more on large histories.
Search returns `total` for compatibility, so counting results can still add cost.
Atlas Search would require a separately configured search index and analyzer;
it is not silently enabled for local MongoDB installations.

Reconnect synchronization uses `{conversationId:1, updatedAt:1, _id:1}`:

```
GET /api/messages/:conversationId?since=<syncedAt>&limit=100
GET /api/messages/:conversationId?since=<same>&until=<response.syncedAt>&after=<nextCursor>&limit=100
```

The server captures an upper time boundary and returns changes in ascending
`updatedAt, _id` order. The client drains every page before advancing the watermark.
A one-second overlap at the next sync helps with writes around the time boundary;
merging by ID and document version removes duplicates. New messages, edits,
recalls and read receipts use the same merge path. Recalled content stays masked.
This assumes writes use the application timestamps; manual backdated database
writes and hard deletes are not covered by this protocol.

The client synchronizes all conversations whose history has already been loaded,
preserves older loaded pages, and refreshes the selected conversation. Histories
never opened are fetched when selected. Large catch-up batches still consume
rate-limit budgets; many conversations or prolonged outages may require a shared
incremental change feed and a global server-side revision sequence in the future.

Slow history responses merge with current state instead of replacing it. Older
versions cannot overwrite newer edits, recalls or read receipts. Duplicate history
requests share a promise. Responses from a previous login are ignored. Search
pagination results are ignored if the conversation, query or mode changes.

Focused checks:

```
cd source/server
node --test test/pagination.test.js test/integration.test.js test/security.test.js
cd ../client
node --test tests/chat.test.js tests/history-race.test.js tests/reconnect.test.js tests/links.test.js
```

Database tests use the existing helper and a unique temporary database. Set
`MONGODB_URI_TEST` to use an existing MongoDB server without binary downloads.
The helper removes only the generated test database.
