import {
  pgTable,
  serial,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
  varchar,
  pgEnum,
} from 'drizzle-orm/pg-core';

// Teleprompter Schema
export const scripts = pgTable('scripts', {
  id: serial('id').primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  content: text('content').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type Script = typeof scripts.$inferSelect;
export type NewScript = typeof scripts.$inferInsert;

// Research Schema
export const researchTopicsEnum = pgEnum('research_topic', ['Economics', 'Politics', 'Military', 'Social', 'Technology']);
export const researchTiersEnum = pgEnum('research_tier', ['1', '2', '3', '4']);

export const researchEntries = pgTable('research_entries', {
  id: serial('id').primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  content: text('content'),
  source: varchar('source', { length: 255 }),
  topic: researchTopicsEnum('topic').default('Economics'),
  tier: researchTiersEnum('tier').default('3'),
  verified: boolean('verified').default(false).notNull(),
  tags: jsonb('tags').$type<string[]>().default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type ResearchEntry = typeof researchEntries.$inferSelect;
export type NewResearchEntry = typeof researchEntries.$inferInsert;


// Monitor Schema
export const rssFeeds = pgTable('rss_feeds', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  url: text('url').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export type RssFeed = typeof rssFeeds.$inferSelect;
export type NewRssFeed = typeof rssFeeds.$inferInsert;

export const relevanceLevelEnum = pgEnum('relevance_level', ['High', 'Medium', 'Low', 'None']);

export const feedItems = pgTable('feed_items', {
  id: serial('id').primaryKey(),
  feedId: integer('feed_id').references(() => rssFeeds.id, { onDelete: 'cascade' }).notNull(),
  title: text('title').notNull(),
  link: text('link').notNull().unique(),
  publishedAt: timestamp('published_at'),
  content: text('content'),
  matchedKeywords: jsonb('matched_keywords').$type<string[]>().default([]),
  summary: text('summary'),
  briefing: text('briefing'),
  relevanceLevel: relevanceLevelEnum('relevance_level'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export type FeedItem = typeof feedItems.$inferSelect;
export type NewFeedItem = typeof feedItems.$inferInsert;
