// Deploy with --no-verify-jwt. The project uses a private family pairing
// verifier. A browser publishable key alone cannot authorize a paid turn.
import {createHandler} from './handler.mjs';
import {plan} from './lessons.mjs';

Deno.serve(createHandler({
  plan,
  url:Deno.env.get('SUPABASE_URL'),
  serviceKey:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
  key:Deno.env.get('TALK_OPENAI_API_KEY'),
  model:Deno.env.get('TALK_MODEL')||undefined
}));
