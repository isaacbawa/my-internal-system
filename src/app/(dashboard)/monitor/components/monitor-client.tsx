'use client';

import { useState, useTransition } from 'react';
import type { RssFeed, FeedItem } from '@/lib/db/schema';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { RefreshCw, Loader2, Rss } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { refreshFeeds } from '@/lib/actions/monitor';
import FeedManager from './feed-manager';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import { ArticleSummaryDialog } from './article-summary-dialog';

interface MonitorClientProps {
  initialFeeds: (RssFeed & { feedItems?: FeedItem[] })[];
  initialItems: (FeedItem & { feed: RssFeed | null })[];
  error?: string;
}

export default function MonitorClient({
  initialFeeds,
  initialItems,
  error,
}: MonitorClientProps) {
  const [isRefreshing, startRefreshTransition] = useTransition();
  const { toast } = useToast();

  const handleRefresh = () => {
    startRefreshTransition(async () => {
      const { success, error, newItemsCount } = await refreshFeeds();
      if (error || !success) {
        toast({ variant: 'destructive', title: 'Error', description: error || 'Failed to refresh feeds.' });
      } else {
        toast({ title: 'Feeds Refreshed', description: `${newItemsCount} new items found.` });
      }
    });
  };

  if (error) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-destructive">Error</CardTitle>
            </CardHeader>
            <CardContent>
                <p>{error}</p>
            </CardContent>
        </Card>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 h-full max-h-[calc(100vh-5rem)]">
      <Card className="md:col-span-1 flex flex-col">
        <CardHeader>
          <CardTitle>RSS Feeds</CardTitle>
          <CardDescription>Manage your news sources.</CardDescription>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col min-h-0">
          <FeedManager initialFeeds={initialFeeds} />
        </CardContent>
      </Card>

      <Card className="md:col-span-3 flex flex-col">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Rapid-Response Monitor</CardTitle>
            <CardDescription>Latest items from your feeds.</CardDescription>
          </div>
          <Button onClick={handleRefresh} disabled={isRefreshing}>
            {isRefreshing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
            Refresh
          </Button>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col min-h-0">
          <ScrollArea className="flex-1 -mx-6">
            <div className="divide-y">
              {initialItems.map((item) => (
                <div key={item.id} className="p-4 hover:bg-muted/50">
                  <div className="flex justify-between items-start">
                    <div>
                      <a href={item.link} target="_blank" rel="noopener noreferrer" className="font-semibold text-lg hover:underline">{item.title}</a>
                      <div className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                        <Rss className="h-4 w-4" />
                        <span>{item.feed?.name}</span>
                        <Separator orientation="vertical" className="h-4" />
                        <span>{item.publishedAt ? formatDistanceToNow(new Date(item.publishedAt), { addSuffix: true }) : 'N/A'}</span>
                      </div>
                    </div>
                    <ArticleSummaryDialog item={item} />
                  </div>
                  <div className="mt-2 space-x-2">
                    {item.matchedKeywords && item.matchedKeywords.length > 0 && item.matchedKeywords.map((keyword, i) => (
                      <Badge key={i} variant="destructive">{keyword}</Badge>
                    ))}
                  </div>
                </div>
              ))}
               {initialItems.length === 0 && (
                <div className="text-center py-20 text-muted-foreground">
                    <p>No feed items found.</p>
                    <p>Add some RSS feeds and refresh to see articles here.</p>
                </div>
            )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
