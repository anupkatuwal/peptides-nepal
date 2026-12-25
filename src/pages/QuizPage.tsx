import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { HelpCircle, CheckCircle2, XCircle, RotateCcw, Award, ArrowRight } from 'lucide-react';

export const QuizPage: React.FC = () => {
  const { quizQuestions, navigateTo } = useStore();
  const visibleQuestions = quizQuestions.slice(0, 5);
  const [userAnswers, setUserAnswers] = useState<Record<string, 'myth' | 'fact'>>({});

  const handleSelectAnswer = (questionId: string, answer: 'myth' | 'fact') => {
    if (userAnswers[questionId]) return; // already answered
    setUserAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const answeredCount = Object.keys(userAnswers).length;
  const correctCount = visibleQuestions.filter(q => userAnswers[q.id] === q.answer).length;

  const handleReset = () => {
    setUserAnswers({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      
      {/* Page Header */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F3F0EA] text-[#16201B] text-xs font-bold">
          <HelpCircle className="w-4 h-4 text-[#4A5750]" />
          <span>Daily Rotation · 5 Questions</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-[#16201B] tracking-tight">
          Peptide Myth or Fact Quiz
        </h1>
        <p className="text-sm sm:text-base text-[#4A5750] leading-relaxed">
          Five evidence-checked claims rotated fresh each day—test your knowledge against common peptide myths and clinical realities.
        </p>

        {/* Progress & Score Pill */}
        <div className="pt-2 flex items-center justify-center gap-3">
          <span className="px-3.5 py-1 rounded-full bg-[#FFFFFF] border border-[#E2DDD3] text-xs font-bold text-[#16201B]">
            Answered: {answeredCount} / {visibleQuestions.length}
          </span>
          {answeredCount > 0 && (
            <span className="px-3.5 py-1 rounded-full bg-[#10B981]/15 border border-[#184B3C]/45 text-xs font-black text-[#184B3C]">
              Score: {correctCount} Correct
            </span>
          )}
        </div>
      </div>

      {/* Quiz Cards */}
      <div className="space-y-6">
        {visibleQuestions.map((q, idx) => {
          const userAns = userAnswers[q.id];
          const isAnswered = !!userAns;
          const isCorrect = userAns === q.answer;

          return (
            <div
              key={q.id}
              className={`bg-[#FFFFFF] rounded-3xl p-6 sm:p-8 border transition-all ${
                isAnswered
                  ? isCorrect
                    ? 'border-[#184B3C]/45 shadow-md bg-[#10B981]/12/20'
                    : 'border-red-300 shadow-md bg-[#EF4444]/12/20'
                  : 'border-[#E2DDD3] shadow-xs'
              }`}
            >
              {/* Question Number */}
              <div className="flex items-center justify-between text-xs font-bold text-[#4A5750] mb-3">
                <span>Statement #{idx + 1}</span>
                {isAnswered && (
                  <span className={`flex items-center gap-1 font-bold ${isCorrect ? 'text-[#184B3C]' : 'text-[#991B1B]'}`}>
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" /> Correct!
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" /> Incorrect
                      </>
                    )}
                  </span>
                )}
              </div>

              {/* Statement */}
              <h2 className="text-lg sm:text-xl font-bold text-[#16201B] leading-snug mb-5">
                "{q.statement}"
              </h2>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-3 max-w-sm">
                <button
                  disabled={isAnswered}
                  onClick={() => handleSelectAnswer(q.id, 'myth')}
                  className={`py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                    isAnswered
                      ? q.answer === 'myth'
                        ? 'bg-emerald-700 text-white font-black'
                        : userAns === 'myth'
                        ? 'bg-red-600 text-white'
                        : 'bg-[#F3F0EA] text-[#6E7B74] opacity-60'
                      : 'bg-[#FAF8F4] hover:bg-[#F3F0EA] text-[#16201B] border border-[#E2DDD3]'
                  }`}
                >
                  Myth
                </button>

                <button
                  disabled={isAnswered}
                  onClick={() => handleSelectAnswer(q.id, 'fact')}
                  className={`py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                    isAnswered
                      ? q.answer === 'fact'
                        ? 'bg-emerald-700 text-white font-black'
                        : userAns === 'fact'
                        ? 'bg-red-600 text-white'
                        : 'bg-[#F3F0EA] text-[#6E7B74] opacity-60'
                      : 'bg-[#FAF8F4] hover:bg-[#F3F0EA] text-[#16201B] border border-[#E2DDD3]'
                  }`}
                >
                  Fact
                </button>
              </div>

              {/* Explanation Reveal */}
              {isAnswered && (
                <div className="mt-5 pt-4 border-t border-[#E2DDD3] space-y-2 animate-in fade-in duration-200 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#16201B]">
                      Answer: This statement is a{' '}
                      <strong className={`uppercase ${q.answer === 'fact' ? 'text-[#184B3C]' : 'text-[#B45309]'}`}>
                        {q.answer}
                      </strong>.
                    </span>
                  </div>
                  <p className="text-[#4A5750] leading-relaxed">
                    {q.explanation}
                  </p>
                  <p className="text-[11px] text-[#6E7B74] italic">
                    Source: {q.reference}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Completion Score Card */}
      {answeredCount === visibleQuestions.length && (
        <div className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-3xl p-8 text-[#16201B] text-center space-y-4 shadow-md animate-in zoom-in-95">
          <Award className="w-12 h-12 text-[#B45309] mx-auto" />
          <h2 className="text-2xl font-black">
            Quiz Complete! You scored {correctCount} / {visibleQuestions.length}
          </h2>
          <p className="text-sm text-[#4A5750] max-w-md mx-auto">
            {correctCount >= 4
              ? "Exceptional! You have a keen scientific eye for identifying peptide hype and reading research accurately."
              : "Great effort! Peptide marketing can be confusing. Revisit our plain-language research guide to review clinical trial evidence."}
          </p>

          <div className="flex justify-center gap-3 pt-2">
            <button
              onClick={handleReset}
              className="px-5 py-2.5 rounded-xl bg-[#F3F0EA] border border-[#E2DDD3] hover:border-[#184B3C] text-[#16201B] font-bold text-xs flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retake Quiz</span>
            </button>
            <button
              onClick={() => navigateTo('shop')}
              className="px-6 py-2.5 rounded-xl bg-[#184B3C] hover:bg-[#11382D] text-white font-bold text-xs transition-colors flex items-center gap-1.5"
            >
              <span>Browse Catalog</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
