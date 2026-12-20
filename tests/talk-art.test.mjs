import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sceneArt} from '../talk/art.js';
import {scenes} from '../supabase/functions/talk-turn/lessons.mjs';

test('each choice changes a visible prop in its role-play',()=>{
 for(const [scene,story] of Object.entries(scenes)){
  for(const q of story.steps){
   const drawings=q.answers.map(a=>sceneArt(scene,[{q,a}]).replaceAll(/prop\d+-/g,'prop-'));
   assert.equal(new Set(drawings).size,q.answers.length,q.id);
  }
 }
});

test('inline props have local paint references and cannot echo learner text',()=>{
 const allIds=new Set();
 for(const key of [...Object.keys(scenes),...Object.keys(scenes)]){
  const svg=sceneArt(key,[{q:{id:'color'},a:{ko:'<script>alert(1)</script>'}}]);
  assert.match(svg,/^<svg .*class="scene-art".*viewBox="0 0 200 200"/);
  assert.doesNotMatch(svg,/<script|alert\(|<image|<style|style=|href=|undefined|NaN/);
  const own=new Set();
  for(const [,id] of svg.matchAll(/id="([^"]+)"/g)){
   assert.equal(allIds.has(id),false);
   own.add(id);allIds.add(id);
  }
  for(const [,id] of svg.matchAll(/url\(#([^)]+)\)/g))assert.ok(own.has(id));
 }
 assert.equal(sceneArt('__proto__'),'');
});
