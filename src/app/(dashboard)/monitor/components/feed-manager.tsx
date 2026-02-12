'use client';

import { useState, useTransition } from 'react';
import { RssFeed, feedItems } from '@/lib/db/schema';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { rssFeedSchema } from '@/lib/validators';
import { useToast } from '@/hooks/use-toast';
import { addFeed, deleteFeed, refreshFeeds } from '@/lib/actions/monitor';
import { Loader2, Plus, Rss, Trash2, RefreshCw } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';

type FeedFormValues = z.infer<typeof rssFeedSchema>;

export default function FeedManager({ initialFeeds }: { initialFeeds: RssFeed[] }) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [isRefreshingId, setIsRefreshingId] = useState<number|null>(null);
  const { toast } = useToast();

  const form = useForm<FeedFormValues>({
    resolver: zodResolver(rssFeedSchema),
    defaultValues: { name: '', url: '' },
  });

  const onSubmit = (values: FeedFormValues) => {
    startTransition(async () => {
      const { success, error } = await addFeed(values);
      if (error || !success) {
        toast({ variant: 'destructive', title: 'Error', description: error || 'Failed to add feed.' });
      } else {
        toast({ title: 'Success', description: 'Feed added.' });
        form.reset();
        setIsFormOpen(false);
      }
    });
  };

  const handleDelete = (id: number) => {
    startTransition(async () => {
      const { success, error } = await deleteFeed(id);
      if (error || !success) {
        toast({ variant: 'destructive', title: 'Error', description: error || 'Failed to delete feed.' });
      } else {
        toast({ title: 'Success', description: 'Feed deleted.' });
      }
    });
  };

  const handleRefreshSingle = (id: number) => {
    setIsRefreshingId(id);
    startTransition(async () => {
        const { success, error } = await refreshFeeds([id]);
        if (error || !success) {
            toast({ variant: 'destructive', title: 'Error', description: error || 'Failed to refresh feed.' });
        } else {
            toast({ title: 'Success', description: 'Feed refreshed.' });
        }
        setIsRefreshingId(null);
    })
  }

  return (
    <>
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" className="mb-4">
            <Plus className="mr-2 h-4 w-4" />
            Add Feed
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New RSS Feed</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Feed Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. TechCrunch" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="url"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Feed URL</FormLabel>
                    <FormControl>
                      <Input placeholder="https://techcrunch.com/feed/" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Add Feed
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      <ScrollArea className="flex-1 -mx-6">
        <div className="px-6 space-y-2">
          {initialFeeds.map((feed) => (
            <div key={feed.id} className="group flex items-center justify-between p-2 rounded-md hover:bg-muted">
              <div className="flex items-center gap-3">
                <Rss className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">{feed.name}</span>
              </div>
              <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Button variant="ghost" size="icon" className="h-7 w-7" disabled={isPending || isRefreshingId === feed.id} onClick={() => handleRefreshSingle(feed.id)}>
                    {isRefreshingId === feed.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-7 w-7">
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will permanently delete the feed "{feed.name}" and all its articles.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => handleDelete(feed.id)} disabled={isPending} className="bg-destructive hover:bg-destructive/90">
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          ))}
          {initialFeeds.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No feeds added yet.</p>}
        </div>
      </ScrollArea>
    </>
  );
}
