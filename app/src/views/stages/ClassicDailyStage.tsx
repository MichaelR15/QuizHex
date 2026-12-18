import React, { useEffect, useRef, useState } from 'react';
import type { ActiveGameLaunch, ChatMessage, MatchSummary, PlayerProfile } from '../../types';
import { classicApi, experienceApi, hubApi } from '../../lib/apiClient';
import { RichQuizText } from '../../lib/twemoji';
import { BrandIcon } from '../../components/BrandIcon';
import { RoomChat } from '../../components/RoomChat';
import { KahootChoiceGrid } from './KahootChoiceGrid';
import { sfx } from '../../lib/sfx';

interface ClassicDailyStageProps {
  launch: ActiveGameLaunch;
  profile: PlayerProfile;
  onExit: () => void;
  onFinish: (summary: MatchSummary) => void;
  onToast: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export const ClassicDailyStage: React.FC<ClassicDailyStageProps> = ({
  launch,
  profile,
  onExit,
  onFinish,
  onToast,
}) => {
  const de = profile.lang === 'de';

  // ── MODE A: DAILY QUIZ (/api/experience?mode=daily) ──────────────────
  if (launch.mode === 'daily') {
    return (
      <DailyRunner
        profile={profile}
        de={de}
        onExit={onExit}
        onFinish={onFinish}
        onToast={onToast}
      />
    );
  }

  // ── MODE B: SOLO PRACTICE (/api/experience?mode=practice) ────────────
  if (launch.mode === 'practice') {
    return (
      <PracticeRunner
        launch={launch}
        profile={profile}
        de={de}
        onExit={onExit}
        onFinish={onFinish}
        onToast={onToast}
      />
    );
  }

  // ── MODE C: ASYNC FRIEND CHALLENGE (Q-XXXXXX via /api/health?hub=1) ──
  if (launch.mode === 'challenge') {
    return (
      <ChallengeRunner
        launch={launch}
        profile={profile}
        de={de}
        onExit={onExit}
        onFinish={onFinish}
        onToast={onToast}
      />
    );
  }

  // ── MODE D: CLASSIC MULTIPLAYER / BOT ROOM (/api/game) ───────────────
  return (
    <ClassicRoomRunner
      launch={launch}
      profile={profile}
      de={de}
      onExit={onExit}
      onFinish={onFinish}
      onToast={onToast}
    />
  );
};

// ============================================================================
// 1. Official Daily Quiz Runner
// ============================================================================
const DailyRunner: React.FC<{
  profile: PlayerProfile;
  de: boolean;
  onExit: () => void;
  onFinish: (s: MatchSummary) => void;
  onToast: (m: string, t?: 'info' | 'success' | 'error') => void;
}> = ({ profile, de, onExit, onFinish, onToast }) => {
  const DAILY_MODE_KEY = 'quizhex-v70-daily-reveal';
  const [revealStyle, setRevealStyle] = useState<'suspense' | 'instant'>(() => {
    try {
      return localStorage.getItem(DAILY_MODE_KEY) === 'instant' ? 'instant' : 'suspense';
    } catch {
      return 'suspense';
    }
  });
  const [date, setDate] = useState('');
  const [questions, setQuestions] = useState<any[]>([]);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [pipGrades, setPipGrades] = useState<('hit' | 'miss' | 'locked' | null)[]>([]);
  const [instantReveal, setInstantReveal] = useState<{
    chosen: number;
    correct: number;
    ok: boolean;
    explanation: string | null;
  } | null>(null);
  const [suspenseSummary, setSuspenseSummary] = useState<MatchSummary | null>(null);
  const [suspenseFlipCount, setSuspenseFlipCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const toggleRevealStyle = (mode: 'suspense' | 'instant') => {
    sfx.click();
    setRevealStyle(mode);
    try {
      localStorage.setItem(DAILY_MODE_KEY, mode);
    } catch {}
  };

  useEffect(() => {
    let alive = true;
    experienceApi
      .daily()
      .then((res) => {
        if (!alive) return;
        const qs = res.questions || [];
        setDate(res.date);
        setQuestions(qs);
        setPipGrades(Array.from({ length: qs.length }, () => null));
      })
      .catch((e) => {
        if (alive) {
          onToast(e.message || 'Could not load Daily Quiz', 'error');
          onExit();
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  // Animate sequential 10-pip green/red reveal in Suspense Finale mode
  useEffect(() => {
    if (!suspenseSummary) return;
    const total = suspenseSummary.review.length;
    if (suspenseFlipCount >= total) {
      const doneTimer = setTimeout(() => {
        sfx.fanfare();
        onFinish(suspenseSummary);
      }, 950);
      return () => clearTimeout(doneTimer);
    }
    const stepTimer = setTimeout(() => {
      const item = suspenseSummary.review[suspenseFlipCount];
      if (item?.correct) sfx.correct();
      else sfx.tick();
      setPipGrades((prev) =>
        prev.map((g, i) => (i === suspenseFlipCount ? (item?.correct ? 'hit' : 'miss') : g))
      );
      setSuspenseFlipCount((c) => c + 1);
    }, 125);
    return () => clearTimeout(stepTimer);
  }, [suspenseSummary, suspenseFlipCount]);

  if (loading || !questions.length) {
    return (
      <div className="stage-shell" style={{ display: 'grid', placeItems: 'center' }}>
        <div className="card" style={{ padding: 32 }}>
          <h2>{de ? 'Tagesquiz wird geladen…' : 'Loading Today’s Daily Quiz…'}</h2>
        </div>
      </div>
    );
  }

  const q = questions[idx];
  const qText = de ? q.de?.text || q.text : q.text;
  const qOpts = de ? q.de?.options || q.options : q.options;

  const finalizeDaily = async (finalAnswers: (number | null)[], runSuspenseShow: boolean) => {
    setSubmitting(true);
    try {
      const res = await experienceApi.submitDaily(date, finalAnswers);
      const r = res.result;
      const summary: MatchSummary = {
        mode: 'daily',
        won: r.correct >= 7,
        score: r.correct * 100,
        correct: r.correct,
        total: r.total,
        coinsEarned: 15 + r.correct * 3,
        xpEarned: 40 + r.correct * 15,
        standings: [
          {
            name: profile.name,
            avatar: 'DY',
            score: r.correct * 100,
            isMe: true,
            badge: `${r.correct}/${r.total} Today`,
          },
        ],
        review: (r.review || []).map((item) => ({
          prompt: de ? item.deText || item.text : item.text,
          chosen: item.chosen,
          answer: item.answer,
          correct: item.correct,
          note: item.explanation || undefined,
        })),
      };
      if (runSuspenseShow && !profile.reducedMotion) {
        setSuspenseFlipCount(0);
        setSuspenseSummary(summary);
      } else {
        sfx.fanfare();
        onFinish(summary);
      }
    } catch (e: any) {
      setSubmitting(false);
      onToast(e.message || 'Could not submit Daily Quiz', 'error');
    }
  };

  const handlePick = async (choice: number) => {
    if (submitting || instantReveal !== null || suspenseSummary !== null) return;
    const next = [...answers];
    next[idx] = choice;
    setAnswers(next);

    if (revealStyle === 'instant') {
      try {
        const chk = await experienceApi.checkDaily(date, idx, choice);
        if (chk.ok) sfx.correct();
        else sfx.wrong();
        setPipGrades((prev) => prev.map((g, i) => (i === idx ? (chk.ok ? 'hit' : 'miss') : g)));
        setInstantReveal({
          chosen: choice,
          correct: chk.correct,
          ok: chk.ok,
          explanation: chk.explanation,
        });
        return;
      } catch {
        // Fallback to direct advance if single-check unavailable
      }
    }

    sfx.click();
    setPipGrades((prev) => prev.map((g, i) => (i === idx ? 'locked' : g)));
    if (idx + 1 < questions.length) {
      setIdx(idx + 1);
      return;
    }
    await finalizeDaily(next, true);
  };

  const handleAdvanceFromInstant = async () => {
    setInstantReveal(null);
    if (idx + 1 < questions.length) {
      sfx.click();
      setIdx(idx + 1);
      return;
    }
    const hasLockedPips = pipGrades.some((g) => g === 'locked');
    await finalizeDaily(answers, hasLockedPips);
  };

  return (
    <div className="stage-shell">
      <header className="stage-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span className="v62-chip" style={{ cursor: 'default' }}>
            <BrandIcon name="trophy" size={15} />
            <span>DAILY · {date}</span>
          </span>
          <strong>
            {idx + 1} / {questions.length}
          </strong>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div
            role="group"
            aria-label={de ? 'Auflösungsmodus' : 'Daily reveal mode'}
            style={{
              display: 'inline-flex',
              padding: 3,
              borderRadius: 11,
              background: 'var(--soft)',
              border: '1px solid var(--line)',
              gap: 3,
            }}
          >
            <button
              type="button"
              disabled={submitting || suspenseSummary !== null}
              className={`v62-chip ${revealStyle === 'suspense' ? 'party-live' : ''}`}
              style={{ minHeight: 28, padding: '3px 9px', fontSize: '0.75rem', border: revealStyle === 'suspense' ? undefined : '0' }}
              onClick={() => toggleRevealStyle('suspense')}
            >
              {de ? 'Spannungs-Finale' : 'Suspense Reveal'}
            </button>
            <button
              type="button"
              disabled={submitting || suspenseSummary !== null}
              className={`v62-chip ${revealStyle === 'instant' ? 'party-live' : ''}`}
              style={{ minHeight: 28, padding: '3px 9px', fontSize: '0.75rem', border: revealStyle === 'instant' ? undefined : '0' }}
              onClick={() => toggleRevealStyle('instant')}
            >
              {de ? 'Sofort-Feedback' : 'Instant Reveal'}
            </button>
          </div>

          <button type="button" className="btn btn-secondary btn-sm" onClick={onExit}>
            {de ? 'Abbrechen' : 'Exit'}
          </button>
        </div>
      </header>

      <div className="stage-body no-rail">
        <div style={{ display: 'grid', gap: 16 }}>
          {/* 10-Pip Tactile Progress & Finale Reveal Tracker */}
          <div className="daily-pip-row" role="list" aria-label={de ? '10 Tagesfragen-Fortschritt' : '10-question progress pips'}>
            {questions.map((_, pIdx) => {
              const grade = pipGrades[pIdx];
              const isCurrent = pIdx === idx && suspenseSummary === null;
              const cls =
                grade === 'hit'
                  ? 'hit'
                  : grade === 'miss'
                    ? 'miss'
                    : grade === 'locked'
                      ? 'locked'
                      : isCurrent
                        ? 'current'
                        : '';
              return (
                <div
                  key={pIdx}
                  role="listitem"
                  className={`daily-pip ${cls}`}
                  title={`Question ${pIdx + 1}`}
                >
                  <span>{pIdx + 1}</span>
                  {grade === 'hit' && <span aria-hidden="true">✓</span>}
                  {grade === 'miss' && <span aria-hidden="true">×</span>}
                </div>
              );
            })}
          </div>

          {suspenseSummary ? (
            <section className="card" style={{ textAlign: 'center', padding: '28px 22px', display: 'grid', gap: 14 }}>
              <div className="kicker" style={{ justifyContent: 'center' }}>
                {de ? 'TAGESQUIZ-AUSWERTUNG' : 'TALLYING TODAY’S 10 ANSWERS'}
              </div>
              <h2 style={{ fontSize: '1.85rem' }}>
                {pipGrades.filter((g) => g === 'hit').length} / {questions.length}{' '}
                {de ? 'Richtig!' : 'Correct!'}
              </h2>
              <p className="muted" style={{ fontSize: '0.9rem' }}>
                {de ? 'Öffne das Siegerpodium…' : 'Revealing your daily pips and opening the Final Podium…'}
              </p>
              <div>
                <button
                  type="button"
                  className="btn btn-accent btn-sweep"
                  onClick={() => {
                    sfx.fanfare();
                    onFinish(suspenseSummary);
                  }}
                >
                  <span>{de ? 'Direkt zum Podium →' : 'Open Final Podium →'}</span>
                </button>
              </div>
            </section>
          ) : (
            <section className="card" style={{ display: 'grid', gap: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div className="kicker">{q.category || 'DAILY CHALLENGE'}</div>
                <span className="muted" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                  {revealStyle === 'instant'
                    ? de
                      ? 'Sofort-Auflösung nach jeder Frage'
                      : 'Instant feedback after each pick'
                    : de
                      ? 'Alle 10 Pips enthüllen sich im Finale'
                      : 'All 10 pips flip at the end'}
                </span>
              </div>

              <h2 style={{ fontSize: 'clamp(1.28rem, 2.3vw, 1.7rem)' }}>
                <RichQuizText text={qText} flagSize={38} />
              </h2>

              <KahootChoiceGrid
                options={qOpts}
                chosenIndex={instantReveal ? instantReveal.chosen : null}
                correctIndex={instantReveal ? instantReveal.correct : null}
                disabled={submitting || instantReveal !== null}
                onSelect={handlePick}
              />

              {instantReveal && (
                <div
                  style={{
                    padding: '12px 15px',
                    borderRadius: 13,
                    background: 'var(--soft)',
                    border: `1.5px solid ${instantReveal.ok ? '#26890c' : '#e21b3c'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'grid', gap: 2 }}>
                    <strong style={{ color: instantReveal.ok ? '#26890c' : '#e21b3c' }}>
                      {instantReveal.ok
                        ? de
                          ? 'Volltreffer! (+100 Pkt.)'
                          : 'Correct! (+100 pts)'
                        : `${de ? 'Richtige Antwort:' : 'Correct answer:'} ${qOpts[instantReveal.correct] || ''}`}
                    </strong>
                    {instantReveal.explanation &&
                      instantReveal.explanation.trim().toLowerCase() !==
                        String(qOpts[instantReveal.correct] || '').trim().toLowerCase() && (
                        <span className="muted" style={{ fontSize: '0.84rem' }}>
                          {instantReveal.explanation}
                        </span>
                      )}
                  </div>
                  <button type="button" className="btn btn-accent btn-sm btn-sweep" onClick={handleAdvanceFromInstant}>
                    <span>
                      {idx + 1 < questions.length
                        ? de
                          ? 'Nächste Frage →'
                          : 'Next Question →'
                        : de
                          ? 'Tagesquiz abschließen →'
                          : 'Finish Daily 10 →'}
                    </span>
                  </button>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. Solo Practice & Blitz Runner (/api/experience?mode=practice)
// ============================================================================
const PracticeRunner: React.FC<{
  launch: ActiveGameLaunch;
  profile: PlayerProfile;
  de: boolean;
  onExit: () => void;
  onFinish: (s: MatchSummary) => void;
  onToast: (m: string, t?: 'info' | 'success' | 'error') => void;
}> = ({ launch, profile, de, onExit, onFinish, onToast }) => {
  const [questions, setQuestions] = useState<any[]>([]);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState<number>(launch.practiceBlitz ? 10 : 25);
  const reviewRef = useRef<{ prompt: string; chosen: string; answer: string; correct: boolean; note?: string }[]>([]);

  const windowSec = launch.practiceBlitz ? 10 : 25;

  useEffect(() => {
    let alive = true;
    experienceApi
      .practice(launch.packId || 'mixed', launch.practiceCount || 10, launch.practiceDifficulty || 'mixed')
      .then((res) => {
        if (!alive) return;
        const safe = (res.questions || []).filter(
          (q) => Array.isArray(q.options) && typeof q.correct === 'number'
        );
        setQuestions(safe);
        setSecondsLeft(windowSec);
      })
      .catch((e) => {
        if (alive) {
          onToast(e.message || 'Could not load practice pack', 'error');
          onExit();
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [launch]);

  useEffect(() => {
    if (!questions.length || picked !== null) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          handleAnswer(-1);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [idx, picked, questions.length]);

  if (loading || !questions.length) {
    return (
      <div className="stage-shell" style={{ display: 'grid', placeItems: 'center' }}>
        <div className="card" style={{ padding: 32 }}>
          <h2>{de ? 'Trainingspaket wird geladen…' : 'Loading Practice Pack…'}</h2>
        </div>
      </div>
    );
  }

  const q = questions[idx];
  const qText = de ? q.de?.text || q.text : q.text;
  const qOpts = de ? q.de?.options || q.options : q.options;

  function handleAnswer(choice: number) {
    if (picked !== null) return;
    setPicked(choice);
    const ok = choice === q.correct;
    if (ok) {
      sfx.correct();
      setScore((s) => s + 100 + secondsLeft * 10);
      setCorrectCount((c) => c + 1);
    } else {
      sfx.wrong();
    }
    reviewRef.current.push({
      prompt: qText,
      chosen: choice >= 0 && qOpts[choice] ? qOpts[choice] : de ? 'Zeit abgelaufen' : 'Timed out',
      answer: qOpts[q.correct] || '',
      correct: ok,
      note: (de ? q.deExplanation : q.explanation) || undefined,
    });
  }

  const advance = () => {
    if (idx + 1 < questions.length) {
      setIdx(idx + 1);
      setPicked(null);
      setSecondsLeft(windowSec);
    } else {
      sfx.fanfare();
      onFinish({
        mode: 'practice',
        packId: launch.packId,
        won: correctCount >= Math.ceil(questions.length * 0.6),
        score,
        correct: correctCount,
        total: questions.length,
        coinsEarned: 10 + correctCount * 2,
        xpEarned: 25 + correctCount * 10,
        standings: [
          {
            name: profile.name,
            avatar: 'PR',
            score,
            isMe: true,
            badge: `${correctCount}/${questions.length}`,
          },
        ],
        review: reviewRef.current,
      });
    }
  };

  return (
    <div className="stage-shell">
      <header className="stage-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="v62-chip" style={{ cursor: 'default' }}>
            <BrandIcon name="book" size={15} />
            <span>{launch.practiceBlitz ? 'BLITZ 10S' : 'PRACTICE'}</span>
          </span>
          <strong>
            {idx + 1} / {questions.length} · {score} pts
          </strong>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="v62-chip" style={{ cursor: 'default' }}>
            <BrandIcon name="clock" size={14} />
            <span>{secondsLeft}s</span>
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onExit}>
            {de ? 'Beenden' : 'Exit'}
          </button>
        </div>
      </header>

      <div className="stage-body no-rail">
        <div style={{ display: 'grid', gap: 16 }}>
          <div className="timer-track">
            <div
              className="timer-fill"
              style={{ width: `${(secondsLeft / windowSec) * 100}%`, background: 'var(--green)' }}
            />
          </div>
          <section className="card" style={{ display: 'grid', gap: 18 }}>
            <div className="kicker">{q.category}</div>
            <h2 style={{ fontSize: 'clamp(1.25rem, 2.2vw, 1.65rem)' }}>
              <RichQuizText text={qText} flagSize={36} />
            </h2>
            <KahootChoiceGrid
              options={qOpts}
              chosenIndex={picked}
              correctIndex={picked !== null ? q.correct : null}
              disabled={picked !== null}
              onSelect={handleAnswer}
            />
            {picked !== null && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ display: 'grid', gap: 3 }}>
                  {picked === -1 && (
                    <strong style={{ color: '#e21b3c', fontSize: '0.9rem' }}>
                      {de
                        ? `Zeit abgelaufen! Richtig: ${qOpts[q.correct] || ''}`
                        : `Time’s up! Correct answer: ${qOpts[q.correct] || ''}`}
                    </strong>
                  )}
                  {(() => {
                    const expl = (de ? q.deExplanation : q.explanation) || '';
                    const ans = qOpts[q.correct] || '';
                    if (!expl || expl.trim().toLowerCase() === ans.trim().toLowerCase()) return null;
                    return (
                      <span className="muted" style={{ fontSize: '0.88rem' }}>
                        {expl}
                      </span>
                    );
                  })()}
                </div>
                <button type="button" className="btn btn-accent btn-sweep" onClick={advance}>
                  <span>{idx + 1 < questions.length ? (de ? 'Weiter →' : 'Next →') : de ? 'Auswertung' : 'Finish'}</span>
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. Async Friend Challenge Runner (Q-XXXXXX)
// ============================================================================
const ChallengeRunner: React.FC<{
  launch: ActiveGameLaunch;
  profile: PlayerProfile;
  de: boolean;
  onExit: () => void;
  onFinish: (s: MatchSummary) => void;
  onToast: (m: string, t?: 'info' | 'success' | 'error') => void;
}> = ({ launch, profile, de, onExit, onFinish, onToast }) => {
  const [token, setToken] = useState('');
  const [state, setState] = useState<any>(null);

  useEffect(() => {
    let alive = true;
    const code = launch.challengeCode || launch.joinCode || '';
    hubApi
      .challengeJoin(code, profile.name)
      .then((res) => {
        if (!alive) return;
        setToken(res.token);
        setState(res.state);
      })
      .catch((e) => {
        if (alive) {
          onToast(e.message || 'Challenge unavailable', 'error');
          onExit();
        }
      });
    return () => {
      alive = false;
    };
  }, [launch]);

  useEffect(() => {
    if (!state?.me?.finished) return;
    const results = state.results || [];
    const won =
      results.length > 1
        ? !!results[0]?.isMe
        : (state.me.score || 0) >= Math.ceil((state.total || 10) * 0.7);
    if (won) sfx.fanfare();
    onFinish({
      mode: 'challenge',
      packId: state.pack,
      roomCode: state.code,
      won,
      score: (state.me.score || 0) * 100,
      correct: state.me.score || 0,
      total: state.total || 10,
      coinsEarned: 12 + (state.me.score || 0) * 2,
      xpEarned: 30 + (state.me.score || 0) * 10,
      standings: results.map((r: any) => ({
        name: r.name,
        avatar: 'CH',
        score: r.score * 100,
        isMe: !!r.isMe,
        badge: `${r.score}/${state.total || 10} · ${r.seconds}s`,
      })),
      review: (state.review || []).map((item: any) => ({
        prompt: de ? item.deText || item.text : item.text,
        chosen: de ? item.deChosen || item.chosen : item.chosen,
        answer: de ? item.deAnswer || item.answer : item.answer,
        correct: !!item.correct,
      })),
    });
  }, [state?.me?.finished]);

  if (!state || !state.question) {
    return (
      <div className="stage-shell" style={{ display: 'grid', placeItems: 'center' }}>
        <div className="card" style={{ padding: 32 }}>
          <h2>{de ? 'Freundes-Duell startet…' : 'Joining Friend Challenge…'}</h2>
        </div>
      </div>
    );
  }

  const q = state.question;
  return (
    <div className="stage-shell">
      <header className="stage-topbar">
        <strong>
          Q-{state.code} · {state.me.index + 1}/{state.total}
        </strong>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onExit}>
          {de ? 'Beenden' : 'Exit'}
        </button>
      </header>
      <div className="stage-body no-rail">
        <section className="card" style={{ display: 'grid', gap: 18 }}>
          <h2 style={{ fontSize: '1.5rem' }}>
            <RichQuizText text={de ? q.de?.text || q.text : q.text} flagSize={36} />
          </h2>
          <KahootChoiceGrid
            options={de ? q.de?.options || q.options : q.options}
            onSelect={async (choice) => {
              sfx.click();
              const res = await hubApi.challengeAnswer(state.code, token, state.me.index, choice);
              setState(res.state);
            }}
          />
        </section>
      </div>
    </div>
  );
};

// ============================================================================
// 4. Classic Multiplayer & Bot Room Runner (/api/game)
// ============================================================================
const ClassicRoomRunner: React.FC<{
  launch: ActiveGameLaunch;
  profile: PlayerProfile;
  de: boolean;
  onExit: () => void;
  onFinish: (s: MatchSummary) => void;
  onToast: (m: string, t?: 'info' | 'success' | 'error') => void;
}> = ({ launch, profile, de, onExit, onFinish, onToast }) => {
  const [token, setToken] = useState(launch.existingToken || '');
  const [state, setState] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [multiDraft, setMultiDraft] = useState<number[]>([]);
  const [typedDraft, setTypedDraft] = useState('');
  const [wagerAmt, setWagerAmt] = useState(100);
  const [nowMs, setNowMs] = useState(Date.now());
  const finishedRef = useRef(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (launch.joinCode && launch.existingToken) {
          const res = await classicApi.call({ action: 'state', code: launch.joinCode, token: launch.existingToken });
          if (alive) {
            setToken(launch.existingToken);
            setState(res.state);
          }
        } else if (launch.joinCode) {
          const res = await classicApi.call({
            action: 'join',
            code: launch.joinCode,
            name: profile.name,
            avatar: profile.avatar,
            password: launch.roomPassword || '',
            spectator: launch.asSpectator === true,
          });
          if (alive) {
            setToken(res.token);
            setState(res.state);
          }
        } else {
          const created = await classicApi.call({
            action: 'create',
            name: profile.name,
            avatar: profile.avatar,
            duration: launch.classicDuration || profile.defaultTimer || 20,
            visibility: launch.classicVisibility || 'private',
            approval: launch.classicApproval === true,
            password: launch.roomPassword || '',
          });
          const tk = created.token;
          const code = created.state.code;
          await classicApi.call({
            action: 'config',
            code,
            token: tk,
            powers: launch.classicPowers !== false,
            wager: launch.classicWager !== false,
            mystery: true,
          });
          if (launch.customQuiz) {
            await classicApi.call({
              action: 'custom',
              code,
              token: tk,
              title: launch.customQuiz.title,
              questions: launch.customQuiz.questions,
            });
            await classicApi.call({ action: 'packVote', code, token: tk, pack: 'custom' });
          } else {
            await classicApi.call({ action: 'packVote', code, token: tk, pack: launch.packId || 'mixed' });
            await classicApi.call({ action: 'vote', code, token: tk, count: 10 });
          }

          if (launch.solo) {
            await classicApi.call({ action: 'addBot', code, token: tk });
            await classicApi.call({ action: 'addBot', code, token: tk });
            const started = await classicApi.call({
              action: 'start',
              code,
              token: tk,
              customAll: !!launch.customQuiz,
            });
            if (alive) {
              setToken(tk);
              setState(started.state);
            }
          } else if (alive) {
            const latest = await classicApi.call({ action: 'state', code, token: tk });
            setToken(tk);
            setState(latest.state);
          }
        }
      } catch (e: any) {
        if (alive) {
          onToast(e.message || 'Could not open Classic room', 'error');
          onExit();
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [launch]);

  useEffect(() => {
    setMultiDraft([]);
    setTypedDraft('');
  }, [state?.index]);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!state?.code || !token || state?.phase === 'finished') return;
    const id = setInterval(async () => {
      try {
        const res = await classicApi.call({ action: 'state', code: state.code, token });
        setState(res.state);
      } catch {}
    }, 1000);
    return () => clearInterval(id);
  }, [state?.code, state?.phase, token]);

  useEffect(() => {
    if (!state || state.phase !== 'finished' || finishedRef.current) return;
    finishedRef.current = true;
    const mePl = (state.players || []).find((p: any) => p.isMe);
    const won = Array.isArray(state.winners) && state.winners.includes(mePl?.name);
    if (won) sfx.fanfare();
    const rev = state.review || [];
    const corr = rev.filter((x: any) => x.correct).length;

    onFinish({
      mode: 'classic',
      packId: state.pack,
      roomCode: state.code,
      won,
      score: mePl?.score ?? 0,
      correct: corr,
      total: Math.max(1, state.total || rev.length || 10),
      coinsEarned: 14 + corr * 3 + (won ? 16 : 0),
      xpEarned: 35 + corr * 12,
      standings: (state.players || []).map((p: any) => ({
        name: p.name,
        avatar: p.bot ? 'BT' : 'CL',
        score: p.score,
        isMe: !!p.isMe,
        badge: p.streak > 1 ? `${p.streak}x Streak` : undefined,
      })),
      review: rev.map((r: any) => ({
        prompt: de ? r.deText || r.text : r.text,
        chosen: r.chosen,
        answer: r.answer,
        correct: !!r.correct,
        note: r.explanation || undefined,
      })),
    });
  }, [state?.phase]);

  if (loading || !state) {
    return (
      <div className="stage-shell" style={{ display: 'grid', placeItems: 'center' }}>
        <div className="card" style={{ padding: 32 }}>
          <h2>{de ? 'Klassischer Raum startet…' : 'Opening Classic Trivia Stage…'}</h2>
        </div>
      </div>
    );
  }

  const q = state.question;
  const remainingSec = state.deadline ? Math.max(0, Math.ceil((state.deadline - nowMs) / 1000)) : 0;
  const chatMessages: ChatMessage[] = (state.chat?.messages || []).map((m: any) => ({
    id: String(m.id),
    name: m.name,
    avatar: 'CL',
    text: m.text,
    at: m.at,
    isMe: !!m.isMe,
  }));

  return (
    <div className="stage-shell">
      <header className="stage-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span className="v62-chip" style={{ cursor: 'default' }}>
            <BrandIcon name="controller" size={15} />
            <span>C-{state.code}</span>
          </span>
          {state.phase !== 'lobby' && (
            <strong>
              {state.index + 1} / {state.total}
            </strong>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {state.isHost && state.phase === 'question' && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={async () => {
                const res = await classicApi.call({ action: 'skip', code: state.code, token, game: state.game });
                setState(res.state);
              }}
            >
              {de ? 'Auflösen' : 'Reveal Now'}
            </button>
          )}
          {state.isHost && state.phase === 'reveal' && (
            <button
              type="button"
              className="btn btn-accent btn-sm"
              onClick={async () => {
                const res = await classicApi.call({ action: 'next', code: state.code, token, game: state.game });
                setState(res.state);
              }}
            >
              {de ? 'Nächste →' : 'Next →'}
            </button>
          )}
          {remainingSec > 0 && state.phase === 'question' && (
            <span className="v62-chip" style={{ cursor: 'default' }}>
              <BrandIcon name="clock" size={14} />
              <span>{remainingSec}s</span>
            </span>
          )}
          <button type="button" className="btn btn-secondary btn-sm" onClick={onExit}>
            {de ? 'Verlassen' : 'Exit'}
          </button>
        </div>
      </header>

      <div className="stage-body">
        <div style={{ display: 'grid', gap: 16 }}>
          {state.phase === 'lobby' && (
            <section className="card" style={{ display: 'grid', gap: 16 }}>
              <div className="section-head">
                <div>
                  <div className="kicker">CLASSIC ROOM PIN · C-{state.code}</div>
                  <h2 style={{ fontSize: '1.5rem' }}>
                    {state.players.length}{' '}
                    {state.players.length === 1
                      ? de
                        ? 'Spieler im Raum'
                        : 'Player Ready'
                      : de
                        ? 'Spieler im Raum'
                        : 'Players Ready'}
                  </h2>
                </div>
                {state.isHost && (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={async () => {
                        const res = await classicApi.call({ action: 'addBot', code: state.code, token });
                        setState(res.state);
                      }}
                    >
                      <BrandIcon name="bot" size={15} />
                      <span>{de ? '+ KI-Rivale' : '+ Add Rival Bot'}</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-accent btn-sweep"
                      onClick={async () => {
                        sfx.launch();
                        const res = await classicApi.call({ action: 'start', code: state.code, token, game: state.game });
                        setState(res.state);
                      }}
                    >
                      <BrandIcon name="play" size={15} />
                      <span>{de ? 'Runde starten!' : 'Start Quiz!'}</span>
                    </button>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {[10, 20, 30].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    className={`v62-chip ${state.me?.vote === cnt ? 'party-live' : ''}`}
                    onClick={async () => {
                      const res = await classicApi.call({ action: 'vote', code: state.code, token, count: cnt });
                      setState(res.state);
                    }}
                  >
                    {cnt} {de ? 'Fragen' : 'Questions'}
                  </button>
                ))}
              </div>
            </section>
          )}

          {(state.phase === 'question' || state.phase === 'reveal') && q && (
            <section className="card" style={{ display: 'grid', gap: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span className="kicker">{q.category}</span>
                  {q.double && <span className="voter-chip">2X DOUBLE POINTS!</span>}
                  {state.me?.shield && (
                    <span className="voter-chip" style={{ borderColor: '#1368ce', color: '#1368ce' }}>
                      {de ? 'Schild aktiv ✓' : 'Shield Active ✓'}
                    </span>
                  )}
                  {state.me?.boost && (
                    <span className="voter-chip" style={{ borderColor: '#26890c', color: '#26890c' }}>
                      2x Boost ✓
                    </span>
                  )}
                  {state.phase === 'question' && nowMs < (state.opensAt || 0) && (
                    <span className="voter-chip" style={{ background: 'color-mix(in srgb, var(--spark) 35%, var(--white))' }}>
                      {de ? 'Bereit machen…' : 'Get ready…'} {Math.max(1, Math.ceil(((state.opensAt || 0) - nowMs) / 1000))}s
                    </span>
                  )}
                </div>

                {/* Classic Tactical Power-Ups */}
                {state.phase === 'question' && state.config?.powers && state.me?.choice === null && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {(
                      [
                        ['fifty', '50/50'],
                        ['double', '2x Boost'],
                        ['time', '+5s'],
                        ['shield', 'Shield'],
                      ] as const
                    ).map(([pw, lbl]) => (
                      <button
                        key={pw}
                        type="button"
                        disabled={!!state.me?.powers?.[pw] || nowMs < (state.opensAt || 0)}
                        className="v62-chip"
                        style={{ minHeight: 30, padding: '3px 9px', fontSize: '0.75rem' }}
                        onClick={async () => {
                          try {
                            const res = await classicApi.call({
                              action: 'power',
                              code: state.code,
                              token,
                              game: state.game,
                              power: pw,
                            });
                            sfx.vote();
                            setState(res.state);
                          } catch (e: any) {
                            onToast(e.message || 'Power unavailable', 'info');
                          }
                        }}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Wager Round Slider */}
              {state.phase === 'question' && q.wagerRound && state.me?.choice === null && (state.me?.availableScore || 0) >= 50 && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: 13,
                    background: 'var(--soft)',
                    border: '1px solid var(--green)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <strong style={{ fontSize: '0.84rem' }}>
                    WAGER ROUND {state.me?.wager > 0 ? `(Staked ${state.me.wager} ✓)` : ':'}
                  </strong>
                  <input
                    type="range"
                    min={0}
                    max={Math.min(500, state.me.availableScore)}
                    step={50}
                    value={Math.min(wagerAmt, state.me.availableScore)}
                    onChange={(e) => setWagerAmt(Number(e.target.value))}
                    style={{ flex: 1, accentColor: 'var(--green)' }}
                  />
                  <button
                    type="button"
                    className="btn btn-gold btn-sm"
                    disabled={state.me?.wager === Math.min(wagerAmt, 500, state.me.availableScore)}
                    onClick={async () => {
                      const amt = Math.min(wagerAmt, 500, state.me.availableScore);
                      const res = await classicApi.call({
                        action: 'wager',
                        code: state.code,
                        token,
                        game: state.game,
                        amount: amt,
                      });
                      sfx.vote();
                      setState(res.state);
                      onToast(de ? `${amt} Pkt. gewettet!` : `Staked ${amt} pts on this round!`, 'success');
                    }}
                  >
                    {state.me?.wager === Math.min(wagerAmt, 500, state.me.availableScore) && state.me?.wager > 0
                      ? `Staked ${state.me.wager} ✓`
                      : `Stake ${Math.min(wagerAmt, 500, state.me.availableScore)}`}
                  </button>
                </div>
              )}

              <h2 style={{ fontSize: 'clamp(1.25rem, 2.2vw, 1.65rem)' }}>
                <RichQuizText text={de ? q.de?.text || q.text : q.text} flagSize={36} />
              </h2>

              {['typed', 'estimate'].includes(q.kind) ? (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!typedDraft.trim() || nowMs < (state.opensAt || 0)) return;
                    const val = q.kind === 'estimate' ? Number(typedDraft) : typedDraft.trim();
                    const res = await classicApi.call({
                      action: 'answer',
                      code: state.code,
                      token,
                      game: state.game,
                      index: state.index,
                      choice: val,
                    });
                    setState(res.state);
                  }}
                  style={{ display: 'flex', gap: 10 }}
                >
                  <input
                    className="field"
                    type={q.kind === 'estimate' ? 'number' : 'text'}
                    disabled={state.phase === 'reveal' || state.me?.choice !== null || nowMs < (state.opensAt || 0)}
                    placeholder={q.kind === 'estimate' ? 'Enter number…' : 'Type your answer…'}
                    value={typedDraft}
                    onChange={(e) => setTypedDraft(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="btn btn-accent"
                    disabled={state.phase === 'reveal' || state.me?.choice !== null || nowMs < (state.opensAt || 0)}
                  >
                    {de ? 'Senden' : 'Submit'}
                  </button>
                </form>
              ) : ['multi', 'order', 'match'].includes(q.kind) ? (
                <div style={{ display: 'grid', gap: 12 }}>
                  <KahootChoiceGrid
                    options={de ? q.de?.options || q.options : q.options}
                    chosenIndex={state.me?.choice ?? multiDraft}
                    correctIndex={state.phase === 'reveal' ? q.correct : null}
                    disabled={state.phase === 'reveal' || state.me?.choice !== null || nowMs < (state.opensAt || 0)}
                    onSelect={(idx) => {
                      if (nowMs < (state.opensAt || 0)) return;
                      setMultiDraft((prev) =>
                        prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
                      );
                    }}
                  />
                  {state.phase === 'question' && state.me?.choice === null && (
                    <button
                      type="button"
                      className="btn btn-accent btn-sweep"
                      disabled={multiDraft.length < 2 || nowMs < (state.opensAt || 0)}
                      onClick={async () => {
                        const res = await classicApi.call({
                          action: 'answer',
                          code: state.code,
                          token,
                          game: state.game,
                          index: state.index,
                          choice: multiDraft,
                        });
                        setState(res.state);
                      }}
                    >
                      {de ? `Auswahl bestätigen (${multiDraft.length})` : `Submit Selection (${multiDraft.length})`}
                    </button>
                  )}
                </div>
              ) : (
                <KahootChoiceGrid
                  options={de ? q.de?.options || q.options : q.options}
                  chosenIndex={state.me?.choice}
                  correctIndex={state.phase === 'reveal' ? q.correct : null}
                  hiddenIndices={state.me?.hidden || []}
                  disabled={
                    state.phase === 'reveal' ||
                    state.me?.choice !== null ||
                    nowMs < (state.opensAt || 0)
                  }
                  onSelect={async (choice) => {
                    sfx.click();
                    try {
                      const res = await classicApi.call({
                        action: 'answer',
                        code: state.code,
                        token,
                        game: state.game,
                        index: state.index,
                        choice,
                      });
                      setState(res.state);
                    } catch (e: any) {
                      onToast(e.message || 'Wait for prompt to open', 'info');
                    }
                  }}
                />
              )}

              {state.phase === 'reveal' && (() => {
                const answerText =
                  q.display ||
                  (q.kind === 'estimate' && q.correct != null
                    ? String(q.correct)
                    : (Array.isArray(q.correct) ? q.correct : [q.correct])
                        .map((i: number) => (de ? q.de?.options?.[i] : q.options?.[i]))
                        .filter(Boolean)
                        .join(' · '));
                const expl = (de ? q.deExplanation : q.explanation) || '';
                const showExpl = expl && expl.trim().toLowerCase() !== String(answerText).trim().toLowerCase();
                return (
                  <div
                    style={{
                      padding: '12px 15px',
                      borderRadius: 13,
                      background: 'var(--soft)',
                      border: '1px solid var(--line)',
                    }}
                  >
                    <strong>
                      {state.me?.correct
                        ? `+${state.me?.points || 0} pts!${
                            ['estimate', 'typed', 'order', 'match'].includes(q.kind) && answerText
                              ? ` · ${de ? 'Exakt:' : 'Actual:'} ${answerText}`
                              : ''
                          }`
                        : `${state.me?.shield ? (de ? 'Schild aktiv (+0) · ' : 'Shield blocked penalty (+0) · ') : ''}${
                            de ? 'Antwort:' : 'Answer:'
                          } ${answerText}`}
                    </strong>
                    {showExpl && (
                      <p className="muted" style={{ fontSize: '0.85rem', marginTop: 4 }}>
                        {expl}
                      </p>
                    )}
                  </div>
                );
              })()}
            </section>
          )}
        </div>

        {/* Scoreboard + Room Chat Rail */}
        <div style={{ display: 'grid', gap: 14 }}>
          <section className="card" style={{ display: 'grid', gap: 8 }}>
            <div className="kicker">LIVE STANDINGS</div>
            {(state.players || []).map((pl: any) => (
              <div
                key={pl.name}
                style={{
                  padding: '8px 11px',
                  borderRadius: 11,
                  background: pl.isMe ? 'color-mix(in srgb, var(--green) 11%, var(--white))' : 'var(--soft)',
                  border: pl.isMe ? '2px solid var(--green)' : '1px solid var(--line)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <BrandIcon name={pl.bot ? 'bot' : 'user'} size={14} />
                  <strong style={{ fontSize: '0.88rem' }}>{pl.name}</strong>
                </div>
                <strong>{pl.score}</strong>
              </div>
            ))}
          </section>

          <RoomChat
            compact
            de={de}
            messages={chatMessages}
            onSend={async (msg) => {
              try {
                const res = await classicApi.call({ action: 'chat', code: state.code, token, message: msg });
                setState(res.state);
              } catch (e: any) {
                onToast(e.message || 'Chat cooldown', 'info');
              }
            }}
          />
        </div>
      </div>
    </div>
  );
};
