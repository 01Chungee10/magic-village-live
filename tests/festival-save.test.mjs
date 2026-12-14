import test, {beforeEach, after} from 'node:test';
import assert from 'node:assert/strict';
import {loadBook, saveBook, keyFor, newJourney, reviveRun} from '../festival/save.js';

const oldStorage = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
const data = new Map();
const storage = {
  getItem: key => data.get(key) ?? null,
  setItem: (key,value) => data.set(key,value)
};
beforeEach(() => {
  data.clear();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage});
});
after(() => {
  if (oldStorage) Object.defineProperty(globalThis,'localStorage', oldStorage);
  else delete globalThis.localStorage;
});
const run = () => ({
  session:'festival-23', pick:new Set([3,0]), seq:[2,4,4,6], tries:2,
  hinted:true, solved:false, water:2, light:1, variant:1, order:[1,0,3,2],
  day:20801, shownAt:Date.parse('2026-12-14T15:00:00.000Z'),
  msg:'꽃 두 송이를 비교해 봐.', tone:'hint', evidence:[1,3], predicted:2
});

test('Three independent journeys, two profiles, no writes until explicit save', () => {
  const a=loadBook('se'), b=loadBook('tae');
  assert.equal(a.grade,0);
  assert.equal(b.grade,2);
  assert.equal(a.journeys.length,3);
  assert.equal(data.size,0);
  a.journeys[0].done.push(1);
  assert.deepEqual(a.journeys[1],newJourney());
  assert.deepEqual(b.journeys[0],newJourney());
  assert.throws(()=>saveBook('tae',a), TypeError);
  assert.throws(()=>loadBook('__proto__'), TypeError);
  assert.ok(saveBook('se',a));
  assert.deepEqual(loadBook('tae'),b);
  data.set(keyFor('tae'),data.get(keyFor('se')));
  assert.deepEqual(loadBook('tae'),b);
});

test('Keep the exact answer, card order, help, review schedule, completed flags and display after reload', () => {
  const a=loadBook('se');
  a.grade=1;
  Object.assign(a.journeys[1],{
    done:[0,2,4], flags:[2,2,0,0,2,2], lights:[2,3,5], ending:1, bloom:3,
    gallery:[[0,0,1,1,2,3]], runs:{0:run(),1:{...run(),solved:true,tone:'ok'}},
    reviews:{2:{day:19999,due:20002,level:2,variant:1,solo:true}}
  });
  assert.ok(saveBook('se',a));
  assert.deepEqual(JSON.parse(data.get(keyFor('se'))).journeys[1].runs[0].pick,[3,0]);
  const b=loadBook('se');
  assert.deepEqual(b,a);
  b.journeys[1].runs[0].pick.clear();
  b.journeys[1].gallery[0][0]=3;
  assert.deepEqual(loadBook('se'),a);
});

test('Missing optional fields do not lose old runs. KST day changes at local midnight', () => {
  const shownAt=Date.parse('2026-12-14T15:00:00Z');
  const current=reviveRun({session:'a',shownAt,pick:[0],seq:[3,1]});
  const before=reviveRun({session:'a',shownAt:shownAt-1});
  assert.equal(current.day,before.day+1);
  assert.deepEqual(current.pick,new Set([0]));
  assert.deepEqual(current.seq,[3,1]);
  assert.equal(current.hinted,false);
  assert.equal(current.solved,false);
  assert.equal(current.tries,0);
  assert.deepEqual(before.pick,new Set());
  assert.equal(reviveRun({session:''}),null);
  assert.equal(reviveRun({pick:[],seq:[]}),null);
});

test('Reject malformed runs and sanitize each valid journey independently', () => {
  for(const bad of [
    {pick:0},{pick:[-1]},{pick:[1,1]},{pick:['2']},{pick:[6]},
    {seq:{}},{seq:[1.5]},{seq:[0,0,0,1,1,1]},{seq:[7]},
    {order:[1,1]},{evidence:[4]},{solved:'false'}, {hinted:1},
    JSON.parse('{"__proto__":{"tainted":true}}')
  ]) assert.equal(reviveRun({...run(),...bad}),null);
  const valid=run();
  const badJourney={
    done:[1,-3,1,2,7], flags:[1,3], lights:[0], ending:9,bloom:10,
    runs:{1:valid,2:{...valid,seq:[9]},7:valid},
    reviews:{0:{day:-1},1:{day:1,due:4},9:{day:2,due:3}},
    gallery:Array.from({length:10},(_,n)=>Array(6).fill(n%4))
  };
  data.set(keyFor('tae'),JSON.stringify({v:1,grade:5,journeys:[badJourney]},(_,v)=>v instanceof Set?[...v]:v));
  const a=loadBook('tae'), j=a.journeys[0];
  assert.equal(a.grade,2);
  assert.deepEqual(j.done,[1,2]);
  assert.deepEqual(j.flags,[]);
  assert.deepEqual(j.lights,[]);
  assert.deepEqual(j.runs,{1:valid});
  assert.deepEqual(j.reviews,{1:{day:1,due:4,level:0,variant:0,solo:false}});
  assert.deepEqual(j.gallery,badJourney.gallery.slice(-8));
  assert.equal(j.ending,0);
  assert.equal(j.bloom,0);
  assert.deepEqual(a.journeys[2],newJourney());
  assert.equal({}.tainted,undefined);
  for(const value of ['bad json','null','{"v":2,"journeys":[]}','{"v":1,"grade":0,"journeys":[],"constructor":0}']){
    data.set(keyFor('tae'),value);
    assert.equal(loadBook('tae').grade,2);
    assert.equal(data.get(keyFor('tae')),value);
  }
});

test('Storage denial and quota errors retain a private snapshot until a durable write succeeds', () => {
  const a=loadBook('se');
  assert.ok(saveBook('se',a));
  a.journeys[0].runs[3]=run();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('denied')}});
  assert.equal(saveBook('se',a),false);
  a.journeys[0].runs[3].tries=99;
  assert.equal(loadBook('se').journeys[0].runs[3].tries,2);
  assert.deepEqual(loadBook('tae').journeys[0],newJourney());
  const full={...storage,setItem(){throw Error('quota')}};
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:full});
  assert.equal(loadBook('se').journeys[0].runs[3].tries,2);
  assert.equal(saveBook('se',a),false);
  assert.equal(loadBook('se').journeys[0].runs[3].tries,99);
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage});
  assert.ok(saveBook('se',loadBook('se')));
  assert.deepEqual(loadBook('se'),a);
  data.delete(keyFor('se'));
  assert.deepEqual(loadBook('se').journeys[0],newJourney());
});
