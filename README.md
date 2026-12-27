# Gills (`@fungi.computer/gills`)

Gills are small views of an App, such as an inbox, shared by the browser desktop
and the terminal. They are lists of rows, each with text and an optional
picture, or a full App frame on the desktop.

```mermaid
flowchart LR
  App[App backend] -->|declares a Gill| Gills[Gills package]
  Host[Browser or terminal host] -->|bounded request| Gills
  Gills -->|row page| Host
  Host -->|authenticated fetch| App
```

## Quick start

Install it:

```sh
npm install @fungi.computer/gills
```

Decode a row page and the selectors a caller may send:

```ts
import * as Schema from "effect/Schema";
import { rowPageSchemaV1, gillRequestSchema } from "@fungi.computer/gills";

const rows = Schema.decodeUnknownSync(rowPageSchemaV1)([
  { id: "session-a", title: "Review the draft", tone: "attention" },
]);
const request = Schema.decodeUnknownSync(gillRequestSchema, {
  onExcessProperty: "error",
})({ viewId: "inbox" });
console.log(rows[0]?.title, request.viewId);
```

## Common tasks

### Decode a page of rows

`rowPageSchemaV1` checks the rows an App sends. See the Quick start.

### Check a request

`gillRequestSchema` rejects selectors a caller may not send. See the Quick
start.

### Show times the same way everywhere

See Shared row time copy.

### Know the limits

See Limits and errors.

## Reference

### Overview

Gills defines compact App views: plain-text rows shared by browser and terminal
hosts, or an App-owned surface for a desktop frame. It owns their declarations
and the row request, response and authenticated-fetch contracts. Your host owns
admission, navigation and frame mounting.

## Install or set up

```sh
npm install @fungi.computer/gills effect@4.0.2
```

Gills is ESM. Effect is its only runtime dependency. All exports are available
from `@fungi.computer/gills` in Node, browsers and Workers.

## Core concepts

- A **declaration** explicitly selects `view: "rows"` or `view: "surface"`. Rows
  record the App-local identity, source read method, optional placement
  parameters, change feed and desktop sizes. A surface records only its
  identity, title and required desktop sizes: it has no read source, parameters
  or watch. Agar generates both variants; Puffball includes them in the Release
  digest. A new declaration without a view is refused. Only decoding an
  already-stored Release, whose bytes cannot change, reads a missing view as
  `rows` (`appStoredGillSchema`).
- A **surface** uses the App's ordinary frame and authority. Its Gill identity
  travels through the existing navigate params as `{ key: "gill", value: id }`,
  not through a row request.
- A **request** contains a view ID, placement parameters and optional source
  cursor. The host admits the method and Computer before invoking the App.
- A **response** is an empty page, a full page of text rows, or an error. A
  request with `options: <parameter key>` returns a choice page instead.
  `decodeDeclaredGillResponse` rejects another view's identity.
- An empty response may carry `emptyText` (one App-worded line, 1 to 120
  characters, such as "Talk to an Agent: ask for a tiny game.") and
  `action: { kind: "open" }`. The host shows the line with an "Open {App}"
  button; `action` is what keeps the button when the App supplies its own text.
  With neither, the widget says "Nothing here yet." with the button.
- A row may carry `media`: a format (`fungi:image`, `fungi:video` or
  `fungi:audio`), an image's Computer file path, and the play length of a clip.
  It is never a URL. The host reads the image under the App's own file grant,
  always as a small re-encode (`gillThumbnailQuery`) and through
  `readGillThumbnail`, which holds at most `gillThumbnailByteLimit` (1 MiB). A
  video or audio file is never downloaded for a widget. `createGillClient` sends
  the `Fungi-Gill-Media` header, and hosts use `gillReplyForCaller` so that only
  a caller that sends it receives `media`; older strict decoders keep working.
- A **row** carries display text and optional navigation parameters. The host
  opens the Gill's own App; that App interprets the parameters. Rows cannot name
  a different App, a URL, or a Session-specific target. Navigation values retain
  up to 4,096 characters, including a Computer file path; display shortening
  never changes navigation values.
- Optional `row.status` carries the App's plain label and semantic tone for a
  compact status indicator. The App maps its state; the host does not infer it.
- An error can offer `recovery: { kind: "configure", param: "computer" }` or
  `recovery: { kind: "open" }`. Configure must name a declared parameter and
  opens that placement's existing picker. Open uses the host's launcher for the
  same App. Neither form contains an App ID, URL or command. App names and icons
  remain host directory presentation, outside this wire.

## API reference

See the [generated API](docs/api/index.md) for the schemas, inferred types and
`createGillClient`.

## Examples

`createGillClient({ endpoint, fetch, declaration })` sends bounded selectors
with PUT and decodes the result. Supply an authenticated `fetch` pinned to the
selected App and Release. An optional `decodeRefusal(raw, declaration)` handles
recognized HTTP 503 bodies using the host's own decoder. Unrecognized refusals
throw; the client does not choose host policy.

Agar's App execution refusal decoder remains in `@fungi.computer/agar/gills`.
App producers and renderers import the shared contract directly from this
package.

## Limits and errors

Pages contain at most 200 rows. Row labels allow 4,096 characters, identities
513 and details 1,024. A navigation intent has at most 16 parameters, with
64-character keys and 4,096-character values. Requests bound cursors to 1,024
characters and placement context to four keys with 256-character values.
Declarations offer up to four unique parameters of kind Computer, repository or
branch, and unique desktop sizes from S, M and L. An optional watch names an
existing storage marker or binding change feed. Resource envelopes and row
actions are not part of the contract.

Decoders reject invalid wire values. Row output is text data, never executable
UI; surface declarations do not carry UI code either. Loading is host state. The
row client throws on HTTP errors unless the injected host decoder recognizes the
refusal.

## Contribute and license

Run `pnpm build`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm docs` and
`pnpm stranger` in this package. Regenerate API docs with `pnpm docs:write`.
Licensed under [MIT](LICENSE).

### Shared row time copy

`relativeTime` from `@fungi.computer/gills/presentation` formats a reported
millisecond timestamp using the Apps' existing English relative-time copy, and
`playLength` formats a clip's seconds as `0:12`. This pure entry does not load
the Gill decoder. Source methods keep their timestamps unchanged; a projection
only formats timestamps its source returns.
