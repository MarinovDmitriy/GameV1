import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWallet, saveWallet, redeemUpdatePromo, UPDATE_COMPENSATION, WALLET_KEY } from '../../src/progression/wallet.js';
import { exportAll, importAll } from '../../src/progression/profile.js';
const store = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k,v) => m.set(k,v), removeItem: k => m.delete(k) }; };
test('compensation is 260 boss coins, once, surviving reload and backup', () => {
  const st = store(), w = loadWallet(st); w.coins = 8; w.souls = 24;
  assert.deepEqual(redeemUpdatePromo(st,w,' invitation260 '),{status:'ok', coins:260});
  assert.equal(UPDATE_COMPENSATION,260); assert.equal(w.coins,268); assert.equal(w.souls,24);
  assert.equal(redeemUpdatePromo(st,w,'INVITATION260').status,'used');
  const restored = store(); assert.ok(importAll(restored,exportAll(st)));
  const b = loadWallet(restored); assert.equal(b.coins,268); assert.equal(redeemUpdatePromo(restored,b,'INVITATION260').status,'used');
});
test('unknown codes and inherited object properties never pay', () => {
  const st = store(), w = loadWallet(st);
  for (const code of ['unknown','constructor','__proto__',null,42]) assert.equal(redeemUpdatePromo(st,w,code).status,'invalid');
  assert.equal(w.coins,0); assert.equal(st.getItem(WALLET_KEY),null);
});
test('failed save does not award or consume the code', () => {
  const st = store(), w = loadWallet(st), fail = {...st,setItem(){throw Error('quota')}};
  assert.equal(redeemUpdatePromo(fail,w,'INVITATION260').status,'save-failed');
  assert.equal(w.coins,0); assert.deepEqual(w.redeemedPromos,[]);
  assert.equal(redeemUpdatePromo(st,w,'INVITATION260').status,'ok');
});
test('old wallets migrate and malformed claims are sanitized', () => {
  const st = store(); st.setItem(WALLET_KEY,JSON.stringify({coins:5,redeemedPromos:[null,'INVITATION260','INVITATION260','<b>']}));
  const w=loadWallet(st); assert.deepEqual(w.redeemedPromos,['INVITATION260']); assert.equal(redeemUpdatePromo(st,w,'INVITATION260').status,'used'); assert.equal(w.coins,5);
});
test('stale open wallet cannot claim the same code twice', () => {
  const st=store(), a=loadWallet(st), b=loadWallet(st);
  assert.equal(redeemUpdatePromo(st,a,'INVITATION260').status,'ok');
  assert.equal(redeemUpdatePromo(st,b,'INVITATION260').status,'used'); assert.equal(loadWallet(st).coins,260);
});
test('the second code pays 600, once, and does not touch the first', () => {
  const st = store(), w = loadWallet(st); assert.deepEqual(redeemUpdatePromo(st, w, 'afteryou600'), { status: 'ok', coins: 600 }); assert.equal(redeemUpdatePromo(st, w, 'AFTERYOU600').status, 'used');
  assert.equal(redeemUpdatePromo(st, w, 'INVITATION260').status, 'ok'); assert.equal(loadWallet(st).coins, 860);
});
test('the third code pays souls and coins, once', () => {
  const st = store(), w = loadWallet(st), had = w.souls; assert.deepEqual(redeemUpdatePromo(st, w, 'heartinhand'), { status: 'ok', coins: 260, souls: 25000 }); assert.equal(redeemUpdatePromo(st, w, 'HEARTINHAND').status, 'used'); const l = loadWallet(st); assert.equal(l.souls, had + 25000); assert.equal(l.coins, 260);
});
