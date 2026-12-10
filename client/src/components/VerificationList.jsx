import { useState, useEffect } from 'react';

export default function VerificationList({
  questions = [],
  readOnly = false,
  values = {},
  answers: answersArray = [],
  onChange
}) {
  const normalizedQuestions = (questions || []).map((q, idx) => {
    if (typeof q === 'string') {
      return {
        _id: `q-${idx}`,
        question: q,
        type: 'text',
        required: true
      };
    }
    return {
      _id: q._id || `q-${idx}`,
      type: q.type || 'text',
      required: q.required !== false,
      ...q
    };
  });

  const buildInitialMap = () => {
    const initial = {};
    normalizedQuestions.forEach((q, idx) => {
      if (values && values[q.question] !== undefined) {
        initial[q.question] = values[q.question];
      } else if (Array.isArray(answersArray) && answersArray[idx] !== undefined) {
        initial[q.question] = answersArray[idx];
      } else {
        initial[q.question] = '';
      }
    });
    return initial;
  };

  const [answers, setAnswers] = useState(buildInitialMap);

  useEffect(() => {
    setAnswers(buildInitialMap());
  }, [questions, values, answersArray]);

  const handleAnswerChange = (question, answer) => {
    setAnswers((prev) => ({ ...prev, [question]: answer }));
    if (onChange) {
      onChange(question, answer);
    }
  };

  const handleCheckboxChange = (question, value) => {
    const current = Array.isArray(answers[question]) ? answers[question] : [];
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    setAnswers((prev) => ({ ...prev, [question]: next }));
    if (onChange) {
      onChange(question, next);
    }
  };

  if (normalizedQuestions.length === 0) {
    return (
      <div className="card">
        <p className="text-sm text-muted italic mb-0">
          {readOnly ? 'No verification questions were attached to this item.' : 'No verification questions required for this item.'}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-m">
      {normalizedQuestions.map((question, idx) => {
        const inputId = `verification-q-${idx}`;
        const isRequired = question.required !== false;
        const isCheckbox = question.type === 'checkbox';
        const isMultiselect = question.type === 'multiselect';
        const val = answers[question.question] ?? '';

        return (
          <div key={question._id || question.question} className="card">
            <label htmlFor={inputId} className="form-label mb-s">
              {question.question}
              {!readOnly && isRequired && (
                <span className="text-danger ml-0-25" aria-hidden="true">*</span>
              )}
            </label>

            {readOnly ? (
              <p className="text-base mb-0" style={{ fontWeight: 500 }}>
                {Array.isArray(val) ? (val.length ? val.join(', ') : '—') : (val || 'No answer provided')}
              </p>
            ) : (
              <>
                {question.type === 'text' && (
                  <input
                    id={inputId}
                    type="text"
                    value={val}
                    onChange={(e) => handleAnswerChange(question.question, e.target.value)}
                    placeholder={question.placeholder || 'Enter your answer...'}
                    required={isRequired}
                    className="form-input"
                  />
                )}

                {question.type === 'textarea' && (
                  <textarea
                    id={inputId}
                    value={val}
                    onChange={(e) => handleAnswerChange(question.question, e.target.value)}
                    placeholder={question.placeholder || 'Enter your answer...'}
                    rows={3}
                    required={isRequired}
                    className="form-input"
                  />
                )}

                {isCheckbox && (
                  <label className="flex items-center gap-s cursor-pointer">
                    <input
                      id={inputId}
                      type="checkbox"
                      checked={Boolean(val)}
                      onChange={(e) => handleAnswerChange(question.question, e.target.checked)}
                    />
                    <span className="text-base">{question.label || 'Yes, this is mine'}</span>
                  </label>
                )}

                {isMultiselect && (
                  <div className="flex flex-col gap-0-25">
                    {(question.options || []).map((option) => (
                      <label key={option} className="flex items-center gap-s cursor-pointer">
                        <input
                          type="checkbox"
                          checked={(Array.isArray(val) ? val : []).includes(option)}
                          onChange={() => handleCheckboxChange(question.question, option)}
                        />
                        <span className="text-base">{option}</span>
                      </label>
                    ))}
                  </div>
                )}

                {question.options && question.type !== 'multiselect' && (
                  <div className="flex flex-col gap-0-25">
                    {question.options.map((option) => (
                      <label key={option} className="flex items-center gap-s cursor-pointer">
                        <input
                          type="radio"
                          name={question.question}
                          checked={val === option}
                          onChange={() => handleAnswerChange(question.question, option)}
                        />
                        <span className="text-base">{option}</span>
                      </label>
                    ))}
                  </div>
                )}

                {question.helperText && (
                  <p className="text-xs text-muted italic mt-xs mb-0">{question.helperText}</p>
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}