'use client';

import { useState, useTransition } from 'react';
import type { RssFeed, FeedItem } from '@/lib/db/schema';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Loader2, Sparkles, FileText } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { getArticleSummary } from '@/lib/actions/monitor';
import type { SummarizeNewsArticleOutput } from '@/ai/flows/summarize-news-article-flow';
import { Badge } from '@/components/ui/badge';

interface ArticleSummaryDialogProps {
  item: FeedItem & { feed?: RssFeed | null };
}

export function ArticleSummaryDialog({ item }: ArticleSummaryDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [summary, setSummary] = useState<SummarizeNewsArticleOutput | null>(
    item.summary ? { summary: item.summary, briefing: item.briefing || '', relevanceLevel: item.relevanceLevel || 'None' } : null
  );
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  const handleSummarize = () => {
    if (!item.link) {
      toast({ variant: 'destructive', title: 'Error', description: 'Article link is missing.' });
      return;
    }

    startTransition(async () => {
      const result = await getArticleSummary(item.link, item.id);
      if (result.error || !result.summary) {
        toast({ variant: 'destructive', title: 'Error', description: result.error || 'Failed to get summary.' });
      } else {
        setSummary(result.summary);
      }
    });
  };
  
  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if(open && !summary) {
        handleSummarize();
    }
  }

  const getRelevanceBadgeVariant = (level: SummarizeNewsArticleOutput['relevanceLevel']) => {
    switch (level) {
        case 'High': return 'destructive';
        case 'Medium': return 'default';
        case 'Low': return 'secondary';
        default: return 'outline';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
            <FileText className="mr-2 h-4 w-4" />
            Details
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{item.title}</DialogTitle>
          <DialogDescription>
            <a href={item.link} target="_blank" rel="noopener noreferrer" className="text-sm text-muted-foreground hover:underline break-all">
                {item.link}
            </a>
          </DialogDescription>
        </DialogHeader>
        {isPending ? (
          <div className="flex flex-col items-center justify-center h-64 gap-4">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="text-muted-foreground">AI is summarizing the article...</p>
          </div>
        ) : summary ? (
          <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-4">
            <div>
                <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">Relevance: <Badge variant={getRelevanceBadgeVariant(summary.relevanceLevel)}>{summary.relevanceLevel}</Badge></h3>
            </div>
            <div>
              <h3 className="font-semibold text-lg mb-2">Summary</h3>
              <p className="text-muted-foreground">{summary.summary}</p>
            </div>
            <div>
              <h3 className="font-semibold text-lg mb-2">AI Briefing</h3>
              <div className="prose prose-sm max-w-none text-muted-foreground" dangerouslySetInnerHTML={{ __html: summary.briefing.replace(/\n/g, '<br />') }} />
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-64 gap-4">
            <p>Could not load summary.</p>
            <Button onClick={handleSummarize} disabled={isPending}>
                <Sparkles className="mr-2 h-4 w-4" /> Try again
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
