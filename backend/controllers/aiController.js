const { GoogleGenAI } = require("@google/genai");
const {
  conceptExplainPrompt,
  questionAnswerPrompt,
} = require("../utils/prompts");

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// @desc    Generate interview questions and answers using Gemini
// @route   POST /api/ai/generate-questions
// @access  Private
const generateInterviewQuestions = async (req, res) => {
  try {
    const { role, experience, topicsToFocus, numberOfQuestions } = req.body;

    if (!role || !experience || !topicsToFocus || !numberOfQuestions) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const prompt = questionAnswerPrompt(
      role,
      experience,
      topicsToFocus,
      numberOfQuestions
    );

    console.log("Calling Gemini API with prompt...");
    
    const response = await ai.models.generateContent({
      model: "models/gemini-2.0-flash-lite",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    });

    console.log("Gemini response received:", JSON.stringify(response, null, 2));

    let rawText = response.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!rawText) {
      console.error("No text in response:", response);
      return res.status(500).json({
        message: "Failed to generate questions - empty response",
        error: "No text content in API response",
      });
    }

    // Clean it: Remove ```json and ``` from beginning and end
    const cleanedText = rawText
      .replace(/^```json\s*/, "") // remove starting ```json
      .replace(/```$/, "") // remove ending ```
      .trim(); // remove extra spaces

    console.log("Cleaned text:", cleanedText);

    // Now safe to parse
    const data = JSON.parse(cleanedText);

    res.status(200).json(data);
  } catch (error) {
    console.error("AI Generation Error:", error);
    res.status(500).json({
      message: "Failed to generate questions",
      error: error.message,
      details: error.stack,
    });
  }
};

// @desc    Generate explains a interview question
// @route   POST /api/ai/generate-explanation
// @access  Private
const generateConceptExplanation = async (req, res) => {
  try {
    const { question } = req.body;

    if (!question) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const prompt = conceptExplainPrompt(question);

    console.log("Calling Gemini API for explanation...");

    const response = await ai.models.generateContent({
      model: "models/gemini-2.0-flash-lite",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    });

    console.log("Gemini response received:", JSON.stringify(response, null, 2));

    let rawText = response.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!rawText) {
      console.error("No text in response:", response);
      return res.status(500).json({
        message: "Failed to generate explanation - empty response",
        error: "No text content in API response",
      });
    }

    // Clean it: Remove ```json and ``` from beginning and end
    const cleanedText = rawText
      .replace(/^```json\s*/, "") // remove starting ```json
      .replace(/```$/, "") // remove ending ```
      .trim(); // remove extra spaces

    console.log("Cleaned text:", cleanedText);

    // Now safe to parse
    const data = JSON.parse(cleanedText);

    res.status(200).json(data);
  } catch (error) {
    console.error("AI Explanation Error:", error);
    res.status(500).json({
      message: "Failed to generate explanation",
      error: error.message,
      details: error.stack,
    });
  }
};

module.exports = { generateInterviewQuestions, generateConceptExplanation };
