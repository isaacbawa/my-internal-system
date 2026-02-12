import { NextResponse } from 'next/server';
import { refreshFeeds } from '@/lib/actions/monitor';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { success, error, newItemsCount } = await refreshFeeds();

    if (!success) {
      return NextResponse.json({ success: false, error }, { status: 500 });
    }

    return NextResponse.json({ success: true, newItemsCount });
  } catch (err) {
    return NextResponse.json({ success: false, error: 'Cron job failed' }, { status: 500 });
  }
}
