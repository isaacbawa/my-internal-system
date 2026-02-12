import { getResearchEntries } from '@/lib/actions/research';
import ResearchClient from './components/research-client';
import { researchTopicsEnum, researchTiersEnum } from '@/lib/db/schema';

export const dynamic = 'force-dynamic';

interface ResearchPageProps {
  searchParams: {
    q?: string;
    topic?: string;
    tier?: string;
    verified?: string;
    page?: string;
  };
}

export default async function ResearchPage({ searchParams }: ResearchPageProps) {
  const page = Number(searchParams.page) || 1;
  const { entries, totalCount, error } = await getResearchEntries({
    query: searchParams.q,
    topic: searchParams.topic,
    tier: searchParams.tier,
    verified: searchParams.verified,
    page,
  });

  const pageCount = Math.ceil(totalCount / 20);

  return (
    <div className="container mx-auto py-2">
      <ResearchClient
        initialEntries={entries || []}
        pageCount={pageCount}
        error={error}
        topics={researchTopicsEnum.enumValues}
        tiers={researchTiersEnum.enumValues}
      />
    </div>
  );
}
