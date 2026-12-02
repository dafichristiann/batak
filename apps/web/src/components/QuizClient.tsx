'use client';

import { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import type { QuizQuestionDTO } from '@/lib/data';

export function QuizClient({
  questions,
  lang = 'id',
}: {
  questions: QuizQuestionDTO[];
  lang?: 'id' | 'en';
}) {
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const answeredCount = Object.keys(selected).length;
  const score = questions.filter((q) => {
    const idx = selected[q.slug];
    return idx !== undefined && q.options[idx]?.isCorrect;
  }).length;

  return (
    <div style={{ display: 'grid', gap: '16px' }}>
      {questions.map((q, qIdx) => {
        const chosen = selected[q.slug];
        const correctIdx = q.options.findIndex((o) => o.isCorrect);
        return (
          <article key={q.slug} className="card-surface" style={{ padding: '20px' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
              {lang === 'en' ? `Question ${qIdx + 1}` : `Pertanyaan ${qIdx + 1}`} · Puak {q.puakSlug} · {q.topic}
            </div>
            <h2 style={{ margin: '6px 0 12px', fontSize: '1.08rem' }}>{q.prompt}</h2>
            <div role="radiogroup" aria-label={q.prompt} style={{ display: 'grid', gap: '8px' }}>
              {q.options.map((opt, idx) => {
                const isChosen = chosen === idx;
                return (
                  <label
                    key={opt.label}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      cursor: 'pointer',
                      border: `1px solid ${isChosen ? 'var(--color-accent-primary)' : 'var(--color-border-subtle)'}`,
                      background: isChosen ? 'var(--color-surface-subtle)' : 'transparent',
                    }}
                  >
                    <input
                      type="radio"
                      name={q.slug}
                      checked={isChosen}
                      onChange={() => {
                        setSubmitted(false);
                        setSelected((s) => ({ ...s, [q.slug]: idx }));
                      }}
                    />
                    <span>{opt.label}</span>
                  </label>
                );
              })}
            </div>

            {submitted && (
              <div
                style={{
                  marginTop: '12px',
                  padding: '12px',
                  borderRadius: '10px',
                  background: 'var(--color-surface-subtle)',
                  fontSize: '0.88rem',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontWeight: 700,
                    color: chosen === correctIdx ? 'var(--color-status-success)' : 'var(--color-status-warning)',
                    marginBottom: '4px',
                  }}
                >
                  {chosen === correctIdx ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                  {chosen === correctIdx
                    ? lang === 'en'
                      ? 'Correct!'
                      : 'Jawaban Tepat!'
                    : lang === 'en'
                      ? `Correct answer: ${q.options[correctIdx]?.label}`
                      : `Jawaban benar: ${q.options[correctIdx]?.label}`}
                </div>
                <p style={{ margin: '4px 0' }}>{q.explanation}</p>
                <div style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}>
                  Sumber: {q.sourceCitation}
                </div>
              </div>
            )}
          </article>
        );
      })}

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn-primary"
          disabled={answeredCount === 0}
          onClick={() => setSubmitted(true)}
        >
          {lang === 'en' ? `Check Answers (${answeredCount}/${questions.length})` : `Periksa Jawaban (${answeredCount}/${questions.length})`}
        </button>
        {submitted && (
          <strong style={{ fontSize: '1.05rem' }}>
            {lang === 'en' ? `Score: ${score} / ${questions.length}` : `Skor Anda: ${score} / ${questions.length}`}
          </strong>
        )}
      </div>
    </div>
  );
}
