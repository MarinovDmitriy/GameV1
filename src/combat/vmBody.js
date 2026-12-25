// The Condemned that are not worn over the flying sword but stand in its place. body in progression/skins.js names one of these.
import { loadMoon, moonReady, makeMoon, makeLotus } from './vmMoon.js';
import { loadWound, woundReady, makeWound, makeNeedle } from './vmWound.js';
/** load() → a promise; ready(); make(env, { few }) → { root, loose, update, fresh, dispose }; charm(env, { few }) → what floats over the forefinger of whoever carries the sword. */
export const BODY = { moon: { load: loadMoon, ready: moonReady, make: makeMoon, charm: makeLotus }, wound: { load: loadWound, ready: woundReady, make: makeWound, charm: makeNeedle } };
