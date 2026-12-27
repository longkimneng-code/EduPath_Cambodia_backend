import { aiClientService } from '../service/aiClientService.js';
import { replyWithGuestQuota } from './aiGuestController.js';
import { quickReply } from '../service/aiGuestPolicy.js';

export async function chat(req, res) {
  try {
    const { message, history, studentProfile, language } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Message is required',
      });
    }

    const quick = !req.user && quickReply(message, language);
    if (quick) return replyWithGuestQuota(req, res, 'chat', () => ({ reply: quick }), true);

    return await replyWithGuestQuota(req, res, 'chat', () => aiClientService.chat({
      message: message.trim(),
      history: Array.isArray(history) ? history : [],
      studentProfile: req.user ? studentProfile : undefined,
    }));
  } catch (err) {
    console.error('AI chat failed:', err.message);
    const statusCode = err.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: err.message || 'Failed to process AI chat',
    });
  }
}

export async function recommendMajor(req, res) {
  try {
    const { interests, strengths, favoriteSubjects, careerGoals } = req.body;

    if (!interests && !strengths && !favoriteSubjects && !careerGoals) {
      return res.status(400).json({
        success: false,
        message: 'Please provide interests, strengths, favorite subjects, or career goals',
      });
    }

    const data = await aiClientService.recommendMajor({
      interests,
      strengths,
      favoriteSubjects,
      careerGoals,
    });

    return res.status(200).json({ success: true, data });
  } catch (err) {
    console.error('Major recommendation failed:', err.message);
    const statusCode = err.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: err.message || 'Failed to generate recommendations',
    });
  }
}

export async function generate(req, res) {
  try {
    const { prompt, systemInstruction, temperature } = req.body;

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Prompt is required',
      });
    }

    const data = await aiClientService.generateWithPrompt({
      prompt: prompt.trim(),
      systemInstruction,
      temperature,
    });

    return res.status(200).json({ success: true, data });
  } catch (err) {
    console.error('AI generate failed:', err.message);
    const statusCode = err.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: err.message || 'Generation failed',
    });
  }
}

export async function getMajorAssessmentQuestions(req, res) {
  try {
    const data = await aiClientService.getMajorAssessmentQuestions(req.query.lang);
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    console.error('Failed to get assessment questions:', err.message);
    const statusCode = err.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: err.message || 'Failed to retrieve assessment questions',
    });
  }
}

export async function analyzeMajorAssessment(req, res) {
  try {
    const { answers, language } = req.body;

    if (!answers || !Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Field "answers" must be a non-empty array of question responses',
      });
    }

    return await replyWithGuestQuota(req, res, 'assessment', () => aiClientService.analyzeMajorAssessment({
      answers,
      language: language || 'en',
    }));
  } catch (err) {
    console.error('Major assessment analysis failed:', err.message);
    const statusCode = err.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: err.message || 'Failed to analyze assessment answers',
    });
  }
}

export async function health(req, res) {
  const healthData = await aiClientService.healthCheck();
  return res.status(200).json({
    success: true,
    status: 'ok',
    data: healthData,
  });
}

export const aiController = {
  chat,
  recommendMajor,
  generate,
  health,
  getMajorAssessmentQuestions,
  analyzeMajorAssessment,
  // Backwards compatibility aliases if needed
  handleChat: chat,
  handleRecommendMajor: recommendMajor,
  handleGenerate: generate,
  handleHealth: health,
};
