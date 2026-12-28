import { connection } from 'next/server';
import Projects from '@/components/Projects/Projects';
import { getPublishedWorks, toWorkCard } from '@/libs/works';

export default async function Home() {
  // リクエストごとに描画して、?tag= で絞った結果を最初の HTML に入れる
  await connection();

  return (
    <main>
      <Projects projects={(await getPublishedWorks()).map(toWorkCard)} />
    </main>
  );
}
