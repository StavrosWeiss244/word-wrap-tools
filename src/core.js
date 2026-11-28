/**
 * Word wrapping that respects word boundaries.
 *
 * Design decision: a word longer than the requested width is placed on its own
 * line and is never broken. This is the behaviour people expect from email and
 * terminal formatters, where splitting a long URL or identifier would make it
 * unusable. The trade-off is that the output can exceed the requested width;
 * callers that need a hard limit should pre-process their input.
 *
 * Whitespace handling decision: leading whitespace on each input line is
 * preserved as an indent, and that indent is applied to every wrapped output
 * line. Interior runs of whitespace collapse to a single space. This gives
 * predictable results for bulleted lists and quoted replies without trying to
 * be clever about hanging indents.
 */

/**
 * Default wrapping options.
 *
 * `width` must be a positive integer. Values below 1 are clamped to 1 so that
 * a caller passing 0 or a negative number gets a usable (if narrow) result
 * instead of an infinite loop.
 */
export const DEFAULT_OPTIONS = Object.freeze({
  width: 80,
  breakLongWords: false,
});

/**
 * Normalise the options object into a plain structure with validated values.
 * Kept private so the public API only ever sees documented behaviour.
 */
function normaliseOptions(options) {
  const opts = options ?? {};
  let width = opts.width ?? DEFAULT_OPTIONS.width;
  if (typeof width !== 'number' || !Number.isFinite(width)) {
    throw new TypeError('width must be a finite number');
  }
  width = Math.floor(width);
  if (width < 1) {
    width = 1;
  }
  const breakLongWords = Boolean(opts.breakLongWords ?? DEFAULT_OPTIONS.breakLongWords);
  return { width, breakLongWords };
}

/**
 * Split a single logical line into words and the indent that preceded them.
 *
 * We treat any run of spaces and tabs at the start of the line as an indent.
 * Everything else is tokenised on runs of whitespace. This means a line of
 * only whitespace becomes an empty word list with an indent, which callers
 * should render as a blank line.
 */
function splitLine(line) {
  const match = /^[ \t]*/.exec(line);
  const indent = match ? match[0] : '';
  const rest = line.slice(indent.length);
  const words = rest.length === 0 ? [] : rest.split(/[ \t]+/);
  return { indent, words };
}

/**
 * Hard-break a word that is longer than the available width.
 *
 * Only used when `breakLongWords` is true. The first chunk fills the current
 * line; subsequent chunks fill full-width lines. A zero or negative available
 * width cannot make progress, so we fall back to placing the whole word on its
 * own line rather than looping forever.
 */
function breakWord(word, available, width, lines) {
  if (available <= 0) {
    lines.push(word);
    return;
  }
  let rest = word;
  let first = true;
  while (rest.length > 0) {
    const limit = first ? available : width;
    if (rest.length <= limit) {
      lines.push(rest);
      rest = '';
    } else {
      lines.push(rest.slice(0, limit));
      rest = rest.slice(limit);
    }
    first = false;
  }
}

/**
 * Wrap a single line of text, given the indent that should prefix every
 * produced line.
 */
function wrapLine(line, indent, options, out) {
  const { width, breakLongWords } = options;
  const { words } = splitLine(line);

  if (words.length === 0) {
    out.push(indent.replace(/[ \t]+$/, ''));
    return;
  }

  const prefix = indent;
  const prefixWidth = prefix.length;
  let current = prefix;
  let currentWidth = prefixWidth;
  let hasWord = false;

  for (const word of words) {
    const separator = hasWord ? 1 : 0;
    const projected = currentWidth + separator + word.length;

    if (projected <= width) {
      if (hasWord) {
        current += ' ' + word;
        currentWidth += 1 + word.length;
      } else {
        current += word;
        currentWidth += word.length;
      }
      hasWord = true;
      continue;
    }

    // The word does not fit on the current line.
    if (!hasWord) {
      // Nothing on this line yet: the word alone exceeds the width.
      if (breakLongWords) {
        const available = width - prefixWidth;
        const before = out.length;
        breakWord(word, available, width, out);
        // Prefix every chunk we just emitted.
        for (let i = before; i < out.length; i += 1) {
          out[i] = prefix + out[i];
        }
        current = prefix;
        currentWidth = prefixWidth;
        hasWord = false;
      } else {
        out.push(prefix + word);
        current = prefix;
        currentWidth = prefixWidth;
        hasWord = false;
      }
      continue;
    }

    // Flush the current line and start a new one with this word.
    out.push(current);
    current = prefix;
    currentWidth = prefixWidth;
    hasWord = false;

    if (word.length + prefixWidth > width && breakLongWords) {
      const available = width - prefixWidth;
      const before = out.length;
      breakWord(word, available, width, out);
      for (let i = before; i < out.length; i += 1) {
        out[i] = prefix + out[i];
      }
    } else {
      current += word;
      currentWidth += word.length;
      hasWord = true;
    }
  }

  if (hasWord) {
    out.push(current);
  } else if (current.length > 0 && current !== prefix) {
    out.push(current);
  }
}

/**
 * Wrap `text` to a character width, respecting word boundaries.
 *
 * Blank input lines are preserved as blank output lines. Leading whitespace on
 * an input line becomes the indent for every output line produced from it.
 *
 * @param {string} text
 * @param {{width?: number, breakLongWords?: boolean}} [options]
 * @returns {string}
 */
export function wrap(text, options) {
  if (typeof text !== 'string') {
    throw new TypeError('text must be a string');
  }
  const opts = normaliseOptions(options);
  const lines = text.split('\n');
  const out = [];

  for (const line of lines) {
    const { indent } = splitLine(line);
    wrapLine(line, indent, opts, out);
  }

  return out.join('\n');
}

/**
 * Wrap an array of paragraphs, joining the results with blank lines.
 *
 * This is a convenience for callers that already have text split into
 * paragraphs and do not want to reason about newline placement themselves.
 * Empty paragraphs are preserved so that deliberate spacing survives.
 *
 * @param {string[]} paragraphs
 * @param {{width?: number, breakLongWords?: boolean}} [options]
 * @returns {string}
 */
export function wrapParagraphs(paragraphs, options) {
  if (!Array.isArray(paragraphs)) {
    throw new TypeError('paragraphs must be an array');
  }
  return paragraphs.map((p) => wrap(String(p), options)).join('\n\n');
}
