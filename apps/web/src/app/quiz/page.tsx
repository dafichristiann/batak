import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { resolveLocale } from '@/lib/locale';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { QuizClient } from '@/components/QuizClient';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const lang = resolveLocale(sp.lang);
  return {
    title: lang === 'en' ? 'Batak Cultural Knowledge Quiz · Tanah Batak' : 'Kuis Budaya Tanah Batak · Tanah Batak',
    description:
      lang === 'en'
        ? 'Test your understanding of Batak geography, Surat Batak script, kinship, music, and traditional cuisine with cited explanations.'
        : 'Uji pemahaman geografi, aksara Surat Batak, kekerabatan, musik, dan kuliner enam puak lengkap dengan penjelasan bersumber.',
  };
}

export default async function QuizPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const lang = resolveLocale(sp.lang);
  const bundle = getServerSeedBundle(lang);

  return (
    <>
      <SiteHeader active="quiz" lang={lang} />
      <main id="main-content" style={{ maxWidth: '1180px', margin: '0 auto', padding: '32px 16px 40px' }}>
        <h1 style={{ margin: '0 0 8px' }}>
          {lang === 'en' ? 'Batak Cultural Knowledge Quiz' : 'Kuis Budaya Tanah Batak'}
        </h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)', maxWidth: '68ch' }}>
          {lang === 'en'
            ? 'Test your knowledge across all six regions with source-cited explanations after submitting.'
            : 'Soal edukatif lintas enam puak mengenai sistem kekerabatan, aksara, sejarah Barus, arsitektur, dan kuliner lengkap dengan rujukan akademik.'}
        </p>
        <QuizClient questions={bundle.quizQuestions} lang={lang} />
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
