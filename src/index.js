/**
 * Public entry point for word-wrap-tools.
 *
 * The implementation lives in core.js so that internal helpers can be tested
 * without exposing them as part of the public API. Re-exporting here keeps a
 * single, stable surface for consumers.
 */
export { wrap, wrapParagraphs, DEFAULT_OPTIONS } from './core.js';
