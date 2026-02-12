'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { rssFeeds, feedItems, type RssFeed, type FeedItem } from '@/lib/db/schema';
import { rssFeedSchema } from '@/lib/validators';
import { and, eq, desc, inArray } from 'drizzle-orm';
import { z } from 'zod';
import Parser from 'rss-parser';
import { STRATEGIC_KEYWORDS } from '@/lib/keywords';
import { summarizeNewsArticle } from '@/ai/flows/summarize-news-article-flow';

export async function getFeeds() {
  try {
    const feeds = await db.query.rssFeeds.findMany();
    return { feeds };
  } catch (error) {
    console.warn(`[Mock Data] Database query for RSS feeds failed. Serving mock data. Error: ${error}`);
    const mockFeeds: RssFeed[] = [
        { id: 1, name: 'Mock Tech News', url: '#', createdAt: new Date() },
        { id: 2, name: 'Mock World Report', url: '#', createdAt: new Date() }
    ];
    return { feeds: mockFeeds };
  }
}

export async function getFeedItems() {
  try {
    const items = await db.query.feedItems.findMany({
      with: {
        feed: true,
      },
      orderBy: [desc(feedItems.publishedAt)],
      limit: 100,
    });
    return { items };
  } catch (error) {
    console.warn(`[Mock Data] Database query for feed items failed. Serving mock data. Error: ${error}`);
    const mockFeed1: RssFeed = { id: 1, name: 'Mock Tech News', url: '#', createdAt: new Date() };
    const mockFeed2: RssFeed = { id: 2, name: 'Mock World Report', url: '#', createdAt: new Date() };
    const mockItems: (FeedItem & { feed: RssFeed | null })[] = [
        { id: 1, feedId: 1, title: 'AI Breakthrough Announced', link: '#1', publishedAt: new Date(), content: 'This is mock content about an AI breakthrough.', matchedKeywords: ['technology'], summary: 'AI progress.', briefing: null, relevanceLevel: 'Medium', createdAt: new Date(), feed: mockFeed1 },
        { id: 2, feedId: 2, title: 'Global Trade Deal Signed', link: '#2', publishedAt: new Date(Date.now() - 3600_000), content: 'Mock content about a trade deal.', matchedKeywords: ['trade deal', 'geopolitics'], summary: 'New trade deal.', briefing: null, relevanceLevel: 'High', createdAt: new Date(), feed: mockFeed2 },
    ];
    return { items: mockItems };
  }
}

export async function addFeed(values: z.infer<typeof rssFeedSchema>) {
  const validatedFields = rssFeedSchema.safeParse(values);
  if (!validatedFields.success) return { error: 'Invalid fields.' };
  
  try {
    await db.insert(rssFeeds).values(validatedFields.data);
    revalidatePath('/monitor');
    return { success: true };
  } catch (error) {
    return { error: 'Failed to add feed. The URL might already exist.' };
  }
}

export async function deleteFeed(id: number) {
  try {
    await db.delete(rssFeeds).where(eq(rssFeeds.id, id));
    revalidatePath('/monitor');
    return { success: true };
  } catch (error) {
    return { error: 'Failed to delete feed.' };
  }
}

export async function refreshFeeds(feedIds?: number[]) {
  const parser = new Parser();
  
  try {
    const feedsToRefresh = await db.query.rssFeeds.findMany({
        where: feedIds && feedIds.length > 0 ? inArray(rssFeeds.id, feedIds) : undefined,
    });

    let newItemsCount = 0;

    for (const feed of feedsToRefresh) {
      try {
        const parsedFeed = await parser.parseURL(feed.url);
        const newItems = [];

        for (const item of parsedFeed.items) {
          if (!item.link || !item.title) continue;
          
          const content = item.contentSnippet || item.content || '';
          const fullText = `${item.title} ${content}`;
          const matchedKeywords = STRATEGIC_KEYWORDS.filter(keyword => 
            new RegExp(`\\b${keyword}\\b`, 'i').test(fullText)
          );

          newItems.push({
            feedId: feed.id,
            title: item.title,
            link: item.link,
            publishedAt: item.isoDate ? new Date(item.isoDate) : new Date(),
            content: content,
            matchedKeywords: matchedKeywords.length > 0 ? matchedKeywords : [],
          });
        }

        if (newItems.length > 0) {
            const result = await db.insert(feedItems).values(newItems).onConflictDoNothing({
                target: feedItems.link
            }).returning({ id: feedItems.id });
            newItemsCount += result.length;
        }
      } catch (feedError) {
        console.error(`Failed to refresh feed ${feed.name}:`, feedError);
        // Continue to next feed
      }
    }
    
    revalidatePath('/monitor');
    return { success: true, newItemsCount };
  } catch (error) {
    console.error('Error during feed refresh:', error);
    return { error: 'An unexpected error occurred while refreshing feeds.' };
  }
}

export async function getArticleSummary(articleUrl: string, feedItemId: number) {
    try {
        const result = await summarizeNewsArticle({
            articleUrl,
            strategicKeywords: STRATEGIC_KEYWORDS,
        });
        
        // Save summary to the database
        await db.update(feedItems)
            .set({ 
                summary: result.summary,
                briefing: result.briefing,
                relevanceLevel: result.relevanceLevel
            })
            .where(eq(feedItems.id, feedItemId));

        revalidatePath('/monitor');
        return { summary: result };
    } catch (error) {
        console.error('Error getting article summary:', error);
        return { error: 'Failed to summarize article.' };
    }
}
