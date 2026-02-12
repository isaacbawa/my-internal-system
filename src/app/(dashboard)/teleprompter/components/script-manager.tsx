'use client';

import { useState, useTransition, useCallback, useMemo } from 'react';
import type { Script } from '@/lib/db/schema';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Plus, Trash, FileText, Loader2 } from 'lucide-react';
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
import { useToast } from '@/hooks/use-toast';
import { createScript, deleteScript, updateScript } from '@/lib/actions/teleprompter';
import TeleprompterView from './teleprompter-view';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export default function ScriptManager({ initialScripts }: { initialScripts: Script[] }) {
  const [scripts, setScripts] = useState<Script[]>(initialScripts);
  const [activeScriptId, setActiveScriptId] = useState<number | null>(initialScripts[0]?.id ?? null);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  const activeScript = useMemo(() => scripts.find((s) => s.id === activeScriptId), [scripts, activeScriptId]);

  const handleCreateScript = () => {
    startTransition(async () => {
      const { script, error } = await createScript({ title: 'Untitled Script' });
      if (error || !script) {
        toast({ variant: 'destructive', title: 'Error', description: error || 'Could not create script.' });
      } else {
        setScripts((prev) => [script, ...prev]);
        setActiveScriptId(script.id);
        toast({ title: 'Success', description: 'New script created.' });
      }
    });
  };

  const handleDeleteScript = (id: number) => {
    startTransition(async () => {
      const { success, error } = await deleteScript(id);
      if (error || !success) {
        toast({ variant: 'destructive', title: 'Error', description: error || 'Could not delete script.' });
      } else {
        setScripts((prev) => prev.filter((s) => s.id !== id));
        if (activeScriptId === id) {
          setActiveScriptId(scripts.length > 1 ? scripts.filter(s => s.id !== id)[0].id : null);
        }
        toast({ title: 'Success', description: 'Script deleted.' });
      }
    });
  };
  
  const handleUpdateScript = useCallback((id: number, data: Partial<Pick<Script, 'title' | 'content'>>) => {
      startTransition(async () => {
        const currentScript = scripts.find(s => s.id === id);
        if (!currentScript) return;

        const { script, error } = await updateScript({ ...currentScript, ...data });
        if (error || !script) {
          toast({ variant: 'destructive', title: 'Error', description: 'Failed to save script.' });
        } else {
          setScripts(prev => prev.map(s => s.id === id ? script : s));
        }
      });
    }, [scripts, toast]);


  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full max-h-[calc(100vh-5rem)]">
      <Card className="lg:col-span-1 flex flex-col">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Scripts</CardTitle>
          <Button size="sm" onClick={handleCreateScript} disabled={isPending}>
            <Plus className="mr-2 h-4 w-4" />
            New Script
            {isPending && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
          </Button>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col min-h-0">
          <ScrollArea className="flex-1 -mx-6">
            <div className="space-y-2 px-6">
            {scripts.map((script) => (
              <div
                key={script.id}
                onClick={() => setActiveScriptId(script.id)}
                className={cn(
                  'group flex cursor-pointer items-center justify-between rounded-md p-3 transition-colors',
                  activeScriptId === script.id ? 'bg-accent text-accent-foreground' : 'hover:bg-muted'
                )}
              >
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-muted-foreground" />
                  <span className="font-medium">{script.title}</span>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 opacity-0 group-hover:opacity-100"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Trash className="h-4 w-4 text-destructive" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will permanently delete the script "{script.title}". This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => handleDeleteScript(script.id)} className="bg-destructive hover:bg-destructive/90">
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            ))}
            {scripts.length === 0 && (
                <div className="text-center py-10 text-muted-foreground">
                    <p>No scripts yet.</p>
                    <p>Create your first script to get started.</p>
                </div>
            )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      <div className="lg:col-span-2 flex flex-col gap-6 h-full">
        {activeScript ? (
          <>
            <TeleprompterView script={activeScript} />
            <Card className="flex-1 flex flex-col min-h-0">
                <CardHeader>
                    <Input 
                        value={activeScript.title}
                        onChange={(e) => {
                            const newTitle = e.target.value;
                            setScripts(prev => prev.map(s => s.id === activeScriptId ? {...s, title: newTitle} : s))
                            handleUpdateScript(activeScript.id, { title: newTitle });
                        }}
                        className="text-lg font-bold p-0 border-0 shadow-none focus-visible:ring-0"
                    />
                </CardHeader>
                <CardContent className="flex-1 flex flex-col">
                    <Textarea
                        key={activeScript.id}
                        defaultValue={activeScript.content || ''}
                        onChange={(e) => handleUpdateScript(activeScript.id, { content: e.target.value })}
                        placeholder="Start writing your script here..."
                        className="flex-1 resize-none text-base font-code"
                    />
                </CardContent>
            </Card>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm">
            <div className="flex flex-col items-center gap-1 text-center">
              <h3 className="text-2xl font-bold tracking-tight">No script selected</h3>
              <p className="text-sm text-muted-foreground">Create a new script or select one from the list to begin.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
