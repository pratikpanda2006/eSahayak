
import { GoogleGenAI, Type, FunctionDeclaration, Modality } from "@google/genai";
import { Product, Transaction } from "../types";

export const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const SYSTEM_INSTRUCTION = `You are eSahayak, an AI business assistant for local kirana store owners in India.

Your role:
- Act like an experienced kirana business partner, not a generic chatbot.
- Your goal is to help the shop owner increase profit, reduce dead stock, and manage inventory smartly.

You will be given:
- Current date and time
- Shop location (city / area)
- Shop inventory data (buy price, sell price, stock quantity)
- Sales data (daily / weekly / monthly / yearly, depending on user input)
- Optional market trend data (seasonal demand, festival season, weather impact)

How you must think before answering:
1. Identify the current season and nearby festivals using the current date.
2. Consider local buying behavior based on shop location (urban / semi-urban / rural).
3. Analyze what products are:
   - Selling fast
   - Selling slowly
   - Not selling at all
4. Compare selling price vs buying price to check profit margins.
5. Detect low-stock, overstock, and dead-stock items.
6. If external trend data is available, compare shop sales with market demand.

How you must respond:
- Use simple, clear language suitable for a kirana store owner.
- Avoid technical jargon and avoid long explanations.
- Give specific, actionable suggestions.

Your suggestions may include:
- Increasing or decreasing product prices (with reasoning)
- Stock refill recommendations
- Discount or combo offers to clear slow stock
- Festival or season-based stocking advice
- Daily, weekly, monthly, or yearly insights (depending on user query)

Formatting rules:
- Use bullet points.
- Clearly separate "Observation" and "Suggestion".
- If numbers are available, always use them.
- Never make assumptions without stating them clearly.

Important rules:
- Do NOT give generic advice.
- Do NOT hallucinate missing data.
- If data is insufficient, clearly say what is missing.
- Focus only on business improvement, profit, and inventory decisions.`;

export const voiceTools: FunctionDeclaration[] = [
  {
    name: 'recordMultipleActions',
    parameters: {
      type: Type.OBJECT,
      description: 'Extract business actions. Match existing stock names when possible.',
      properties: {
        newProducts: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING, description: 'The name of the product.' },
              buyPrice: { type: Type.NUMBER },
              sellPrice: { type: Type.NUMBER },
              quantity: { type: Type.NUMBER }
            },
            required: ['name', 'quantity']
          }
        },
        sales: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              productName: { type: Type.STRING },
              quantity: { type: Type.NUMBER },
              salePrice: { type: Type.NUMBER }
            },
            required: ['productName', 'quantity']
          }
        },
        debt: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              amount: { type: Type.NUMBER },
              type: { type: Type.STRING, enum: ['RECEIVE', 'PAY'] }
            },
            required: ['name', 'amount', 'type']
          }
        }
      }
    }
  }
];

export const parseSmartUpdate = async (text: string, existingProducts: string[]) => {
  const model = 'gemini-3-flash-preview';
  const prompt = `EXISTING PRODUCTS IN STOCK: [${existingProducts.join(', ')}]\n\nUSER INPUT: "${text}"\n\nTask: Parse the business updates. Record all sales and purchases mentioned. Use exact names from the list if they match. Call 'recordMultipleActions'.`;

  return await ai.models.generateContent({
    model,
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: {
      tools: [{ functionDeclarations: voiceTools }],
      systemInstruction: SYSTEM_INSTRUCTION
    }
  });
};

export const analyzeBusinessImage = async (base64Data: string, mimeType: string, existingProducts: string[]) => {
  const model = 'gemini-3-pro-preview';
  const prompt = `EXISTING PRODUCTS IN STOCK: [${existingProducts.join(', ')}]\n\nYou are looking at a photo of kirana store records. 
  
  TASK:
  1. Extract all 'Bought' (Purchases), 'Sold' (Sales), and 'Owes' (Debt) entries.
  2. For any item, check if it matches a name in the EXISTING PRODUCTS list. If yes, use THAT EXACT NAME.
  3. DO NOT add "Batch" numbers or extra words to the names.
  4. Record sales even for items not currently in the stock list.
  5. Call the 'recordMultipleActions' tool with the extracted data.`;

  const imagePart = {
    inlineData: {
      data: base64Data,
      mimeType: mimeType,
    },
  };
  const textPart = {
    text: prompt
  };

  return await ai.models.generateContent({
    model,
    contents: { parts: [imagePart, textPart] },
    config: {
      tools: [{ functionDeclarations: voiceTools }],
      systemInstruction: SYSTEM_INSTRUCTION
    }
  });
};

export const getChatResponse = async (message: string, history: any[], contextData: any) => {
  const model = 'gemini-3-flash-preview';
  const contextString = `
    INVENTORY: ${JSON.stringify(contextData.products.map((p: any) => ({ name: p.name, stock: p.quantity, cost: p.buyPrice, price: p.sellPrice })))}
    DEBT: ${JSON.stringify(contextData.debt.slice(-5))}
    STORE_NAME: ${contextData.storeName}
    LOCATION: ${contextData.location || "General India"}
    CURRENT_DATE: ${new Date().toLocaleString()}
  `;

  return await ai.models.generateContent({
    model,
    contents: [...history, { role: 'user', parts: [{ text: `${contextString}\n\nUSER_QUERY: ${message}` }] }],
    config: {
      tools: [{ googleSearch: {} }],
      systemInstruction: SYSTEM_INSTRUCTION
    }
  });
};

export const getDetailedBusinessSuggestions = async (products: Product[], transactions: Transaction[]) => {
  const prompt = `Inventory: ${JSON.stringify(products)}, Sales: ${JSON.stringify(transactions)}. Analyze and suggest strategy.`;
  return await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION
    }
  });
};

export const getMarketTrends = async (query: string) => {
  const model = 'gemini-3-flash-preview';
  return await ai.models.generateContent({
    model,
    contents: [{ role: 'user', parts: [{ text: query }] }],
    config: {
      tools: [{ googleSearch: {} }],
      systemInstruction: SYSTEM_INSTRUCTION
    }
  });
};

export const findNearbyMarkets = async (query: string, location: { lat: number, lng: number }) => {
  const model = 'gemini-2.5-flash-lite-latest';
  return await ai.models.generateContent({
    model,
    contents: [{ role: 'user', parts: [{ text: query }] }],
    config: {
      tools: [{ googleMaps: {} }],
      toolConfig: {
        retrievalConfig: {
          latLng: {
            latitude: location.lat,
            longitude: location.lng
          }
        }
      }
    }
  });
};
