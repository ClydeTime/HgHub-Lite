import {sha256,sha512} from '@noble/hashes/sha2.js';
import {sha1,md5} from '@noble/hashes/legacy.js';
import {hmac} from '@noble/hashes/hmac.js';
import {parseDocument} from 'htmlparser2';
import {selectAll,selectOne} from 'css-select';
import {textContent,getInnerHTML,getOuterHTML} from 'domutils';
const bytes=x=>typeof x==='string'?new TextEncoder().encode(x):x;
const hashes={sha256,sha512,sha1,md5};
const hash=name=>{if(!hashes[name])throw Error('不支持摘要算法：'+name);return hashes[name];};
export const cryptoAPI={digest:(name,data)=>hash(name)(bytes(data)),hmac:(name,key,data)=>hmac(hash(name),bytes(key),bytes(data)),randomBytes:n=>{if(!Number.isInteger(n)||n<0||n>65536)throw Error('随机字节长度无效');return crypto.getRandomValues(new Uint8Array(n));},randomUUID:()=>crypto.randomUUID()};
export const codecAPI={utf8Encode:bytes,utf8Decode:x=>new TextDecoder().decode(x),decodeText:(x,charset)=>new TextDecoder(charset,{fatal:true}).decode(x),hexEncode:x=>Array.from(bytes(x),v=>v.toString(16).padStart(2,'0')).join(''),hexDecode:s=>{if(!/^(?:[a-f\d]{2})*$/i.test(s))throw Error('无效十六进制');return Uint8Array.from(s.match(/../g)||[],x=>parseInt(x,16));},base64Encode:(x,o={})=>{let s=btoa(Array.from(bytes(x),v=>String.fromCharCode(v)).join(''));if(o.urlSafe)s=s.replace(/\+/g,'-').replace(/\//g,'_');if(o.pad===false)s=s.replace(/=+$/,'');return s;},base64Decode:s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))};
const compact=s=>s.replace(/\s+/g,' ').trim();
function wrap(node){if(!node)return null;return {tag:node.type==='root'?'#document':node.name,select:s=>selectAll(s,node.children||[]).map(wrap),first:s=>wrap(selectOne(s,node.children||[])),text:()=>compact(textContent(node)),ownText:()=>compact((node.children||[]).filter(n=>n.type==='text').map(n=>n.data).join('')),attr:n=>node.attribs?.[n]??null,attrs:()=>({...node.attribs}),html:()=>getInnerHTML(node),outerHtml:()=>getOuterHTML(node),parent:()=>wrap(node.parent),children:()=>(node.children||[]).filter(n=>n.name).map(wrap)};}
export const htmlAPI={parse:s=>{if(new TextEncoder().encode(s).length>8388608)throw Error('HTML 超过 8 MiB');return wrap(parseDocument(s));}};
