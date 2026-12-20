import {listenHandler} from './handler.mjs';
Deno.serve(listenHandler({
 url:Deno.env.get('SUPABASE_URL'),
 serviceKey:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
 key:Deno.env.get('TALK_OPENAI_API_KEY'),
 verifiedProject:Deno.env.get('TALK_ZDR_PROJECT')
}));
