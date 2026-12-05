import test from 'node:test';
import assert from 'node:assert/strict';
import {relevance} from '../src/search-ranking.js';
test('search titles prefer normalized exact matches, prefix, substring, then partial matches',()=>{
  const query='三体';
  const titles=['星际','体坛','电影三体全集','三体 第二季','三 体'];
  assert.deepEqual(titles.sort((a,b)=>relevance(b,query)-relevance(a,query)),['三 体','三体 第二季','电影三体全集','体坛','星际']);
  assert.equal(relevance('Ａ B！','ab'),4);
  assert.equal(relevance('',query),0);
  assert.equal(relevance('title',''),0);
});
