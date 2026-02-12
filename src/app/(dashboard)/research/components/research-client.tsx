'use client';

import * as React from 'react';
import { ResearchEntry, researchTopicsEnum, researchTiersEnum } from '@/lib/db/schema';
import { columns } from './columns';
import { DataTable } from './data-table';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { PlusCircle, Terminal } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import ResearchForm from './research-form';

interface ResearchClientProps {
  initialEntries: ResearchEntry[];
  pageCount: number;
  error?: string;
  topics: typeof researchTopicsEnum.enumValues;
  tiers: typeof researchTiersEnum.enumValues;
}

export default function ResearchClient({
  initialEntries,
  pageCount,
  error,
  topics,
  tiers
}: ResearchClientProps) {
  const [entries, setEntries] = React.useState(initialEntries);
  const [isFormOpen, setIsFormOpen] = React.useState(false);

  const onFormSuccess = (newOrUpdatedEntry: ResearchEntry) => {
    setEntries((currentEntries) => {
      const entryExists = currentEntries.some((e) => e.id === newOrUpdatedEntry.id);
      if (entryExists) {
        return currentEntries.map((e) =>
          e.id === newOrUpdatedEntry.id ? newOrUpdatedEntry : e
        );
      }
      return [newOrUpdatedEntry, ...currentEntries];
    });
    setIsFormOpen(false);
  };
  
  // This is a workaround to re-fetch data when table state (pagination, sorting) changes.
  // In a real app, you might lift state up or use a library like TanStack Query.
  React.useEffect(() => {
    setEntries(initialEntries);
  }, [initialEntries]);

  if (error) {
    return (
      <Alert variant="destructive">
        <Terminal className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Research Database</h1>
          <p className="text-muted-foreground">Manage and explore research entries.</p>
        </div>
        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
          <DialogTrigger asChild>
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" />
              New Entry
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-4xl">
            <DialogHeader>
              <DialogTitle>Create New Research Entry</DialogTitle>
              <DialogDescription>
                Fill in the details for the new research source.
              </DialogDescription>
            </DialogHeader>
            <ResearchForm
              onSuccess={onFormSuccess}
              topics={topics}
              tiers={tiers}
            />
          </DialogContent>
        </Dialog>
      </div>
      <DataTable
        columns={columns({ topics, tiers, onFormSuccess })}
        data={entries}
        pageCount={pageCount}
      />
    </div>
  );
}
