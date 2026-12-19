import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabaseServer';

/**
 * Sanitize redirect path to prevent open-redirect vulnerabilities.
 * Only allows internal relative paths beginning with a single `/`.
 */
function sanitizeNextPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith('/') || rawNext.startsWith('//')) {
    return '/';
  }
  return rawNext;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const nextPath = sanitizeNextPath(searchParams.get('next'));
  const errorDescription = searchParams.get('error_description');

  if (errorDescription) {
    const errUrl = new URL('/login', origin);
    errUrl.searchParams.set('error', errorDescription);
    return NextResponse.redirect(errUrl);
  }

  if (code) {
    const supabase = createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(new URL(nextPath, origin));
      }
      const errUrl = new URL('/login', origin);
      errUrl.searchParams.set('error', error.message);
      return NextResponse.redirect(errUrl);
    }
  }

  return NextResponse.redirect(new URL(nextPath, origin));
}
