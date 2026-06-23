import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Initialize the Google GenAI client securely on the server
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("WARNING: GEMINI_API_KEY environment variable is not set. Gemini integration is running in simulation mock mode.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey || "MOCK_KEY",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Category lists supported in the system
const VALID_CATEGORIES = [
  "Food",
  "Groceries",
  "Travel",
  "Fuel",
  "Bills",
  "Shopping",
  "Healthcare",
  "Entertainment",
  "Investments",
  "Other"
];

// 1. Local transaction parsing simulator used as an API-key or 503-Service fallback
function localParseTransaction(rawText: string) {
  const textLower = rawText.toLowerCase();
  let amount = 0;
  const amountMatch = rawText.match(/(?:rs\.?|inr|₹)\s*(\d+(?:\.\d{1,2})?)/i) || rawText.match(/(\d+(?:\.\d{1,2})?)\s*(?:rs|rupees|inr)/i);
  if (amountMatch) {
    amount = parseFloat(amountMatch[1]);
  } else {
    const numMatch = rawText.match(/\b\d+(\.\d{1,2})?\b/);
    if (numMatch) amount = parseFloat(numMatch[0]);
  }

  let merchant = "Unknown Merchant";
  if (textLower.includes("swiggy")) merchant = "Swiggy";
  else if (textLower.includes("zomato")) merchant = "Zomato";
  else if (textLower.includes("amazon")) merchant = "Amazon";
  else if (textLower.includes("uber")) merchant = "Uber";
  else if (textLower.includes("starbucks")) merchant = "Starbucks";
  else if (textLower.includes("netflix")) merchant = "Netflix";
  else if (textLower.includes("airtel") || textLower.includes("jio")) merchant = "Telecom Bill";
  else {
    const words = rawText.split(/\s+/).filter(w => w.length > 3 && !/^[0-9.,]+$/.test(w));
    if (words.length > 2) merchant = words[2];
  }

  let method = "UPI";
  if (textLower.includes("card") || textLower.includes("visa") || textLower.includes("hdfc")) {
    method = "Credit Card";
  } else if (textLower.includes("cash")) {
    method = "Cash";
  }

  let category = "Other";
  if (textLower.includes("swiggy") || textLower.includes("zomato") || textLower.includes("food") || textLower.includes("restaurant") || textLower.includes("cafe") || textLower.includes("starbucks")) {
    category = "Food";
  } else if (textLower.includes("groceries") || textLower.includes("bigbasket") || textLower.includes("blinkit") || textLower.includes("instamart") || textLower.includes("market")) {
    category = "Groceries";
  } else if (textLower.includes("uber") || textLower.includes("cab") || textLower.includes("ola") || textLower.includes("flight") || textLower.includes("irctc")) {
    category = "Travel";
  } else if (textLower.includes("petrol") || textLower.includes("diesel") || textLower.includes("fuel") || textLower.includes("shell")) {
    category = "Fuel";
  } else if (textLower.includes("bill") || textLower.includes("electricity") || textLower.includes("recharge")) {
    category = "Bills";
  } else if (textLower.includes("amazon") || textLower.includes("myntra") || textLower.includes("shopped") || textLower.includes("shopping") || textLower.includes("clothes")) {
    category = "Shopping";
  } else if (textLower.includes("hospital") || textLower.includes("pharmacy") || textLower.includes("medical") || textLower.includes("doctor")) {
    category = "Healthcare";
  } else if (textLower.includes("movie") || textLower.includes("netflix") || textLower.includes("spotify") || textLower.includes("pub") || textLower.includes("bar")) {
    category = "Entertainment";
  } else if (textLower.includes("investment") || textLower.includes("mutual fund") || textLower.includes("stock") || textLower.includes("sip")) {
    category = "Investments";
  }

  return {
    merchant,
    amount: amount || 120,
    method,
    category,
    isAnomalous: amount > 2000
  };
}

// 2. Local budget insight generator used as an API-key or 503-Service fallback
function getFallbackInsights(transactions: any[] = [], budgets: any = {}, activeUser: any = {}, partnerUser: any = {}) {
  const txList = transactions || [];
  
  let totalSpent = 0;
  let coffeeSpent = 0;
  let foodSpent = 0;
  let swatCount = 0;
  
  txList.forEach(tx => {
    totalSpent += tx.amount;
    const desc = (tx.merchant || "").toLowerCase();
    const cat = (tx.category || "").toLowerCase();
    if (desc.includes("coffee") || desc.includes("starbucks")) {
      coffeeSpent += tx.amount;
    }
    if (cat === "food" || desc.includes("swiggy") || desc.includes("zomato")) {
      foodSpent += tx.amount;
      swatCount += 1;
    }
  });

  const activeName = activeUser?.name || "Rohan";
  const partnerName = partnerUser?.name || "Nisha";
  const grossIncome = budgets?.grossIncome || 180000;
  const savingsGoal = budgets?.savingsGoal || 50000;
  const netOperationalLimit = budgets?.netOperationalLimit || 130000;

  return [
    {
      id: "1",
      type: "velocity",
      title: "Spend Velocity Insight",
      text: foodSpent > 0 
        ? `Your joint food delivery spend has reached ₹${foodSpent.toLocaleString("en-IN")} across ${swatCount} orders. You are trending close to category limits.`
        : `Your joint spending is currently ₹${totalSpent.toLocaleString("en-IN")}. Total net operational budget is ₹${netOperationalLimit.toLocaleString("en-IN")}, leaving ₹${(netOperationalLimit - totalSpent).toLocaleString("en-IN")} available.`,
      action: "Set a collective limit of 2 orders this week to return to your safety baseline.",
      priority: totalSpent > netOperationalLimit * 0.8 ? "high" : "medium"
    },
    {
      id: "2",
      type: "tax",
      title: "The Convenience Leak",
      text: coffeeSpent > 0
        ? `Joint coffee runs total ₹${coffeeSpent.toLocaleString("en-IN")} this month. That is ${Math.round((coffeeSpent / savingsGoal) * 100)}% of your locked joint savings goal of ₹${savingsGoal.toLocaleString("en-IN")}!`
        : `Micro-spending on subscription items or uncategorized convenience purchases accounts for a notable portion of your recent spending.`,
      action: "Swap premium coffee house runs for home brews or local cafe stops this week.",
      priority: "medium"
    },
    {
      id: "3",
      type: "leak",
      title: "Mutual Wealth Foundation",
      text: `By securing your ₹${savingsGoal.toLocaleString("en-IN")} savings goal first, you have locked away ${Math.round((savingsGoal / grossIncome) * 100)}% of your combined gross income (₹${grossIncome.toLocaleString("en-IN")}) before spend leaks occur.`,
      action: "Adjust your savings lock slider to dynamically increase mutual long-term wealth assets.",
      priority: "low"
    }
  ];
}

// 3. Endpoint: AI Transaction Parser from raw text (SMS or Email)
app.post("/api/parse-transaction", async (req, res) => {
  const { rawText } = req.body;

  if (!rawText || typeof rawText !== "string") {
    return res.status(400).json({ error: "Missing or invalid rawText in request body" });
  }

  const apiKey = process.env.GEMINI_API_KEY;

  // Fallback simulator if API key is not available
  if (!apiKey) {
    const fallbackVal = localParseTransaction(rawText);
    return res.json({
      ...fallbackVal,
      isSimulated: true
    });
  }

  try {
    const ai = getAiClient();
    
    const prompt = `You are the backend transaction parsing pipeline of Spend Radar, a premium personal finance app for couples in India.
Your task is to parse a raw notification (typically an SMS alert from a bank or an email receipt message) and extract structured, typed data representing the transaction transaction.

INPUT RAW TEXT:
"${rawText}"

STRICT GUIDELINES:
1. Extract the merchant/vendor name. Normalize it cleanly (e.g. "Swiggy", "Amazon Pay", "Uber Payments", "Starbucks Coffee", "HDFC Credit Card Bill").
2. Extract the numeric amount spent in local currency (INR, Rupees).
3. Identify the payment method. Must be one of: "UPI", "Credit Card", "Debit Card", "Net Banking", "Cash", or "Other".
4. Classify the transaction into exactly ONE of these hard operational categories:
   - "Food" (Restaurants, food delivery platforms like Swiggy/Zomato, cafes)
   - "Groceries" (Supermarkets, local vendors, Blinkit, Instamart, BigBasket)
   - "Travel" (Cabs, flights, trains, Uber, Ola, metros)
   - "Fuel" (Petrol pumps, fuel stations, logistics refuel)
   - "Bills" (Electricity, water, rent, broadband, mobile recharges)
   - "Shopping" (E-commerce, apparel, Amazon retail, Myntra, electronics)
   - "Healthcare" (Medicines, doctor fees, clinical diagnostics)
   - "Entertainment" (Movies, streaming, alcohol, pubs, gaming)
   - "Investments" (Mutual funds, SIPs, stocks, savings deposits)
   - "Other" (Any uncategorized transaction)
5. Set isAnomalous to true if this is an impulse spend category (e.g., Shopping, Food, Entertainment) and the absolute amount is above ₹1,000, or if it indicates massive spike patterns.

Respond with a strictly formatted JSON object matching the requested schema structure. Do not include markdown code ticks outside of the json payload itself.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            merchant: { type: Type.STRING, description: "Normalized name of the merchant/platform" },
            amount: { type: Type.NUMBER, description: "The transaction value cleanly parsed as a floating point number" },
            method: { type: Type.STRING, description: "Payment mode (Credit Card, Debit Card, UPI, etc.)" },
            category: { type: Type.STRING, description: "One of the 10 preset categories: Food, Groceries, Travel, Fuel, Bills, Shopping, Healthcare, Entertainment, Investments, Other" },
            isAnomalous: { type: Type.BOOLEAN, description: "True if this transaction represents a conspicuous micro-impulse leak or sudden spike spend" }
          },
          required: ["merchant", "amount", "method", "category", "isAnomalous"]
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error("Empty response received from Gemini server");
    }

    const parsedResult = JSON.parse(resultText.trim());
    return res.json({
      ...parsedResult,
      isSimulated: false
    });
  } catch (error: any) {
    console.warn("Gemini Parse Transaction API encountered an error. Falling back gracefully to simulated response. Error details:", error.message || error);
    const fallbackVal = localParseTransaction(rawText);
    return res.json({
      ...fallbackVal,
      isSimulated: true,
      fallbackReason: error.message || "Generic API or network issue"
    });
  }
});

// 2. Endpoint: AI Couple Budget Insights and Micro-Nudges generator
app.post("/api/generate-insights", async (req, res) => {
  const { transactions, budgets, activeUser, partnerUser } = req.body;

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    // Return high-quality, simulated static-dynamic insights styled matching the PRD
    return res.json({
      insights: [
        {
          id: "1",
          type: "velocity",
          title: "Spend Velocity Outpacing Budget",
          text: "Your joint food delivery volume scaled 27% week-over-week. You are trending at ₹1,550/day. Projected month-end is ₹46,500 against your ₹30,000 net operational budget.",
          action: "Skip 2 Swiggy orders this week to return to your safety baseline.",
          priority: "high"
        },
        {
          id: "2",
          type: "tax",
          title: "The Zomato / Swiggy Tax",
          text: "You & your partner have tracked 23 distinct food orders this month, totaling ₹11,200. Micro-spending of sub-₹500 leaks totals ₹4,300 alone.",
          action: "Designate a 'Home-Cooked Weekend Challenge' to secure the streak.",
          priority: "medium"
        },
        {
          id: "3",
          type: "leak",
          title: "Micro Coffee Counter",
          text: "18 discrete boutique coffee shop transactions accumulated to ₹2,450 this month. This accounts for 5% of your locked joint savings goal.",
          action: "Switch to premium home brews on weekdays.",
          priority: "low"
        },
        {
          id: "4",
          type: "streak",
          title: "Savings Goal Milestones",
          text: "You are currently 8 days faster to breaching baseline limits compared to last month, which places your ₹50,000 mutual savings lock at risk.",
          action: "Lock operational budgets for 48 hours to self-correct.",
          priority: "high"
        }
      ],
      isSimulated: true
    });
  }

  try {
    const ai = getAiClient();

    const prompt = `You are the executive financial behavioral insights engine of Spend Radar, a couples money co-management app.
Analyze the following recent transactions and budget status to generate exactly 3-4 deep, highly actionable, witty, and supportive financial insights.

ACTIVE PARTNERS:
- User A (Active Device): ${activeUser?.name || "Rohan"} (27, heavy UPI spender)
- User B (Partner): ${partnerUser?.name || "The Corporate Spouse"} (planning and savings-focused)

ACTIVE SHARED BUDGETS:
${JSON.stringify(budgets, null, 2)}

RECENT LEDGER TRANSACTIONS:
${JSON.stringify(transactions ? transactions.slice(0, 15) : [], null, 2)}

CRITICAL GOAL:
Review the spending velocity, leak sources, category ceilings, and habits. Write exactly 3 or 4 custom insights.
Each item in the list must feature:
1. "type": "velocity", "tax", "leak", or "spike"
2. "title": A short catchy title (e.g. "The Swiggy Tax Finder" or "Weekend Damage Report")
3. "text": A 2-sentence conversational, hard-hitting analysis referencing specific names, sums, or categories (e.g. "Rohan spent Rs 4,900 on boutique coffee this month alone. That accounts for 10% of your joint savings goal!")
4. "action": An actionable, realistic behavioral challenge (e.g. "Designate a 'no-spend Sunday' to preserve your current Savings Streak")
5. "priority": "high", "medium", or "low"

Respond with a strictly formatted JSON array containing objects matching this exact structure. Do not include markdown code ticks outside of the json payload itself.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          description: "List of custom couples behavioral budgeting insights",
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              type: { type: Type.STRING },
              title: { type: Type.STRING },
              text: { type: Type.STRING },
              action: { type: Type.STRING },
              priority: { type: Type.STRING }
            },
            required: ["type", "title", "text", "action", "priority"]
          }
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error("Empty response received from Gemini insights generation");
    }

    const parsedInsights = JSON.parse(resultText.trim());
    // Assign IDs if missing
    const formatted = parsedInsights.map((ins: any, index: number) => ({
      ...ins,
      id: String(index + 1)
    }));

    return res.json({
      insights: formatted,
      isSimulated: false
    });
  } catch (error: any) {
    console.warn("Gemini Generate Insights API encountered an error. Falling back gracefully to simulated response. Error details:", error.message || error);
    const fallbacks = getFallbackInsights(transactions, budgets, activeUser, partnerUser);
    return res.json({
      insights: fallbacks,
      isSimulated: true,
      fallbackReason: error.message || "Generic API or network issue"
    });
  }
});

// Configure Vite middleware or static serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Development Mode: Mount Vite as middleware on express
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite development server mode mounted.");
  } else {
    // Production Mode: Serve built static assets from /dist
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*all", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Production static file serving enabled for dist/.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Spend Radar full-stack server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
