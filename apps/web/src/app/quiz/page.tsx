import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { SiteHeader } from '@/components/SiteHeader';
import { QuizClient } from '@/components/QuizClient';

export const metadata: Metadata = {
  title: 'Kuis Budaya Tanah Batak',
  description: 'Uji pemahaman geografi, aksara Surat Batak, kekerabatan, musik, dan kuliner enam puak lengkap dengan penjelasan bersumber.',
};

export default async function QuizPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const lang = sp.lang === 'en' ? 'en' : 'id';
  const bundle = getServerSeedBundle(lang);

  return (
    <>
      <SiteHeader active="quiz" lang={lang} />
      <main id="main-content" style={{ maxWidth: '900px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <h1 style={{ margin: '0 0 8px' }}>
          {lang === 'en' ? 'Batak Cultural Knowledge Quiz (F-20)' : 'Kuis Budaya Tanah Batak (F-20)'}
        </h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)', maxWidth: '68ch' }}>
          {lang === 'en'
            ? 'Test your knowledge across all six regions with source-cited explanations after submitting.'
            : 'Soal edukatif lintas enam puak mengenai sistem kekerabatan, aksara, sejarah Barus, arsitektur, dan kuliner lengkap dengan rujukan akademik.'}
        </p>
        <QuizClient questions={bundle.quizQuestions} lang={lang} />
      </main>
    </>
  );
}
