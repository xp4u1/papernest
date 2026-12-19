# ADR-0025: Spoiler hiding in the client

**Status:** Accepted

## Topic

How reviews marked as containing spoilers are hidden from users who opted out of seeing them.

## Decision to make

Choose where the spoiler decision is made (server or client), whether the content is removed or only covered, and how the reveal works.

## Options

1. The server sends the full review content; the client blurs it under an overlay when the user's `hideSpoilers` setting and the review's `hasSpoiler` flag are both set; a click reveals it for the current page view (current approach, `SpoilerOverlay`).
2. The server omits the content of spoiler reviews for opted-out users.
3. The client hides the content with CSS only and no overlay.
4. Spoiler reviews are never shown.

## Decision

Option 1. The setting `user.hide_spoilers` is stored per user and changed with `updateHideSpoilers`. The review page computes `hideThisSpoiler` on the server and passes it as `active` to `SpoilerOverlay`. The overlay blurs the post and shows a button; the reveal state lives in React state, so it is lost on reload.

## Why

- The setting is a personal preference, not an access control; the content can stay on the page for the reader who chooses to reveal it.
- Keeping the content on the server keeps the same page and comment thread for everyone.
- A blur overlay is a clear signal and reversible without a request.

## Consequences

- The spoiler text is still in the HTML and can be read by anyone who inspects the page or the network response. This is not a security boundary, and it must not be described as one.
- The reveal is not remembered. A user who wants spoilers visible must click again after every page load.
- The check is done on the server, but the blur is applied by the client; the overlay must always be wrapped around the post on the review page.
- The same pattern works for other content flags later, but the rule that hidden content is not secret must be restated each time.
