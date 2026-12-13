# Friendships and message requests

`Friendship` stores one canonical, unique pair of user IDs, the sender,
`pending|accepted` status, timestamps and `acceptedAt`. Crossed invitations remain
pending until the recipient explicitly accepts. Only participants can list or
cancel an invitation, and only the recipient can accept it.

Authenticated routes:

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/friends` | Accepted friendships with public user fields |
| GET | `/api/friends/requests` | Incoming and outgoing pending invitations |
| POST | `/api/friends/requests` | Invite `recipientId`, idempotent for the same pair |
| POST | `/api/friends/requests/:id/accept` | Accept an incoming invitation |
| DELETE | `/api/friends/requests/:id` | Decline or cancel a pending invitation |
| DELETE | `/api/friends/:userId` | Remove an accepted friendship |

New direct conversations explicitly store `acceptedMembers`. Initially this
contains the initiator, or both users if already friends. After a successful
message save, the common message service adds the sender to this list. Invalid
messages do not accept a conversation; reads, seen receipts and typing do not
either. REST and Socket messages share this behavior. Accepting an invitation
adds both users to all direct conversations between the pair. Removing the
friendship never removes conversation acceptance.

Conversations without `acceptedMembers` are legacy and considered accepted for
all members. There is no bulk migration that could move old histories into the
stranger inbox. Groups do not use message-request classification. New direct
conversations use a unique sparse `directKey` to prevent concurrent creation of
two separate requests; existing documents without the key remain valid.

Conversation list/create responses include `isStranger` for the authenticated
viewer. `conversation:updated` is emitted per user with their own value.
`conversation:inbox` sends acceptance changes to all tabs of each participant.
`friends:changed` tells the two users to refresh friendship/request lists.
Notifications include the recipient's `isStranger` for correct navigation.

The frontend keeps an accepted conversation accepted if a slower stale response
arrives. It refreshes friendships and conversation state after reconnect. The
API enforces authentication and a 120 requests/IP/minute limit for friend routes.
Tests use temporary databases: `node --test test/friends.test.js`.
