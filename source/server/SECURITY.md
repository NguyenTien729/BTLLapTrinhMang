# Backend security controls

Uploads are stored on disk and recorded in the `uploads` MongoDB collection with
their owner, generated filename, original name, MIME type and byte length.
Sending an attachment requires an existing upload owned by the sender. Metadata
in message requests is ignored; metadata comes from the upload record instead.
The file must still exist on disk. Profile and group images also require an
image upload owned by the person setting the image.

`GET /uploads/:filename` requires a Bearer token. Access is granted to the owner
or a current member of a conversation with an unrecalled message referencing the
file. Profile images are visible to signed-in users; group images are visible to
group members. Responses use attachment disposition, `nosniff` and private,
non-cacheable headers. Frontend image and download requests send Authorization
headers and render images through temporary object URLs. Tokens are never put
into download URLs.

Existing message attachments remain downloadable by their conversation members.
Old uploads without a server record cannot be attached to another message: upload
them again. Do not infer ownership of old files from filenames or client metadata.

Helmet enables HTTP security headers. In-memory rate limits are:

| Endpoint | Limit |
| --- | --- |
| Login | 30 requests / IP / 15 minutes |
| Registration | 15 requests / IP / 15 minutes |
| Message API, including reads | 180 requests / IP / minute |
| Upload API | 20 requests / IP / minute |
| Socket chat actions | 180 actions / user / minute, shared across tabs and reconnects |

Rate limits reset on process restart. Multiple backend instances require a shared
rate-limit store. The app does not trust forwarded IP headers by default; with a
reverse proxy, limits apply to the proxy's address. Configure Express `trust proxy`
for the exact deployment topology before exposing the service through a proxy.

Unexpected socket errors are logged on the server and return a generic message.
Presence socket events and the initial online list target users sharing a
conversation. This does not hide public profile fields such as online status
returned by the existing user directory API.

Run the focused security checks with `node --test test/security.test.js` from
`source/server`. Tests use a temporary database through the existing test helper.
`MONGODB_URI_TEST` can supply a MongoDB server; a unique test database is created
and removed, without modifying the application's database.
