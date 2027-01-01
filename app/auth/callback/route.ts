import { NextResponse, type NextRequest } from 'next/server';
import { sanitizeReturnTo } from '@/lib/authRedirect';
import { createSupabaseServerClient } from '@/lib/supabaseServer';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const rawReturnTo =
    searchParams.get('returnTo') ?? searchParams.get('next') ?? null;
  const returnToPath = sanitizeReturnTo(rawReturnTo, '/');
  const errorDescription = searchParams.get('error_description') ?? searchParams.get('error');

  if (errorDescription) {
    const errUrl = new URL('/login', origin);
    errUrl.searchParams.set('error', errorDescription);
    if (returnToPath !== '/') {
      errUrl.searchParams.set('returnTo', returnToPath);
    }
    return NextResponse.redirect(errUrl);
  }

  if (code) {
    const supabase = createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(new URL(returnToPath, origin));
      }
      const errUrl = new URL('/login', origin);
      errUrl.searchParams.set('error', error.message);
      if (returnToPath !== '/') {
        errUrl.searchParams.set('returnTo', returnToPath);
      }
      return NextResponse.redirect(errUrl);
    }
  }

  return NextResponse.redirect(new URL(returnToPath, origin));
}
