// The Condemned that are not worn over the flying sword but stand in its place. body in progression/skins.js names one of these.
import { loadMoon, moonReady, makeMoon, makeLotus } from './vmMoon.js';
import { loadRift, riftReady, makeRift, makeSplinter } from './vmRift.js';
/** load() → a promise; ready(); make(env, { few }) → { root, loose, update, fresh, dispose }; charm(env, { few }) → what floats over the forefinger of whoever carries the sword. */
export const BODY = { moon: { load: loadMoon, ready: moonReady, make: makeMoon, charm: makeLotus }, rift: { load: loadRift, ready: riftReady, make: makeRift, charm: makeSplinter } };
