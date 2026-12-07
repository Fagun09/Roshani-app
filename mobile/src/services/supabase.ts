import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://kcfiouejnkqlpqhexyih.supabase.co';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_FW-IUSL6Ew83pTsd6qUyfQ__Zt34qpL';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
