import { User, Transaction, HouseholdBudget, GamificationStreak, SmsTemplate, BehavioralInsight } from "./types";

export const ROHAN_USER: User = {
  id: "user-rohan",
  name: "Rohan",
  role: "Tech Professional (UPI Heavy)",
  avatar: "🧔",
  color: "blue"
};

export const PARTNER_USER: User = {
  id: "user-partner",
  name: "Nisha", // "The Corporate Spouse"
  role: "Corporate Spouse (Admin & Savings)",
  avatar: "👩‍💼",
  color: "rose"
};

export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: "tx-1",
    userId: "user-rohan",
    merchant: "Swiggy",
    amount: 499,
    method: "HDFC Credit Card",
    category: "Food",
    timestamp: "2026-06-22T21:30:00Z",
    rawSmsPayload: "Rs 499 spent at Swiggy using HDFC Card ending 4321"
  },
  {
    id: "tx-2",
    userId: "user-partner",
    merchant: "Zomato",
    amount: 1250,
    method: "UPI",
    category: "Food",
    timestamp: "2026-06-22T13:15:00Z",
    rawSmsPayload: "UPI: Rs 1250.00 spent at Zomato via GPay - ICICI"
  },
  {
    id: "tx-3",
    userId: "user-rohan",
    merchant: "Starbucks Coffee",
    amount: 320,
    method: "UPI",
    category: "Food",
    timestamp: "2026-06-22T09:40:00Z"
  },
  {
    id: "tx-4",
    userId: "user-rohan",
    merchant: "Zara Shopping",
    amount: 4200,
    method: "Amex Credit Card",
    category: "Shopping",
    isAnomalous: true,
    timestamp: "2026-06-21T18:50:00Z"
  },
  {
    id: "tx-5",
    userId: "user-partner",
    merchant: "Blinkit",
    amount: 850,
    method: "UPI",
    category: "Groceries",
    timestamp: "2026-06-21T10:05:00Z"
  },
  {
    id: "tx-6",
    userId: "user-partner",
    merchant: "HDFC Mutual Fund",
    amount: 25000,
    method: "Net Banking",
    category: "Investments",
    timestamp: "2026-06-20T10:00:00Z"
  },
  {
    id: "tx-7",
    userId: "user-rohan",
    merchant: "Shell Petrol Pump",
    amount: 3500,
    method: "Credit Card",
    category: "Fuel",
    timestamp: "2026-06-20T08:15:00Z"
  },
  {
    id: "tx-8",
    userId: "user-partner",
    merchant: "Airtel Broadband",
    amount: 1180,
    method: "UPI",
    category: "Bills",
    timestamp: "2026-06-19T11:45:00Z"
  },
  {
    id: "tx-9",
    userId: "user-rohan",
    merchant: "Uber Ride",
    amount: 450,
    method: "UPI",
    category: "Travel",
    timestamp: "2026-06-19T09:00:00Z"
  },
  {
    id: "tx-10",
    userId: "user-partner",
    merchant: "Natures Basket",
    amount: 2100,
    method: "Credit Card",
    category: "Groceries",
    timestamp: "2026-06-18T16:20:00Z"
  },
  {
    id: "tx-11",
    userId: "user-rohan",
    merchant: "PVR Cinemas",
    amount: 980,
    method: "UPI",
    category: "Entertainment",
    timestamp: "2026-06-17T21:10:00Z"
  },
  {
    id: "tx-12",
    userId: "user-partner",
    merchant: "Apollo Pharmacy",
    amount: 340,
    method: "Cash",
    category: "Healthcare",
    timestamp: "2026-06-16T12:05:00Z"
  },
  {
    id: "tx-13",
    userId: "user-rohan",
    merchant: "Swiggy Instamart",
    amount: 670,
    method: "HDFC Credit Card",
    category: "Groceries",
    timestamp: "2026-06-15T19:40:00Z"
  },
  {
    id: "tx-14",
    userId: "user-partner",
    merchant: "Zerodha SIP Equity",
    amount: 15000,
    method: "Net Banking",
    category: "Investments",
    timestamp: "2026-06-10T09:30:00Z"
  }
];

