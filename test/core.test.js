import test from 'node:test';
import assert from 'node:assert/strict';
import { wrap, wrapParagraphs, DEFAULT_OPTIONS } from '../src/index.js';

test('wraps a simple sentence at word boundaries', () => {
  const input = 'the quick brown fox jumps over the lazy dog';
  const result = wrap(input, { width: 20 });
  assert.equal(result, 'the quick brown fox\njumps over the lazy\ndog');
});

test('does not break a word that is longer than the width by default', () => {
  const input = 'supercalifragilisticexpialidocious';
  const result = wrap(input, { width: 10 });
  assert.equal(result, 'supercalifragilisticexpialidocious');
});

test('breaks long words when breakLongWords is true', () => {
  const input = 'abcdefghij';
  const result = wrap(input, { width: 4, breakLongWords: true });
  assert.equal(result, 'abcd\nefgh\nij');
});

test('preserves blank input lines', () => {
  const input = 'one\n\ntwo';
  const result = wrap(input, { width: 20 });
  assert.equal(result, 'one\n\ntwo');
});

test('applies the leading indent to every wrapped line', () => {
  const input = '    alpha beta gamma delta';
  const result = wrap(input, { width: 15 });
  assert.equal(result, '    alpha beta\n    gamma delta');
});

test('collapses interior whitespace runs to a single space', () => {
  const input = 'a\t\tb   c';
  const result = wrap(input, { width: 20 });
  assert.equal(result, 'a b c');
});

test('clamps a non-positive width to one', () => {
  const input = 'ab cd';
  const result = wrap(input, { width: 0 });
  assert.equal(result, 'ab\ncd');
});

test('uses the default width when options are omitted', () => {
  assert.equal(DEFAULT_OPTIONS.width, 80);
  const word = 'x'.repeat(81);
  const result = wrap(word);
  assert.equal(result, word);
});

test('rejects non-string input', () => {
  assert.throws(() => wrap(42), TypeError);
});

test('rejects a non-finite width', () => {
  assert.throws(() => wrap('hello', { width: Infinity }), TypeError);
});

test('wrapParagraphs joins wrapped paragraphs with a blank line', () => {
  const result = wrapParagraphs(['one two', 'three four'], { width: 20 });
  assert.equal(result, 'one two\n\nthree four');
});

test('wrapParagraphs preserves empty paragraphs', () => {
  const result = wrapParagraphs(['a', '', 'b'], { width: 20 });
  assert.equal(result, 'a\n\n\n\nb');
});

test('wrapParagraphs rejects non-array input', () => {
  assert.throws(() => wrapParagraphs('nope'), TypeError);
});
