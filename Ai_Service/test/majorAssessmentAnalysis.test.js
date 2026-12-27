import assert from 'node:assert/strict';
import test from 'node:test';
import { MAJOR_ASSESSMENT_SECTIONS } from '../src/config/majorAssessmentQuestions.js';
import { buildMajorAssessmentAnalysisPrompt, groundAssessmentGradeAdvice, MAJOR_ASSESSMENT_SYSTEM } from '../src/prompts/geminiPrompt.js';

test('major matching uses interest fit, reported preparation, and career goals and constraints', () => {
  assert.match(MAJOR_ASSESSMENT_SYSTEM, /questions 1–3.*RIASEC/);
  assert.match(MAJOR_ASSESSMENT_SYSTEM, /questions 4–6.*Bac II/);
  assert.match(MAJOR_ASSESSMENT_SYSTEM, /questions 7–9.*Social Cognitive Career Theory/);
  assert.match(MAJOR_ASSESSMENT_SYSTEM, /suitability for a major.*campus is feasible/);
  assert.match(MAJOR_ASSESSMENT_SYSTEM, /guidance estimates, not validated scores/);
});

test('both languages pass all nine existing answers and keep the recommendation fields', () => {
  const questions = MAJOR_ASSESSMENT_SECTIONS.flatMap(section => section.questions);
  assert.equal(questions.length, 9);
  const answers = questions.map(question => ({ questionId: question.id, selectedOptionId: question.options[0].id }));
  answers[8].customText = 'I need to study near Kampong Cham.';
  for (const language of ['en', 'km']) {
    const prompt = buildMajorAssessmentAnalysisPrompt({ answers, language });
    for (const question of questions) {
      if (question.id !== 'q5_strongest_subjects') assert.ok(prompt.includes(question.title[language]));
      assert.ok(prompt.includes(question.options[0].text[language]));
    }
    assert.ok(prompt.includes(language === 'en' ? 'Self-reported subject strengths' : 'មុខវិជ្ជាដែលសិស្សប្រាប់ថាពូកែ'));
    assert.match(prompt, /I need to study near Kampong Cham/);
    assert.match(prompt, /"matchPercentage"/);
    assert.match(prompt, /"recommendedCambodianUniversities"/);
  }
});

test('Bac II preparation and subject strengths do not supply an overall grade', () => {
  const prompt = buildMajorAssessmentAnalysisPrompt({ answers: [
    { questionId: 'q4_highschool_track', selectedOptionId: 'opt5', customText: 'I am preparing for Bac II and hoping to get grade A.' },
    { questionId: 'q5_strongest_subjects', customText: 'Math and physics are my strongest subjects. I got grade A in a math practice test.' },
  ] });
  assert.match(prompt, /OVERALL BAC II GRADE EVIDENCE:\nNo overall Bac II grade was provided\./);
  assert.match(MAJOR_ASSESSMENT_SYSTEM, /A through E as passing Bac II grades/);
});

test('Bac II grades and grade ranges retain the precision the student provided', () => {
  const promptFor = (customText, selectedOptionId) => buildMajorAssessmentAnalysisPrompt({ answers: [
    { questionId: 'q4_highschool_track', customText, selectedOptionId },
  ] });
  assert.match(promptFor('I passed Bac II with grade B in the science stream.'), /GRADE EVIDENCE:\nReported overall Bac II grade: B\./);
  assert.match(promptFor('ខ្ញុំប្រឡងបាក់ឌុបបាននិទ្ទេស C'), /GRADE EVIDENCE:\nReported overall Bac II grade: C\./);
  assert.match(promptFor('', 'opt2'), /Reported grade range: C, D, E\. Exact overall grade not provided/);
  assert.match(promptFor('Grade A', 'opt2'), /Conflicting self-reported grades/);
});

test('only backend-confirmed grade evidence is displayed even if the model invents marks', () => {
  const model = {
    studentSummary: 'You earned high scores in math. You enjoy repairing electronics.',
    bacIIAdvice: 'Your grade A is excellent. Practice solving circuit problems.',
    topRecommendedMajors: [{
      majorName: 'Electrical Engineering', matchPercentage: 85,
      alignmentAnalysis: { academicsFit: 'Your high physics marks prove you are ready. Physics is relevant to circuits.' },
    }],
  };
  const unknown = groundAssessmentGradeAdvice(model, [], 'en');
  assert.equal(unknown.bacIIAdvice, 'No overall Bac II grade was provided. Practice solving circuit problems.');
  assert.equal(unknown.studentSummary, 'You enjoy repairing electronics.');
  assert.equal(unknown.topRecommendedMajors[0].alignmentAnalysis.academicsFit, 'Physics is relevant to circuits.');
  assert.equal(unknown.topRecommendedMajors[0].matchPercentage, 85);
  const reported = groundAssessmentGradeAdvice(model, [
    { questionId: 'q4_highschool_track', customText: 'Bac II grade B' },
  ], 'km');
  assert.match(reported.bacIIAdvice, /និទ្ទេសបាក់ឌុបរួមដែលអ្នកបានបញ្ជាក់៖ B។/u);
});
