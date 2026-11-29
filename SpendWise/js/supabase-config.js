/**
 * SpendWise - Supabase Client Configuration
 * Initializes the official Supabase JS v2 client
 */

const SUPABASE_URL = 'https://dhpzdnwlaynczxbhgdev.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_ziUYtZ4O_6cfbVvX8jCzMQ_HNNXu1-a';

// Create and expose the Supabase client globally
const supabaseClient = window.supabase
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;

if (!supabaseClient) {
  console.error('SpendWise Error: Supabase JS library not found. Please verify the CDN script tag in index.html.');
}

window.supabaseClient = supabaseClient;
