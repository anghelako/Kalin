import { createClient } from 'npm:@supabase/supabase-js@2.45.4';
import { createCareChatHandler } from './handler.mjs';

Deno.serve(createCareChatHandler({ env: (name: string) => Deno.env.get(name), createClient }));
