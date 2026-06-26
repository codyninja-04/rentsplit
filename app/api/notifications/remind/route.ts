import { NextResponse } from 'next/server';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';

// POST /api/notifications/remind  { member_ids?: string[], message?: string }
// Sends a Telegram nudge to overdue housemates. Optional feature: if no bot
// token is configured we return a soft no-op rather than erroring, so the rest
// of the app works fine without Telegram set up.
export async function POST(request: Request) {
  const session = await getSessionContext();
  if (!session) return NextResponse.json({ error: 'Not in a household' }, { status: 401 });
  if (!session.member.is_admin) {
    return NextResponse.json({ error: 'Only the admin can send reminders' }, { status: 403 });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    return NextResponse.json({ ok: false, reason: 'Telegram is not configured' });
  }

  const { member_ids, message } = (await request.json()) as {
    member_ids?: string[];
    message?: string;
  };

  const supabase = createClient();
  let query = supabase
    .from('household_members')
    .select('id, display_name, telegram_chat_id')
    .eq('household_id', session.household.id)
    .not('telegram_chat_id', 'is', null);

  if (member_ids?.length) query = query.in('id', member_ids);

  const { data: members } = await query;
  const text =
    message ||
    `Friendly nudge from ${session.household.name}: your share for this month is ready to settle in RentSplit.`;

  const results = await Promise.allSettled(
    (members || []).map((m) =>
      fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: m.telegram_chat_id, text }),
      })
    )
  );

  const sent = results.filter((r) => r.status === 'fulfilled').length;
  return NextResponse.json({ ok: true, sent });
}
