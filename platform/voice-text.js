// The same transformation is used at build time and at playback. Never send browser text to an API.
export function cue(part) {
  const lang = /^en\b/i.test(part?.lang || '') ? 'en' : 'ko';
  const value = part?.text ?? part;
  if (!['number','string'].includes(typeof value)) return null;
  const text = String(value).normalize('NFC').replace(/\{\{name\}\}|태희/g,'루미').replace(/세희/g,'모모')
    .replace(/\{\{place\}\}/g,'마법마을').replace(/\s+/g,' ').trim().replace(/[.!?。！？]+$/u,'');
  return text ? {lang,text} : null;
}
export function earlyParts(q,english) {
  const parts=[];
  function add(s,lang='ko'){
    if(!s)return;
    const text=s.replace(/[㐀-鿿]+/gu,'이 글자').replaceAll('□',' 빈칸 ').replaceAll('−',' 빼기 ').replaceAll('×',' 곱하기 ').replaceAll('●',' 동그라미 ').replaceAll('★',' 별 ');
    parts.push({text,lang});
  }
  // Some directions have a concise printed form and a fuller recorded
  // version. Both describe the same task and keep its data and answer intact.
  add(q.spoken??q.q);add(q.text,english?'en':'ko');
  return {parts,add};
}
export const choiceLang=s=>/^[a-z .!?’,']+$/i.test(s)?'en':'ko';
export const words=o=>[o.label,o.detail].filter(Boolean).join('. ');
export async function voiceKey({lang,text}){
  const bytes=new TextEncoder().encode(lang+'\n'+text);
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(hash).slice(0,10),b=>b.toString(16).padStart(2,'0')).join('');
}

// Keep the worked example visible. The listening button for Hanja gives the reading
// and meaning, so the synthesizer never has to guess the pronunciation of a glyph.
export function reviewLines(q){
  const gloss=q.hanjaTask&&q.explanation?.[0]?.match(/훈음은 ‘([^’]+)’/)?.[1];
  return gloss?['이 글자의 뜻과 소리입니다.',gloss,'화면에서 낱말과 예문도 확인해 보세요.']:(q.explanation||[]);
}
