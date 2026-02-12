import { getScripts } from '@/lib/actions/teleprompter';
import ScriptManager from './components/script-manager';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Terminal } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function TeleprompterPage() {
  const { scripts, error } = await getScripts();

  if (error) {
    return (
      <Alert variant="destructive">
        <Terminal className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return <ScriptManager initialScripts={scripts ?? []} />;
}
