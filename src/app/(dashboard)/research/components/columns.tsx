'use client';

import { ColumnDef } from '@tanstack/react-table';
import { ResearchEntry, researchTopicsEnum, researchTiersEnum } from '@/lib/db/schema';
import { ArrowUpDown, MoreHorizontal, Edit, Trash2, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { useTransition } from 'react';
import { useToast } from '@/hooks/use-toast';
import { toggleResearchEntryVerification, deleteResearchEntry } from '@/lib/actions/research';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import ResearchForm from './research-form';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { format } from 'date-fns';

type ColumnGeneratorProps = {
  topics: typeof researchTopicsEnum.enumValues;
  tiers: typeof researchTiersEnum.enumValues;
  onFormSuccess: (entry: ResearchEntry) => void;
};

export const columns = ({ topics, tiers, onFormSuccess }: ColumnGeneratorProps): ColumnDef<ResearchEntry>[] => [
  {
    accessorKey: 'title',
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Title
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => <div className="font-medium">{row.getValue('title')}</div>
  },
  {
    accessorKey: 'topic',
    header: 'Topic',
    cell: ({row}) => <Badge variant="secondary">{row.getValue("topic")}</Badge>,
    filterFn: (row, id, value) => {
        return value.includes(row.getValue(id))
    }
  },
  {
    accessorKey: 'tier',
    header: 'Tier',
  },
  {
    accessorKey: 'verified',
    header: 'Verified',
    cell: ({ row }) => {
        const [isPending, startTransition] = useTransition();
        const { toast } = useToast();
        const entry = row.original;

        return (
            <Switch
                checked={entry.verified}
                disabled={isPending}
                onCheckedChange={(value) => {
                    startTransition(async () => {
                        const { error } = await toggleResearchEntryVerification(entry.id, value);
                        if (error) {
                            toast({ variant: 'destructive', title: 'Error', description: error });
                        } else {
                            toast({ title: 'Success', description: `Entry verification updated.` });
                        }
                    })
                }}
            />
        )
    }
  },
  {
    accessorKey: 'updatedAt',
    header: 'Last Updated',
    cell: ({row}) => format(new Date(row.getValue('updatedAt')), "PPP")
  },
  {
    id: 'actions',
    cell: ({ row }) => {
      const entry = row.original;
      const [isPending, startTransition] = useTransition();
      const { toast } = useToast();

      const handleDelete = () => {
        startTransition(async () => {
            const { error } = await deleteResearchEntry(entry.id);
            if (error) {
                toast({ variant: 'destructive', title: 'Error', description: error });
            } else {
                toast({ title: 'Success', description: 'Entry deleted.'});
            }
        });
      };

      return (
        <div className="text-right">
        <Dialog>
          <Sheet>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-8 w-8 p-0">
                  <span className="sr-only">Open menu</span>
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <SheetTrigger asChild>
                  <DropdownMenuItem>
                    <Eye className="mr-2 h-4 w-4" />
                    View Details
                  </DropdownMenuItem>
                </SheetTrigger>
                <DialogTrigger asChild>
                    <DropdownMenuItem>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit
                    </DropdownMenuItem>
                </DialogTrigger>
                <DropdownMenuItem onClick={handleDelete} disabled={isPending} className="text-destructive focus:text-destructive">
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <SheetContent className="sm:max-w-lg">
                <SheetHeader>
                    <SheetTitle>{entry.title}</SheetTitle>
                </SheetHeader>
                <div className="mt-4 space-y-4">
                    <p><strong>Source:</strong> {entry.source || 'N/A'}</p>
                    <p><strong>Topic:</strong> {entry.topic}</p>
                    <p><strong>Tier:</strong> {entry.tier}</p>
                    <p><strong>Verified:</strong> {entry.verified ? 'Yes' : 'No'}</p>
                    <p><strong>Tags:</strong> {entry.tags?.join(', ') || 'None'}</p>
                    <p><strong>Created:</strong> {format(new Date(entry.createdAt), "PPP p")}</p>
                    <p><strong>Updated:</strong> {format(new Date(entry.updatedAt), "PPP p")}</p>
                    <div className="prose prose-sm max-w-none">
                        <p>{entry.content}</p>
                    </div>
                </div>
            </SheetContent>

            <DialogContent className="sm:max-w-4xl">
                <DialogHeader>
                <DialogTitle>Edit Research Entry</DialogTitle>
                <DialogDescription>
                    Update the details for this research source.
                </DialogDescription>
                </DialogHeader>
                <ResearchForm 
                    entry={entry}
                    onSuccess={onFormSuccess}
                    topics={topics}
                    tiers={tiers}
                />
            </DialogContent>
          </Sheet>
        </Dialog>
        </div>
      );
    },
  },
];
