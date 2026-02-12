import { getFeeds, getFeedItems } from '@/lib/actions/monitor';
import MonitorClient from './components/monitor-client';

export const dynamic = 'force-dynamic';

export default async function MonitorPage() {
  const [{ feeds, error: feedsError }, { items, error: itemsError }] = await Promise.all([
    getFeeds(),
    getFeedItems(),
  ]);

  return (
    <MonitorClient
      initialFeeds={feeds || []}
      initialItems={items || []}
      error={feedsError || itemsError}
    />
  );
}
