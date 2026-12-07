# word-wrap-tools

Wrap text to a character width while respecting word boundaries, for email and terminal display.

```js
import { wrap, wrapParagraphs } from './src/index.js';

wrap('the quick brown fox jumps over the lazy dog', { width: 20 });
// 'the quick brown fox\njumps over the lazy\ndog'

wrapParagraphs(['first paragraph here', 'second paragraph here'], { width: 12 });
// 'first\nparagraph\nhere\n\nsecond\nparagraph\nhere'
```

## Why this exists

Most `wrap` helpers either split on a fixed column (destroying words) or try to
be clever about hanging indents and bullet markers. This library takes one clear
position: leading whitespace on an input line is an indent, every produced line
from that input line gets that indent, and interior whitespace collapses to a
single space. That is enough for quoted email replies and simple terminal output
without a configuration matrix.

The trade-off is that a word longer than the requested width is left intact by
default. Splitting a URL or an identifier mid-token makes it unusable, so the
output can exceed the width in that one case. Set `breakLongWords: true` if you
need a hard limit and can accept broken tokens.

## API

### `wrap(text, options?)`

Returns a new string. `text` must be a string. Options:

- `width` (number, default `80`): positive integer; values below 1 are clamped to 1.
- `breakLongWords` (boolean, default `false`): when true, a word wider than the
  available space is split across lines.

Blank input lines are preserved. A line of only whitespace becomes a blank line.

### `wrapParagraphs(paragraphs, options?)`

Takes an array of strings, wraps each with `wrap`, and joins them with a blank
line (`\n\n`). Empty strings are preserved, so `['a', '', 'b']` yields a double
blank line between `a` and `b`.

### `DEFAULT_OPTIONS`

A frozen object with the default values: `{ width: 80, breakLongWords: false }`.

## The awkward edge

A single word longer than `width` is not broken unless you pass
`breakLongWords: true`. This is deliberate, and it means `wrap` can return lines
longer than `width`. If you need a guaranteed maximum line length, enable
`breakLongWords` and accept that long tokens will be split.

## Design notes

The window stores values eagerly rather than keeping running aggregates. Running
sums drift with floating point over long streams, and recomputing from a small
buffer is cheap enough that the drift is not worth the speed.

