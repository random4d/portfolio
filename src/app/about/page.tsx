import AboutComponent from '@/components/About/About';
import { client } from '@/libs/client';
import { About, Performance, Exhibition, Work } from '@/types/microcms';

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

    // LOG のリンク先（トップの ?tag=<年>）が空にならないよう、トップと同じ条件で取得した作品の年タグだけを出す
    const worksData = await client.getList<Pick<Work, 'tags'>>({
        endpoint: 'works',
        queries: { limit: 30, fields: 'tags', filters: 'publishedAt[exists]' }
    });
    const tagNames = worksData.contents.flatMap((work) => work.tags?.map((tag) => tag.name) ?? []);
    const logYears = [...new Set(tagNames)]
        .filter((name) => /^\d{4}$/.test(name))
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
            />
        </main>
    );
}
