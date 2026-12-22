import { createSeedAdminClient } from './_env';

const TARGET_EMAIL = 'anmoly72@gmail.com';

async function main() {
  const supabase = createSeedAdminClient();

  // 1. Check auth.users via admin API
  const { data: usersData, error: listErr } =
    await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });

  if (listErr) {
    throw new Error(`Failed listing auth.users: ${listErr.message}`);
  }

  const targetUser = (usersData?.users ?? []).find(
    (u) => (u.email ?? '').trim().toLowerCase() === TARGET_EMAIL
  );

  if (targetUser) {
    const { data: upserted, error: upsertErr } = await supabase
      .from('profiles')
      .upsert(
        {
          id: targetUser.id,
          email: targetUser.email ?? TARGET_EMAIL,
          full_name:
            (targetUser.user_metadata?.full_name as string | undefined) ??
            'Anmol (Founder)',
          plan_tier: 'COMPLETE_PRO',
          is_pro: true,
        },
        { onConflict: 'id' }
      )
      .select('id, email, plan_tier, is_pro')
      .single();

    if (upsertErr) {
      throw new Error(`Failed upgrading profile: ${upsertErr.message}`);
    }

    console.log('[SUPER ADMIN GRANTED]', upserted);
    return;
  }

  // Fallback: check profiles table directly in case email exists there
  const { data: existingProfile } = await supabase
    .from('profiles')
    .select('id, email, plan_tier, is_pro')
    .ilike('email', TARGET_EMAIL)
    .maybeSingle();

  if (existingProfile) {
    const { data: updated, error: updErr } = await supabase
      .from('profiles')
      .update({ plan_tier: 'COMPLETE_PRO', is_pro: true })
      .eq('id', existingProfile.id)
      .select('id, email, plan_tier, is_pro')
      .single();

    if (updErr) {
      throw new Error(`Failed updating profile: ${updErr.message}`);
    }

    console.log('[SUPER ADMIN GRANTED]', updated);
    return;
  }

  console.log(
    `[INFO] No auth.users or profiles row found yet for ${TARGET_EMAIL}. ` +
      'Code-level Super Admin override is active immediately, and running supabase/grant_super_admin_anmoly72.sql in Supabase SQL Editor will auto-grant COMPLETE_PRO upon first sign-up + bypass RLS.'
  );
}

main().catch((err) => {
  console.error('[GRANT SUPER ADMIN ERROR]', err);
  process.exit(1);
});
