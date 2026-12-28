import { connection } from 'next/server';
import Projects from '@/components/Projects/Projects';
import { getPublishedWorks, sortByDateDesc, summarizeWork } from '@/libs/works';

export default async function Home() {
  // リクエストごとに描画して、?tag= で絞った結果を最初の HTML に入れる
  await connection();
  const works = await getPublishedWorks();

  return (
    <main>
      <Projects projects={sortByDateDesc(works).map(summarizeWork)} />
    </main>
  );
}
