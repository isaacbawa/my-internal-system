'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { researchEntries } from '@/lib/db/schema';
import { researchEntrySchema } from '@/lib/validators';
import { and, eq, ilike, or, desc } from 'drizzle-orm';
import { z } from 'zod';

export async function getResearchEntries({
  query,
  topic,
  tier,
  verified,
  page = 1,
  pageSize = 20,
}: {
  query?: string;
  topic?: string;
  tier?: string;
  verified?: string;
  page?: number;
  pageSize?: number;
}) {
  try {
    const whereClauses = [];
    if (query) {
      whereClauses.push(or(
        ilike(researchEntries.title, `%${query}%`),
        ilike(researchEntries.content, `%${query}%`),
        ilike(researchEntries.source, `%${query}%`)
      ));
    }
    if (topic) {
      whereClauses.push(eq(researchEntries.topic, topic as any));
    }
    if (tier) {
      whereClauses.push(eq(researchEntries.tier, tier as any));
    }
    if (verified) {
      whereClauses.push(eq(researchEntries.verified, verified === 'true'));
    }

    const entries = await db.query.researchEntries.findMany({
      where: and(...whereClauses),
      orderBy: [desc(researchEntries.createdAt)],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });
    
    const countResult = await db.select({count: researchEntries.id}).from(researchEntries).where(and(...whereClauses));
    const totalCount = countResult.length;

    return { entries, totalCount };
  } catch (error) {
    console.error(error);
    return { error: 'Failed to fetch research entries.' };
  }
}

export async function getResearchEntryById(id: number) {
  try {
    const entry = await db.query.researchEntries.findFirst({
      where: eq(researchEntries.id, id),
    });
    return { entry };
  } catch (error) {
    return { error: 'Failed to fetch entry.' };
  }
}

export async function createResearchEntry(values: z.infer<typeof researchEntrySchema>) {
  const validatedFields = researchEntrySchema.safeParse(values);

  if (!validatedFields.success) {
    return { error: 'Invalid fields.' };
  }

  try {
    const [newEntry] = await db
      .insert(researchEntries)
      .values(validatedFields.data)
      .returning();
    revalidatePath('/research');
    return { entry: newEntry };
  } catch (error) {
    return { error: 'Failed to create entry.' };
  }
}

export async function updateResearchEntry(values: z.infer<typeof researchEntrySchema>) {
  const validatedFields = researchEntrySchema.safeParse(values);

  if (!validatedFields.success || !values.id) {
    return { error: 'Invalid fields or missing ID.' };
  }
  
  const { id, ...updateData } = validatedFields.data;

  try {
    const [updatedEntry] = await db
      .update(researchEntries)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(researchEntries.id, id))
      .returning();
    revalidatePath('/research');
    return { entry: updatedEntry };
  } catch (error) {
    return { error: 'Failed to update entry.' };
  }
}

export async function deleteResearchEntry(id: number) {
  try {
    await db.delete(researchEntries).where(eq(researchEntries.id, id));
    revalidatePath('/research');
    return { success: true };
  } catch (error) {
    return { error: 'Failed to delete entry.' };
  }
}

export async function toggleResearchEntryVerification(id: number, verified: boolean) {
    try {
        await db.update(researchEntries).set({ verified }).where(eq(researchEntries.id, id));
        revalidatePath('/research');
        return { success: true };
    } catch (error) {
        return { error: 'Failed to update verification status.' };
    }
}
