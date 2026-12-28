import AboutComponent from '@/components/About/About';
import { client } from '@/libs/client';
import { getPublishedWorks } from '@/libs/works';
import { isYearTag } from '@/libs/tags';
import { About, Performance, Exhibition } from '@/types/microcms';

export const revalidate = 60;

const LOG_START_YEAR = 2020;

export default async function AboutPage() {
    const aboutData = await client.getObject<About>({
        endpoint: 'about',
    });

    const exhibitionData = await client.getList<Exhibition>({
        endpoint: 'exhibition',
        queries: { limit: 100, filters: 'publishedAt[exists]' }
    });

    const performanceData = await client.getList<Performance>({
        endpoint: 'performance',
        queries: { limit: 100, filters: 'publishedAt[exists]' }
    });

    // タグのリンク先（トップの ?tag=）が空にならないよう、トップと同じ公開作品からタグを作る
    const works = await getPublishedWorks();
    const tagNames = works.flatMap((work) => work.tags?.map((tag) => tag.name) ?? []);
    const logYears = [...new Set(tagNames)]
        .filter(isYearTag)
        .map(Number)
        .filter((year) => year >= LOG_START_YEAR)
        .sort((a, b) => b - a);

    return (
        <main>
            <AboutComponent
                data={aboutData}
                exhibitions={exhibitionData.contents}
                performances={performanceData.contents}
                logYears={logYears}
                works={works}
            />
        </main>
    );
}