export const INITIAL_BUDGET: HouseholdBudget = {
  grossIncome: 200000,
  savingsGoal: 50000,
  netOperationalLimit: 150000,
  categories: [
    { category: "Food", limit: 12000, spent: 2069, color: "orange" },
    { category: "Groceries", limit: 15000, spent: 3620, color: "emerald" },
    { category: "Travel", limit: 8000, spent: 450, color: "sky" },
    { category: "Fuel", limit: 6000, spent: 3500, color: "amber" },
    { category: "Bills", limit: 20000, spent: 1180, color: "indigo" },
    { category: "Shopping", limit: 15000, spent: 4200, color: "pink" },
    { category: "Healthcare", limit: 5000, spent: 340, color: "teal" },
    { category: "Entertainment", limit: 10000, spent: 980, color: "violet" },
    { category: "Investments", limit: 50000, spent: 40000, color: "rose" },
    { category: "Other", limit: 9000, spent: 0, color: "neutral" }
  ]
};

export const INITIAL_STREAKS: GamificationStreak[] = [
  {
    name: "Savings Streak",
    description: "Consecutive months meeting aggregate joint saving allocations.",
    currentValue: 4,
    targetValue: 6,
    unit: "months",
    streakType: "savings",
    status: "active"
  },
  {
    name: "Budget Compliance",
    description: "Multi-week category ceiling preservation achievement.",
    currentValue: 3,
    targetValue: 4,
    unit: "weeks",
    streakType: "compliance",
    status: "active"
  },
  {
    name: "No-Spend Weekends",
    description: "Keeping weekends purely locked to essential grocery runs.",
    currentValue: 2,
    targetValue: 3,
    unit: "weekends",
    streakType: "nospend",
    status: "achieved"
  }
];

export const PRESET_SMS_TEMPLATES: SmsTemplate[] = [
  {
    label: "Food Delivery (Swiggy)",
    sender: "HDFC-BANK",
    text: "Rs 499 spent at Swiggy using HDFC Card ending 4321",
    suggestedUser: "rohan"
  },
  {
    label: "Coffee Cafe (Starbucks)",
    sender: "AXIS-UPI",
    text: "Axis Bank UPI: Rs 320 to Starbucks Cafe Ref No 6512390",
    suggestedUser: "rohan"
  },
  {
    label: "Big E-Commerce (Amazon)",
    sender: "SBI-BANK",
    text: "SBI Net: Rs 2,500 transferred to Amazon Retail Pvt Ltd",
    suggestedUser: "partner"
  },
  {
    label: "Luxury Apparel (Zara)",
    sender: "AMEX-ALERT",
    text: "Amex Card ending 9876: Rs 14,500 spent at Zara Delhi on June 22. Limit available: Rs 1,45,000",
    suggestedUser: "rohan"
  },
  {
    label: "Weekly Groceries (Instamart)",
    sender: "KOTAK-PAY",
    text: "Kotak UPI: Rs 950 debited to SWIGGY INSTAMART Bangalore",
    suggestedUser: "partner"
  },
  {
    label: "Fuel Refill (Shell)",
    sender: "ICICI-CARD",
    text: "Txn of INR 1200.00 on ICICI Bank Credit Card ending 2021 at SHELL PETROLEUM. Info: Petrol Refuel",
    suggestedUser: "rohan"
  },
  {
    label: "Streaming (Netflix)",
    sender: "HDFC-EMI",
    text: "HDFC Bank: Rs 649 auto-debited to NETFLIX INDIA. Recurring subscription active.",
    suggestedUser: "partner"
  },
  {
    label: "Investment (Mutual Fund SIP)",
    sender: "AXIS-MUTUAL",
    text: "Axis Net Banking: Rs 15000 paid to Zerodha SIP Mutual Fund folio 8219/12",
    suggestedUser: "partner"
  }
];

export const INITIAL_INSIGHTS: BehavioralInsight[] = [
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
    text: "You & Nisha have tracked 23 distinct food orders this month, totaling ₹11,200. Micro-spending of sub-₹500 leaks totals ₹4,300 alone.",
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
];
