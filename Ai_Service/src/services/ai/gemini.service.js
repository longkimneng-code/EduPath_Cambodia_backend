import { generateContentResilient } from '../../config/gemini.js';
import { MAJOR_ASSESSMENT_SECTIONS } from '../../config/majorAssessmentQuestions.js';
import {
  SYSTEM_INSTRUCTION_BASE,
  MAJOR_ASSESSMENT_SYSTEM,
  buildChatContents,
  buildMajorAssessmentAnalysisPrompt,
  groundAssessmentGradeAdvice,
  detectLanguage,
} from '../../prompts/geminiPrompt.js';

/**
 * Helper to construct contents incorporating Phase 2 RAG context
 */
function buildPromptWithContext(prompt, context) {
  if (!context || typeof context !== 'string' || !context.trim()) {
    return prompt;
  }
  return `[Context for RAG Retrieval]:\n${context.trim()}\n\n[User Query]:\n${prompt}`;
}

export class GeminiService {
  constructor(resilientGenerator = generateContentResilient) {
    this.generator = resilientGenerator;
  }

  /**
   * Generates single-turn text with optional Phase 2 RAG context
   */
  async generateText({ prompt, systemInstruction, temperature, context, client }) {
    const startTime = Date.now();
    const finalPrompt = buildPromptWithContext(prompt, context);

    const contents = [{ role: 'user', parts: [{ text: finalPrompt }] }];

    const result = await this.generator({
      contents,
      systemInstruction: systemInstruction || SYSTEM_INSTRUCTION_BASE,
      temperature,
      client,
    });

    const durationMs = Date.now() - startTime;
    const text = result.text || '';

    return {
      content: text,
      modelUsed: result.model,
      durationMs,
      inputTokenCount: result.usageMetadata?.promptTokenCount ?? null,
      outputTokenCount: result.usageMetadata?.candidatesTokenCount ?? null,
      characterCount: text.length,
    };
  }

  /**
   * Handles multi-turn chat with history, student profile, and bilingual counselor persona
   */
  async chat({ message, history = [], studentProfile = null, systemInstruction, context, client }) {
    const startTime = Date.now();
    const finalMessage = buildPromptWithContext(message, context);

    const contents = buildChatContents({
      message: finalMessage,
      history,
      studentProfile,
    });

    const lang = detectLanguage(message);
    const defaultInstruction = systemInstruction || `${SYSTEM_INSTRUCTION_BASE}\n\n${
      lang === 'km'
        ? 'The student is asking in Khmer. Reply entirely in clear, supportive, and natural Khmer (ភាសាខ្មែរ).'
        : 'The student is asking in English. Reply in clear, supportive English.'
    }`;

    const result = await this.generator({
      contents,
      systemInstruction: defaultInstruction,
      client,
    });

    const durationMs = Date.now() - startTime;
    const reply = result.text || '';

    return {
      reply,
      modelUsed: result.model,
      durationMs,
      language: lang,
      inputTokenCount: result.usageMetadata?.promptTokenCount ?? null,
      outputTokenCount: result.usageMetadata?.candidatesTokenCount ?? null,
      characterCount: reply.length,
    };
  }

  /**
   * Retrieves the 9-question major assessment bank with optional localization
   */
  getMajorAssessmentQuestions(language = null) {
    const lang = language === 'km' ? 'km' : language === 'en' ? 'en' : null;

    const sections = MAJOR_ASSESSMENT_SECTIONS.map((sec) => ({
      id: sec.id,
      key: sec.key,
      title: lang ? sec.title[lang] : sec.title.en,
      description: lang ? sec.description[lang] : sec.description.en,
      rawTitle: sec.title,
      rawDescription: sec.description,
      questions: sec.questions.map((q) => ({
        id: q.id,
        questionNumber: q.questionNumber,
        title: lang ? q.title[lang] : q.title.en,
        rawTitle: q.title,
        options: q.options.map((opt) => ({
          id: opt.id,
          text: lang ? opt.text[lang] : opt.text.en,
          rawText: opt.text,
        })),
        allowCustom: q.allowCustom,
        customPlaceholder: lang ? q.customPlaceholder[lang] : q.customPlaceholder.en,
        rawCustomPlaceholder: q.customPlaceholder,
      })),
    }));

    const totalQuestions = sections.reduce((acc, s) => acc + s.questions.length, 0);

    return {
      totalSections: sections.length,
      totalQuestions,
      language: lang || 'bilingual',
      sections,
    };
  }

  /**
   * Performs strategic diagnostic evaluation of student assessment answers
   */
  async analyzeMajorAssessment({ answers, language = 'en', client }) {
    const startTime = Date.now();
    const prompt = buildMajorAssessmentAnalysisPrompt({ answers, language });

    const contents = [{ role: 'user', parts: [{ text: prompt }] }];

    const result = await this.generator({
      contents,
      systemInstruction: MAJOR_ASSESSMENT_SYSTEM,
      temperature: 0.2,
      responseMimeType: 'application/json',
      client,
    });

    const durationMs = Date.now() - startTime;
    const rawText = result.text || '{}';

    let parsedAnalysis;
    try {
      parsedAnalysis = JSON.parse(rawText);
    } catch {
      // Strip markdown code fences if present
      const cleaned = rawText.replace(/```(?:json)?\s*([\s\S]*?)\s*```/g, '$1').trim();
      try {
        parsedAnalysis = JSON.parse(cleaned);
      } catch {
        parsedAnalysis = {
          rawOutput: rawText,
          parseError: true,
        };
      }
    }

    return {
      analysis: Array.isArray(parsedAnalysis?.topRecommendedMajors)
        ? groundAssessmentGradeAdvice(parsedAnalysis, answers, language)
        : parsedAnalysis,
      modelUsed: result.model,
      durationMs,
      inputTokenCount: result.usageMetadata?.promptTokenCount ?? null,
      outputTokenCount: result.usageMetadata?.candidatesTokenCount ?? null,
    };
  }
}

export const geminiService = new GeminiService();

