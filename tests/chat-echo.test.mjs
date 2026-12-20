import {test} from 'node:test';
import assert from 'node:assert/strict';
import {echoReply,selected} from '../supabase/functions/talk-chat/echo.mjs';
import {meaning} from '../supabase/functions/talk-chat/meaning.mjs';
const turn={line:'The marmot brought a xylophone. What else can it play?',example:'A banjo!',art:'a marmot holding a xylophone'};
test('a new word from the picture can be referenced without sending a transcript',()=>{
 for(const [text,keyword] of [['The marmot!','marmot'],['Xylophone.','xylophone'],['I want a banjo, Flibbertigibbet!','banjo']]){
  const r=echoReply(text,meaning(text),turn);
  assert.ok(!JSON.stringify(r).includes('Flibbertigibbet'));
  assert.ok(selected(turn,r.picks).includes(keyword));
  assert(r.picks.every(Number.isInteger));
 }
});
test('invented positions and personal details are discarded',()=>{
 for(const p of [[],null,{},['0'],[1,2,3,4],[-1],[1,1],[0.6],[999999]])assert.equal(selected(turn,p),null);
 for(const text of ['My name is Marmot','I live in Marmot.','marmot을 좋아해','Xylophone 12345']){
  assert.equal(echoReply(text,meaning(text),turn).picks,undefined);
 }
});
