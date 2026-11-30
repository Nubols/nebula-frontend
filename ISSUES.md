# Known issues

## Terminal sometimes duplicates lines after resizing

Status: open; reported on 30 November 2026. Root cause and affected terminal
surfaces have not yet been established.

Resizing a terminal sometimes displays duplicated lines. Investigate terminal
resize notifications, output replay and redraw handling. It is not yet known
whether this is only a rendering artifact or duplicated output delivery.
No fix or regression validation has been performed.

## Intermittent attachment upload stall on Windows Desktop

Status: open; root cause unconfirmed. Observed on 30 November 2026 with
Windows Desktop (WebView2) connected to the Agent in WSL Ubuntu.

Removing and pasting the same image again sometimes takes about 5.2 seconds.
Other uploads finish in roughly 53–65 ms. The upload succeeds, but the delay
keeps the attachment operation pending.

### Evidence

- DevTools attributes about 5.15–5.17 seconds to **Stalled** before sending the
  request. This also occurred on an upload's OPTIONS preflight.
- Once sent, the delayed request's server response started in about 1 ms.
- Attachment deletion completed in 7–19 ms.
- Controlled uploads of generated files, repeated URLs, different body types,
  and requests around the five-second keep-alive boundary did not reproduce
  the stall. Connection exhaustion has not been established.

### Code review

- `src/lib/api.ts` sends the File directly; the attachment timeout is 30 seconds,
  with no five-second retry or same-image deduplication.
- `src/components/chat/ChatInput.tsx` wraps pasted images in a new File, which
  changes identity without eagerly copying the underlying Blob bytes.
- Removing an image token starts background deletion; the remove button instead
  waits for deletion. This difference permits overlapping operations, but has
  not been shown to cause the network stall.
- The Agent's `src/http/http_server.cc` upload handler writes and syncs the file
  after receiving the request. Its DELETE and OPTIONS responses terminate
  correctly. Server file handling does not explain the observed pre-send delay.
- Streaming readers in `src/runtime/transport.ts` are cancelled and released.

### Next investigation

Compare an actual clipboard upload using its original File body with the same
upload using eagerly read Uint8Array bytes. Measure byte-read time separately
from fetch time. Correlate a slow occurrence with the request's DevTools timing
before changing transport or keep-alive settings. Do not log tokens or image
contents.

### Separate UI mitigation

The attachment loading row remains hidden for the first 250 ms. Fast operations
therefore avoid flashing the row; slower operations still display progress and
Cancel. Upload and send guards remain active immediately. This improves the
animation but does not fix the underlying stall.
