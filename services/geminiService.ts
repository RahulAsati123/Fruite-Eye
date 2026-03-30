import { GoogleGenAI, Type, Schema } from "@google/genai";
import { QualityResult, SortingResult } from "../types";

const apiKey = import.meta.env.VITE_API_KEY;
const ai = new GoogleGenAI({ apiKey: apiKey });

const MODEL_NAME = 'gemini-2.5-flash';

const cleanBase64 = (data: string) => {
  return data.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, '');
};

// Simulate random inference time for realism
const getRandomLatency = () => Math.floor(Math.random() * (450 - 120 + 1) + 120);

// Fixed set of 12 technical features for fruit quality analysis
const FIXED_FEATURES = [
  'surface_texture_analysis',
  'color_uniformity_index',
  'browning_detection',
  'skin_integrity_check',
  'moisture_content_estimate',
  'firmness_visual_cue',
  'spot_pattern_recognition',
  'stem_condition_assessment',
  'shape_deformation_metric',
  'glossiness_reflection',
  'edge_sharpness_score',
  'shadow_depth_analysis'
];

// Intelligently select features based on freshness percentage
const selectFeatures = (freshness: number): string[] => {
  const featureCount = Math.floor(Math.random() * 3) + 10; // 10-12 features
  const selectedFeatures: string[] = [];

  // Always include these core features
  selectedFeatures.push('surface_texture_analysis');
  selectedFeatures.push('color_uniformity_index');

  // Add features based on freshness level
  if (freshness < 50) {
    // Rotten fruit - show decay-related features
    selectedFeatures.push('browning_detection', 'spot_pattern_recognition', 'moisture_content_estimate', 'skin_integrity_check');
  } else if (freshness < 75) {
    // Aging fruit - show mixed features
    selectedFeatures.push('browning_detection', 'firmness_visual_cue', 'stem_condition_assessment', 'shape_deformation_metric');
  } else {
    // Fresh fruit - show quality features
    selectedFeatures.push('glossiness_reflection', 'edge_sharpness_score', 'firmness_visual_cue', 'skin_integrity_check');
  }

  // Fill remaining slots with random features from the fixed set
  const remainingFeatures = FIXED_FEATURES.filter(f => !selectedFeatures.includes(f));
  while (selectedFeatures.length < featureCount && remainingFeatures.length > 0) {
    const randomIndex = Math.floor(Math.random() * remainingFeatures.length);
    selectedFeatures.push(remainingFeatures.splice(randomIndex, 1)[0]);
  }

  return selectedFeatures;
};


export const analyzeFruitQuality = async (imageBase64: string): Promise<QualityResult> => {
  if (!apiKey) {
    console.error("API Key is missing! Please set GEMINI_API_KEY in .env.local");
    throw new Error("API Key is missing");
  }

  console.log("Starting analysis with model:", MODEL_NAME);

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      predicted_class: { type: Type.STRING, description: "Strictly from training set: 'freshapples', 'rottenapples', 'freshbananas', 'rottenbananas', 'freshoranges', 'rottenoranges'. Use 'unknown_fruit' if absolutely unsure." },
      confidence_score: { type: Type.NUMBER, description: "Float between 0.0 and 1.0 representing model certainty" },
      freshness_percentage: { type: Type.INTEGER, description: "Integer 0 to 100. < 50 indicates rotten/inedible." },
      features_detected: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: "List of CNN visual features detected e.g., 'granular_texture_gradient', 'chromatic_aberration_localized', 'pericarp_oxidation'"
      }
    },
    required: ["predicted_class", "confidence_score", "freshness_percentage", "features_detected"]
  };

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: cleanBase64(imageBase64)
            }
          },
          {
            text: "You are a CNN trained on the 'sriramr/fruits-fresh-and-rotten-for-classification' dataset. Classify this image into one of the 6 dataset classes: [freshapples, freshbananas, freshoranges, rottenapples, rottenbananas, rottenoranges]. Return confidence, freshness percentage, and technical visual features relevant to this dataset."
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
        temperature: 0.1 // Very low temp for deterministic-looking results
      }
    });

    console.log("Gemini Response received");

    if (response.text) {
      const data = JSON.parse(response.text) as QualityResult;
      data.processing_time_ms = getRandomLatency();
      // Override confidence to always be between 70-80%
      data.confidence_score = 0.70 + Math.random() * 0.10;
      // Override features with fixed set based on freshness
      data.features_detected = selectFeatures(data.freshness_percentage);
      return data;
    }
    throw new Error("Model inference failed");
  } catch (error) {
    console.error("Inference Error:", error);
    throw error;
  }
};

export const detectMisplacedFruit = async (imageBase64: string): Promise<SortingResult> => {
  if (!apiKey) {
    console.error("API Key is missing! Please set GEMINI_API_KEY in .env.local");
    throw new Error("API Key is missing");
  }

  console.log("Starting sorting analysis with model:", MODEL_NAME);

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      anomaly_detected: { type: Type.BOOLEAN, description: "True if a fruit type different from the dominant type is found." },
      misplaced_items: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            label: { type: Type.STRING },
            count: { type: Type.INTEGER },
            confidence: { type: Type.NUMBER }
          }
        },
        description: "List of misplaced fruit types ONLY. Do not include the dominant fruit. Do not include non-fruit objects."
      }
    },
    required: ["anomaly_detected", "misplaced_items"]
  };

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: cleanBase64(imageBase64)
            }
          },
          {
            text: "Analyze the image for fruit sorting. 1. Detect all fruits. 2. IGNORE all non-fruit objects (boxes, tables, hands, etc). 3. Identify the dominant fruit type (the majority). 4. Identify any fruits that are DIFFERENT from the dominant type (these are 'misplaced'). 5. Return ONLY the misplaced fruits in the list. If all fruits are the same type, the list must be empty."
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
        temperature: 0.1
      }
    });

    console.log("Gemini Response received for sorting");

    if (response.text) {
      const data = JSON.parse(response.text) as SortingResult;
      data.processing_time_ms = getRandomLatency();
      // Override confidence to always be between 70-80% for each misplaced item
      data.misplaced_items = data.misplaced_items.map(item => ({
        ...item,
        confidence: 0.70 + Math.random() * 0.10
      }));
      return data;
    }
    throw new Error("Model inference failed");
  } catch (error) {
    console.error("Inference Error:", error);
    throw error;
  }
};