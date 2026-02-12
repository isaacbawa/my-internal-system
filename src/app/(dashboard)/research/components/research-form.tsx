'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTransition } from 'react';
import { useToast } from '@/hooks/use-toast';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Loader2, Wand2 } from 'lucide-react';
import { researchEntrySchema } from '@/lib/validators';
import { createResearchEntry, updateResearchEntry } from '@/lib/actions/research';
import type { ResearchEntry } from '@/lib/db/schema';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { categorizeResearchEntry } from '@/ai/flows/categorize-research-entry-flow';

type ResearchFormValues = z.infer<typeof researchEntrySchema>;

interface ResearchFormProps {
  entry?: ResearchEntry;
  onSuccess: (entry: ResearchEntry) => void;
  topics: string[];
  tiers: string[];
}

export default function ResearchForm({
  entry,
  onSuccess,
  topics,
  tiers,
}: ResearchFormProps) {
  const [isPending, startTransition] = useTransition();
  const [isAiPending, startAiTransition] = useTransition();
  const { toast } = useToast();

  const form = useForm<ResearchFormValues>({
    resolver: zodResolver(researchEntrySchema),
    defaultValues: entry || {
      title: '',
      content: '',
      source: '',
      topic: 'Economics',
      tier: '3',
      verified: false,
      tags: [],
    },
  });

  const onSubmit = (values: ResearchFormValues) => {
    startTransition(async () => {
      const action = entry ? updateResearchEntry : createResearchEntry;
      const { entry: resultEntry, error } = await action({ ...values, id: entry?.id });

      if (error || !resultEntry) {
        toast({ variant: 'destructive', title: 'Error', description: error });
      } else {
        toast({ title: 'Success', description: `Entry ${entry ? 'updated' : 'created'}.` });
        onSuccess(resultEntry);
      }
    });
  };

  const handleAiCategorize = () => {
    const title = form.getValues('title');
    const content = form.getValues('content');
    if (!title && !content) {
      toast({ variant: 'destructive', title: 'Error', description: 'Please provide a title or content to categorize.' });
      return;
    }

    startAiTransition(async () => {
      try {
        const result = await categorizeResearchEntry({ title, content: content || '' });
        if (result.topics && result.topics.length > 0) {
            const bestTopic = result.topics[0];
            if (topics.map(t => t.toLowerCase()).includes(bestTopic.toLowerCase())) {
                const matchingTopic = topics.find(t => t.toLowerCase() === bestTopic.toLowerCase())
                if (matchingTopic) form.setValue('topic', matchingTopic as any);
            }
        }
        if (result.tags) {
          form.setValue('tags', result.tags);
        }
        toast({ title: 'AI Categorization Complete', description: 'Topics and tags have been suggested.' });
      } catch (e) {
        toast({ variant: 'destructive', title: 'AI Error', description: 'Could not categorize entry.' });
      }
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-4">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input placeholder="Enter entry title" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleAiCategorize} disabled={isAiPending}>
                <Wand2 className="mr-2 h-4 w-4"/>
                {isAiPending ? 'Analyzing...' : 'Auto-categorize with AI'}
                {isAiPending && <Loader2 className="ml-2 h-4 w-4 animate-spin"/>}
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField
              control={form.control}
              name="topic"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Topic</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a topic" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {topics.map((topic) => (
                        <SelectItem key={topic} value={topic}>{topic}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="tier"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tier</FormLabel>
                   <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a tier" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {tiers.map((tier) => (
                        <SelectItem key={tier} value={tier}>Tier {tier}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="source"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Source</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Report, Article URL" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="content"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Content</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Enter main content or abstract"
                    rows={8}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="tags"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tags</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="Comma-separated tags"
                    {...field}
                    value={Array.isArray(field.value) ? field.value.join(', ') : ''}
                    onChange={(e) => field.onChange(e.target.value.split(',').map(tag => tag.trim()))}
                   />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="verified"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                <div className="space-y-0.5">
                  <FormLabel>Verified Entry</FormLabel>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
              </FormItem>
            )}
          />
        </div>
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {entry ? 'Update Entry' : 'Create Entry'}
        </Button>
      </form>
    </Form>
  );
}
