// Written by hand after tools/skins/hands.py: the three sheets of every hand, loaded only when it is worn or shown.
import moonC from '../assets/hands/h_moon_c.webp'; import moonN from '../assets/hands/h_moon_n.webp'; import moonM from '../assets/hands/h_moon_m.webp';
import riftC from '../assets/hands/h_rift_c.webp'; import riftN from '../assets/hands/h_rift_n.webp'; import riftM from '../assets/hands/h_rift_m.webp';
import higanC from '../assets/hands/h_higan_c.webp'; import higanN from '../assets/hands/h_higan_n.webp'; import higanM from '../assets/hands/h_higan_m.webp';
import heldC from '../assets/hands/h_held_c.webp'; import heldN from '../assets/hands/h_held_n.webp'; import heldM from '../assets/hands/h_held_m.webp';
import plumeC from '../assets/hands/h_plume_c.webp'; import plumeN from '../assets/hands/h_plume_n.webp'; import plumeM from '../assets/hands/h_plume_m.webp';
import ovationC from '../assets/hands/h_ovation_c.webp'; import ovationN from '../assets/hands/h_ovation_n.webp'; import ovationM from '../assets/hands/h_ovation_m.webp';
import climbC from '../assets/hands/h_climb_c.webp'; import climbN from '../assets/hands/h_climb_n.webp'; import climbM from '../assets/hands/h_climb_m.webp';
import kickC from '../assets/hands/h_kick_c.webp'; import kickN from '../assets/hands/h_kick_n.webp'; import kickM from '../assets/hands/h_kick_m.webp';
import singC from '../assets/hands/h_sing_c.webp'; import singN from '../assets/hands/h_sing_n.webp'; import singM from '../assets/hands/h_sing_m.webp';
import bogC from '../assets/hands/h_bog_c.webp'; import bogN from '../assets/hands/h_bog_n.webp'; import bogM from '../assets/hands/h_bog_m.webp';
import biteC from '../assets/hands/h_bite_c.webp'; import biteN from '../assets/hands/h_bite_n.webp'; import biteM from '../assets/hands/h_bite_m.webp';
import charC from '../assets/hands/h_char_c.webp'; import charN from '../assets/hands/h_char_n.webp'; import charM from '../assets/hands/h_char_m.webp';
import clerkC from '../assets/hands/h_clerk_c.webp'; import clerkN from '../assets/hands/h_clerk_n.webp'; import clerkM from '../assets/hands/h_clerk_m.webp';
import tallowC from '../assets/hands/h_tallow_c.webp'; import tallowN from '../assets/hands/h_tallow_n.webp'; import tallowM from '../assets/hands/h_tallow_m.webp';
import fiveC from '../assets/hands/h_five_c.webp'; import fiveN from '../assets/hands/h_five_n.webp'; import fiveM from '../assets/hands/h_five_m.webp';
export const SHEETS = { moon: [moonC, moonN, moonM], rift: [riftC, riftN, riftM], higan: [higanC, higanN, higanM], held: [heldC, heldN, heldM], plume: [plumeC, plumeN, plumeM], ovation: [ovationC, ovationN, ovationM], climb: [climbC, climbN, climbM], kick: [kickC, kickN, kickM], sing: [singC, singN, singM], bog: [bogC, bogN, bogM], bite: [biteC, biteN, biteM], char: [charC, charN, charM], clerk: [clerkC, clerkN, clerkM], tallow: [tallowC, tallowN, tallowM], five: [fiveC, fiveN, fiveM] };
