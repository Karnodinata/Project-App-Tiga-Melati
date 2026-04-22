import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://nqnwzzdmlsmgpfcyfumn.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5xbnd6emRtbHNtZ3BmY3lmdW1uIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDI3MjY4NzcsImV4cCI6MjA1ODMwMjg3N30.DLUeWYtAZElVDlFIUL2g58n5jJCAH8h2vtEMHk36bDw';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);