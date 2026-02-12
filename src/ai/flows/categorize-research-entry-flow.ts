'use server';
/**
 * @fileOverview An AI agent for categorizing research entries.
 *
 * - categorizeResearchEntry - A function that suggests topics and tags for research entries.
 * - CategorizeResearchEntryInput - The input type for the categorizeResearchEntry function.
 * - CategorizeResearchEntryOutput - The return type for the categorizeResearchEntry function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const CategorizeResearchEntryInputSchema = z.object({
  title: z.string().describe('The title of the research entry.'),
  content: z.string().describe('The main content or abstract of the research entry.'),
});
export type CategorizeResearchEntryInput = z.infer<typeof CategorizeResearchEntryInputSchema>;

const CategorizeResearchEntryOutputSchema = z.object({
  topics: z.array(z.string()).describe('An array of suggested research topics relevant to the entry.'),
  tags: z.array(z.string()).describe('An array of suggested keywords or tags for the research entry.'),
});
export type CategorizeResearchEntryOutput = z.infer<typeof CategorizeResearchEntryOutputSchema>;

export async function categorizeResearchEntry(input: CategorizeResearchEntryInput): Promise<CategorizeResearchEntryOutput> {
  return categorizeResearchEntryFlow(input);
}

const prompt = ai.definePrompt({
  name: 'categorizeResearchEntryPrompt',
  input: { schema: CategorizeResearchEntryInputSchema },
  output: { schema: CategorizeResearchEntryOutputSchema },
  prompt: `You are an expert research categorizer. Your task is to analyze research entries and suggest relevant topics and tags based on their content to help with efficient organization and information retrieval.

Analyze the following research entry and provide an array of topics and an array of tags that best describe its content.

Title: {{{title}}}
Content: {{{content}}}`,
});

const categorizeResearchEntryFlow = ai.defineFlow(
  {
    name: 'categorizeResearchEntryFlow',
    inputSchema: CategorizeResearchEntryInputSchema,
    outputSchema: CategorizeResearchEntryOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
