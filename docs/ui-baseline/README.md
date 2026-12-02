# Nubols frontend UI baseline

These references mount the real runtime workspace against its deterministic,
backend-free development transport. The committed images are historical design
references, not evidence that the current build matches them. Recapture relevant
states when reviewing visual changes.

## Start the preview server

From the repository root:

```sh
bun run dev -- --host 127.0.0.1 --port 4191
```

Wait until `http://localhost:4191/` responds before capturing references.

## Preview URLs

| State | URL |
| --- | --- |
| Default workspace | `http://localhost:4191/?preview=workspace` |
| Populated session | `http://localhost:4191/?preview=session` |
| Empty workspace | `http://localhost:4191/?preview=empty` |
| Runtime unavailable | `http://localhost:4191/?preview=unavailable` |
| Agents | `http://localhost:4191/?preview=agents` |
| Capabilities | `http://localhost:4191/?preview=capabilities` |
| Settings | `http://localhost:4191/?preview=settings` |
| Delete dialog | `http://localhost:4191/?preview=dialog` |

## Capture specification

- Capture each URL at widths `375`, `768`, `1024`, `1280`, and `1440` px.
- Keep the viewport height at `900` px.
- Capture the viewport, not the full page.
- Wait `1400` ms after navigation before capture.
- Save as JPEG using `<preview>-<width>.jpg`, for example
  `session-1280.jpg`.
- Confirm the rendered body is non-empty before saving the image.

This produces 40 references: eight states at five widths.
