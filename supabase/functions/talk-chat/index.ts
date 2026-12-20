// Authorization is by the private pairing verifier, shared with talk-turn.
import {chatHandler} from './handler.mjs';
Deno.serve(chatHandler({
 url:Deno.env.get('SUPABASE_URL'),serviceKey:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
 key:Deno.env.get('TALK_OPENAI_API_KEY'),secret:Deno.env.get('TALK_STORY_SIGNING_KEY')
}));
