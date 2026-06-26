import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getSessionContext } from '@/lib/session';

// Magic link landing point. Exchanges the auth code for a session, then sends
// the user to their household overview, or to setup if they have no household
// yet. A `next` param (used by invite links) takes priority when present.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next');

  if (code) {
    const supabase = createClient();
    await supabase.auth.exchangeCodeForSession(code);
  }

  if (next) {
    return NextResponse.redirect(`${origin}${next}`);
  }

  const session = await getSessionContext();
  const destination = session ? '/household' : '/household/setup';
  return NextResponse.redirect(`${origin}${destination}`);
}
