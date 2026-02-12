'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { scripts, type Script } from '@/lib/db/schema';
import { scriptSchema } from '@/lib/validators';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

export async function getScripts() {
  try {
    const allScripts = await db.query.scripts.findMany({
      orderBy: (scripts, { desc }) => [desc(scripts.updatedAt)],
    });
    return { scripts: allScripts };
  } catch (error) {
    console.warn(`[Mock Data] Database query for scripts failed. Serving mock data. Error: ${error}`);
    const mockScripts: Script[] = [
        { id: 1, title: 'Welcome to NewsDesk', content: 'This is a sample script. Your real scripts will be loaded from the database once it is connected and migrated successfully.', createdAt: new Date(), updatedAt: new Date() },
        { id: 2, title: 'Teleprompter Guide', content: 'You can use **bolded text** for emphasis. \n\nUse double line breaks for pauses in the script.', createdAt: new Date(), updatedAt: new Date() },
    ];
    return { scripts: mockScripts };
  }
}

export async function getScriptById(id: number) {
  try {
    const script = await db.query.scripts.findFirst({
      where: eq(scripts.id, id),
    });
    return { script };
  } catch (error) {
    return { error: 'Failed to fetch script.' };
  }
}

export async function createScript(values: z.infer<typeof scriptSchema>) {
  const validatedFields = scriptSchema.safeParse(values);

  if (!validatedFields.success) {
    return { error: 'Invalid fields.' };
  }

  const { title, content } = validatedFields.data;

  try {
    const [newScript] = await db
      .insert(scripts)
      .values({ title, content })
      .returning();
    revalidatePath('/teleprompter');
    return { script: newScript };
  } catch (error) {
    return { error: 'Failed to create script.' };
  }
}

export async function updateScript(values: z.infer<typeof scriptSchema>) {
  const validatedFields = scriptSchema.safeParse(values);

  if (!validatedFields.success || !values.id) {
    return { error: 'Invalid fields or missing ID.' };
  }

  const { id, title, content } = validatedFields.data;

  try {
    const [updatedScript] = await db
      .update(scripts)
      .set({ title, content, updatedAt: new Date() })
      .where(eq(scripts.id, id))
      .returning();
    revalidatePath('/teleprompter');
    return { script: updatedScript };
  } catch (error) {
    return { error: 'Failed to update script.' };
  }
}

export async function deleteScript(id: number) {
  try {
    await db.delete(scripts).where(eq(scripts.id, id));
    revalidatePath('/teleprompter');
    return { success: true };
  } catch (error) {
    return { error: 'Failed to delete script.' };
  }
}
