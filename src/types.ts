export interface User {
  id: string;
  name: string;
  role: string;
  avatar: string;
  color: string; // Tailwind color class for borders/backgrounds
}

export interface Transaction {
  id: string;
  userId: string; // The user who made the purchase (Rohan vs Partner)
  merchant: string;
  amount: number;
  method: string; // UPI, Credit Card, Cash, Debit Card, etc.
  category: "Food" | "Groceries" | "Travel" | "Fuel" | "Bills" | "Shopping" | "Healthcare" | "Entertainment" | "Investments" | "Other";
  timestamp: string; // ISO String
  isAnomalous?: boolean;
  rawSmsPayload?: string; // Optional raw string it was parsed from
}

export interface CategoryBudget {
  category: "Food" | "Groceries" | "Travel" | "Fuel" | "Bills" | "Shopping" | "Healthcare" | "Entertainment" | "Investments" | "Other";
  limit: number;
  spent: number;
  color: string; // Hex or tailwind class
}

export interface HouseholdBudget {
  grossIncome: number;
  savingsGoal: number; // Locked dynamic multiplier
  netOperationalLimit: number; // Operational baseline limit
  categories: CategoryBudget[];
}

export interface GamificationStreak {
  name: string;
  description: string;
  currentValue: number;
  targetValue: number;
  unit: string;
  streakType: "savings" | "compliance" | "nospend";
  status: "active" | "danger" | "achieved";
}

export interface BehavioralInsight {
  id: string;
  type: "velocity" | "tax" | "leak" | "streak" | "spike";
  title: string;
  text: string;
  action: string;
  priority: "high" | "medium" | "low";
}

export interface SmsTemplate {
  label: string;
  sender: string;
  text: string;
  suggestedUser: "rohan" | "partner";
}
