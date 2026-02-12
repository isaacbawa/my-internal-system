'use server';
/**
 * @fileOverview An AI agent for summarizing news articles and determining their strategic relevance.
 *
 * - summarizeNewsArticle - A function that handles the news article summarization and relevance determination process.
 * - SummarizeNewsArticleInput - The input type for the summarizeNewsArticle function.
 * - SummarizeNewsArticleOutput - The return type for the summarizeNewsArticle function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import * as cheerio from 'cheerio'; // For parsing HTML content to extract text

// Input Schema
const SummarizeNewsArticleInputSchema = z.object({
  articleUrl: z.string().url().describe('The URL of the news article to summarize.'),
  strategicKeywords: z.array(z.string()).describe('A list of strategic keywords to consider for relevance assessment.'),
});
export type SummarizeNewsArticleInput = z.infer<typeof SummarizeNewsArticleInputSchema>;

// Output Schema
const SummarizeNewsArticleOutputSchema = z.object({
  summary: z.string().describe('A concise summary of the news article.'),
  briefing: z.string().describe('A briefing of the article, highlighting its key points and incorporating strategic keywords.'),
  relevanceLevel: z.enum(['High', 'Medium', 'Low', 'None']).describe('The AI-determined relevance level of the article based on strategic keywords.'),
});
export type SummarizeNewsArticleOutput = z.infer<typeof SummarizeNewsArticleOutputSchema>;

// Wrapper function
export async function summarizeNewsArticle(input: SummarizeNewsArticleInput): Promise<SummarizeNewsArticleOutput> {
  return summarizeNewsArticleFlow(input);
}

/**
 * Helper function to fetch HTML content from a URL and extract main article text.
 * Uses cheerio for robust HTML parsing.
 * @param url The URL of the article.
 * @returns The extracted plain text content of the article.
 * @throws Error if fetching or parsing fails, or if insufficient content is extracted.
 */
async function fetchArticleText(url: string): Promise<string> {
  try {
    // Use global fetch available in Next.js Server Components/Actions
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch article from ${url}: ${response.status} ${response.statusText}`);
    }
    const html = await response.text();
    const $ = cheerio.load(html);

    let articleText = '';

    // Prioritize specific article content containers commonly found in news sites
    const mainContentSelectors = [
      'article',
      'main',
      '.article-content',
      '.entry-content',
      '.story-body__inner',
      '.body-content',
      '.article__body',
      '.td-post-content',
      'div[itemprop="articleBody"]',
      'div[class*="article"]', // Generic class that contains 'article'
      'div[id*="content"]' // Generic id that contains 'content'
    ];

    for (const selector of mainContentSelectors) {
      const elements = $(selector);
      if (elements.length > 0) {
        articleText += elements.first().text(); // Take the text from the first matched element
        break; // Found content, so stop trying other selectors
      }
    }

    if (!articleText.trim()) {
        // Fallback: If no specific article content was found, try to get text from paragraphs within common parent containers
        $('article p, main p, div[role="main"] p, #main-content p, .article-body p, .post-content p, .entry-content p').each((i, el) => {
            articleText += $(el).text() + ' ';
        });
    }

    if (!articleText.trim()) {
        // Ultimate fallback: just all paragraphs on the page, might include navigation etc.
        $('p').each((i, el) => {
            articleText += $(el).text() + ' ';
        });
    }

    // Clean up whitespace and remove common script/style tags if they somehow get included
    articleText = articleText.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
                             .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
                             .replace(/\s\s+/g, ' ') // Replace multiple spaces/newlines with a single space
                             .trim();

    // Basic length check to avoid sending empty or very short non-article content to the LLM
    if (articleText.length < 100) { // Heuristic: minimum 100 characters for meaningful content
      console.warn(`Extracted article text is very short for URL: ${url}. Length: ${articleText.length}`);
      throw new Error('Could not extract sufficient article content or content was too short to be meaningful.');
    }

    return articleText;
  } catch (error: any) { // Type the error as 'any' for now, or 'unknown' and use type guards
    console.error(`Error fetching or parsing article from ${url}:`, error.message);
    throw new Error(`Failed to process article from URL: ${url}. Details: ${error.message}`);
  }
}

// Define the prompt for article summarization and relevance determination
const summarizeNewsArticlePrompt = ai.definePrompt({
  name: 'summarizeNewsArticlePrompt',
  input: { schema: z.object({
      articleContent: z.string().describe('The full text content of the news article.'),
      strategicKeywords: z.array(z.string()).describe('A list of strategic keywords to consider for relevance assessment.'),
  })},
  output: { schema: SummarizeNewsArticleOutputSchema },
  prompt: `You are an expert news analyst for an internal newsroom. Your task is to summarize a news article, create a concise briefing, and determine its strategic relevance based on a provided list of keywords.

Article Content:
{{{articleContent}}}

Strategic Keywords: {{{strategicKeywords}}}

Instructions:
1.  **Summary**: Provide a concise, objective summary of the article in 3-5 sentences. Focus on the core facts and main points.
2.  **Briefing**: Write a short briefing (2-3 paragraphs) that explains the article's main points and explicitly highlights how it relates to the provided strategic keywords. If a strategic keyword is present, ensure it is mentioned and its context explained. If multiple keywords are present, explain their interconnections.
3.  **Relevance Level**: Assign a relevance level ('High', 'Medium', 'Low', 'None') to the article.
    -   'High': The article extensively discusses multiple strategic keywords or a single very important one, indicating significant impact or direct relevance to core interests of the newsroom.
    -   'Medium': The article touches upon strategic keywords, but they are not the central focus, or the connection is indirect but still noteworthy.
    -   'Low': Strategic keywords are mentioned only in passing or have very minimal impact on the article's overall theme, making it less crucial for the newsroom.
    -   'None': No strategic keywords are found, or their mentions are entirely irrelevant to the article's core content, meaning it holds no strategic value for the newsroom.

Ensure your output is a valid JSON object matching the specified schema.`,
});

// Define the Genkit flow for summarizing news articles
const summarizeNewsArticleFlow = ai.defineFlow(
  {
    name: 'summarizeNewsArticleFlow',
    inputSchema: SummarizeNewsArticleInputSchema,
    outputSchema: SummarizeNewsArticleOutputSchema,
  },
  async (input) => {
    let articleContent: string;
    try {
      // 1. Fetch and parse the article content from the provided URL
      articleContent = await fetchArticleText(input.articleUrl);
    } catch (error) {
      console.error(`Failed to fetch and parse article content for URL: ${input.articleUrl}`, error);
      // Return a structured error response if article content cannot be processed
      return {
        summary: `Could not retrieve or process article content from ${input.articleUrl}. Reason: ${(error as Error).message}`,
        briefing: `The article from ${input.articleUrl} could not be processed due to a retrieval or parsing error, thus no briefing can be generated.`,
        relevanceLevel: 'None',
      };
    }

    // 2. Pass the fetched content and strategic keywords to the AI prompt
    const { output } = await summarizeNewsArticlePrompt({
      articleContent,
      strategicKeywords: input.strategicKeywords,
    });

    // 3. Return the AI's structured output
    if (!output) {
      // This check acts as a safeguard, as schema validation typically prevents null/undefined output for defined schemas.
      throw new Error('AI did not return a valid summary and relevance in the expected format.');
    }
    return output;
  }
);
