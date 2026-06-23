import React, { useState, useEffect } from "react";
import { User, Transaction, HouseholdBudget, GamificationStreak, BehavioralInsight } from "./types";
import { 
  INITIAL_BUDGET, INITIAL_STREAKS, INITIAL_INSIGHTS, INITIAL_TRANSACTIONS, 
  ROHAN_USER, PARTNER_USER 
} from "./data";
import SmsSimulator from "./components/SmsSimulator";
import RadarApp from "./components/RadarApp";
import IPhoneFrame from "./components/IPhoneFrame";
import { 
  Sparkles, ShieldCheck, Heart, Award, CheckCircle, Smartphone, Send, Zap, Clock, Info, HelpCircle, Cloud,
  RefreshCw, Trash2, Terminal, X
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { db, handleFirestoreError, OperationType } from "./lib/firebase";
import { 
  collection, doc, onSnapshot, setDoc, deleteDoc, getDoc, writeBatch 
} from "firebase/firestore";

export default function App() {
  const [transactions, setTransactionsState] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [budget, setBudgetState] = useState<HouseholdBudget>(INITIAL_BUDGET);
  const [streaks, setStreaksState] = useState<GamificationStreak[]>(INITIAL_STREAKS);
  const [insights, setInsightsState] = useState<BehavioralInsight[]>(INITIAL_INSIGHTS);
  
  const [activeUser, setActiveUser] = useState<User>(ROHAN_USER);
  const [partnerUser, setPartnerUser] = useState<User>(PARTNER_USER);

  const [isTourActive, setIsTourActive] = useState(false);
  const [isDevConsoleOpen, setIsDevConsoleOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"simulator" | "fullscreen">("fullscreen");

  // App notification state (slid down inside iPhone status bar notch)
  const [notiToken, setNotiToken] = useState<number>(0);
  const [iphoneNotification, setIphoneNotification] = useState<{ message: string; isUrgent?: boolean; id: number } | null>(null);

  const householdId = "SPEND-COUPLE-9428";

  // Reset or seed entire couples sandbox in Firestore live
  const handleResetSandbox = async (mode: "seeded" | "empty") => {
    try {
      const batch = writeBatch(db);

      // Clean transactions
      transactions.forEach((tx) => {
        batch.delete(doc(db, "households", householdId, "transactions", tx.id));
      });

      if (mode === "seeded") {
        batch.set(doc(db, "households", householdId, "config", "budget"), INITIAL_BUDGET);
        batch.set(doc(db, "households", householdId, "config", "streaks"), { list: INITIAL_STREAKS });
        batch.set(doc(db, "households", householdId, "config", "insights"), { list: INITIAL_INSIGHTS });
        INITIAL_TRANSACTIONS.forEach((tx) => {
          batch.set(doc(db, "households", householdId, "transactions", tx.id), tx);
        });
        triggerIphoneNotification("✨ Sandbox reset & seeded with comprehensive demo data!");
      } else {
        const emptyBudget = {
          ...INITIAL_BUDGET,
          categories: INITIAL_BUDGET.categories.map(c => ({ ...c, spent: 0 }))
        };
        batch.set(doc(db, "households", householdId, "config", "budget"), emptyBudget);
        batch.set(doc(db, "households", householdId, "config", "streaks"), { list: INITIAL_STREAKS.map(s => ({ ...s, currentStreak: 0, isLocked: false })) });
        batch.set(doc(db, "households", householdId, "config", "insights"), { list: [] });
        triggerIphoneNotification("🧹 Ledger cleared fully! Ready for pristine manual testing.");
      }

      await batch.commit();
      setIsTourActive(true); // Always launch onboarding immediately on reset
    } catch (err) {
      console.error("Failed resetting Firestore sandbox values:", err);
    }
  };

  // Firestore Real-Time Synchronizer & Db Seeder
  useEffect(() => {
    const budgetRef = doc(db, "households", householdId, "config", "budget");
    const streaksRef = doc(db, "households", householdId, "config", "streaks");
    const insightsRef = doc(db, "households", householdId, "config", "insights");
    const transactionsColl = collection(db, "households", householdId, "transactions");

    // Seed initial structure if first-time load
    const verifyDatabaseSeeding = async () => {
      try {
        const snapshot = await getDoc(budgetRef);
        if (!snapshot.exists()) {
          console.log("Seeding INITIAL database schemas back onto Firebase Firestore...");
          await setDoc(budgetRef, INITIAL_BUDGET);
          await setDoc(streaksRef, { list: INITIAL_STREAKS });
          await setDoc(insightsRef, { list: INITIAL_INSIGHTS });
          
          // Seed transactions sequentially
          for (const tx of INITIAL_TRANSACTIONS) {
            await setDoc(doc(transactionsColl, tx.id), tx);
          }
        }
      } catch (err) {
        console.error("Firebase startup check omitted:", err);
      }
    };
    verifyDatabaseSeeding();

    // 1. Listen to Budget Config Changes in Real-Time
    const unsubBudget = onSnapshot(budgetRef, (snapshot) => {
      if (snapshot.exists()) {
        setBudgetState(snapshot.data() as HouseholdBudget);
      }
    }, (err) => handleFirestoreError(err, OperationType.GET, `households/${householdId}/config/budget`));

    // 2. Listen to Streaks changes
    const unsubStreaks = onSnapshot(streaksRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        if (data && Array.isArray(data.list)) {
          setStreaksState(data.list);
        }
      }
    }, (err) => handleFirestoreError(err, OperationType.GET, `households/${householdId}/config/streaks`));

    // 3. Listen to Insights changes
    const unsubInsights = onSnapshot(insightsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        if (data && Array.isArray(data.list)) {
          setInsightsState(data.list);
        }
      }
    }, (err) => handleFirestoreError(err, OperationType.GET, `households/${householdId}/config/insights`));

    // 4. Listen to Ledger Transaction list sequentially
    const unsubTransactions = onSnapshot(transactionsColl, (snapshot) => {
      const items: Transaction[] = [];
      snapshot.forEach((docSnap) => {
        items.push(docSnap.data() as Transaction);
      });
      // Sort newest first
      items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setTransactionsState(items);
    }, (err) => handleFirestoreError(err, OperationType.LIST, `households/${householdId}/transactions`));

    return () => {
      unsubBudget();
      unsubStreaks();
      unsubInsights();
      unsubTransactions();
    };
  }, []);

  // Transparent middleware wrapper for Transaction dispatchers
  const setTransactions = async (
    updater: Transaction[] | ((prev: Transaction[]) => Transaction[])
  ) => {
    let newTransactions: Transaction[];
    if (typeof updater === "function") {
      newTransactions = updater(transactions);
    } else {
      newTransactions = updater;
    }

    try {
      const added = newTransactions.filter((tx) => !transactions.find((t) => t.id === tx.id));
      const deleted = transactions.filter((tx) => !newTransactions.find((t) => t.id === tx.id));

      for (const tx of added) {
        await setDoc(doc(db, "households", householdId, "transactions", tx.id), tx);
      }
      for (const tx of deleted) {
        await deleteDoc(doc(db, "households", householdId, "transactions", tx.id));
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `households/${householdId}/transactions`);
    }
  };

  // Transparent middleware wrapper for budget state dispatcher
  const setBudget = async (
    updater: HouseholdBudget | ((prev: HouseholdBudget) => HouseholdBudget)
  ) => {
    let newBudget: HouseholdBudget;
    if (typeof updater === "function") {
      newBudget = updater(budget);
    } else {
      newBudget = updater;
    }

    try {
      await setDoc(doc(db, "households", householdId, "config", "budget"), newBudget);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `households/${householdId}/config/budget`);
    }
  };

  // Transparent middleware wrapper for insights state dispatcher
  const setInsights = async (
    updater: BehavioralInsight[] | ((prev: BehavioralInsight[]) => BehavioralInsight[])
  ) => {
    let newInsights: BehavioralInsight[];
    if (typeof updater === "function") {
      newInsights = updater(insights);
    } else {
      newInsights = updater;
    }

    try {
      await setDoc(doc(db, "households", householdId, "config", "insights"), { list: newInsights });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `households/${householdId}/config/insights`);
    }
  };

  // Helper: Trigger iPhone notification
  const triggerIphoneNotification = (message: string, isUrgent?: boolean) => {
    const nextToken = Date.now();
    setNotiToken(nextToken);
    setIphoneNotification({ message, isUrgent, id: nextToken });
  };

  // Switch perspective between users (Rohan vs Partner)
  const handleSwitchUser = (userId: string) => {
    if (userId === ROHAN_USER.id) {
      setActiveUser(ROHAN_USER);
      setPartnerUser(PARTNER_USER);
      triggerIphoneNotification("🧔 Switched perspective to Rohan. Heavy credit card/UPI mode active.");
    } else {
      setActiveUser(PARTNER_USER);
      setPartnerUser(ROHAN_USER);
      triggerIphoneNotification("👩‍💼 Switched perspective to Nisha. Executive household admin mode active.");
    }
  };

  // Auto clear notifications after 5.5 seconds
  useEffect(() => {
    if (iphoneNotification) {
      const timer = setTimeout(() => {
        setIphoneNotification(null);
      }, 5500);
      return () => clearTimeout(timer);
    }
  }, [notiToken]);

  // Handle transaction extracted callback from SMS parsing console
  const handleTransactionExtracted = (extracted: {
    merchant: string;
    amount: number;
    method: string;
    category: string;
    isAnomalous: boolean;
    userId: string;
    rawText: string;
  }) => {
    const newTx: Transaction = {
      id: "ai-tx-" + Date.now(),
      userId: extracted.userId,
      merchant: extracted.merchant,
      amount: extracted.amount,
      method: extracted.method,
      category: extracted.category as any,
      timestamp: new Date().toISOString(),
      isAnomalous: extracted.isAnomalous,
      rawSmsPayload: extracted.rawText
    };

    // This calls our transparent middleware, writing directly to Firestore
    setTransactions((prev) => [newTx, ...prev]);

    // Trigger instant mock push notification on page
    const spenderName = extracted.userId === ROHAN_USER.id ? ROHAN_USER.name : PARTNER_USER.name;
    const notificationText = `₹${extracted.amount.toLocaleString("en-IN")} at ${extracted.merchant} logged via AI for ${spenderName}!`;
    triggerIphoneNotification(notificationText, extracted.isAnomalous);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      
      {/* Website Dynamic Toast Notification Banner */}
      <AnimatePresence>
        {iphoneNotification && (
          <motion.div
            initial={{ y: -50, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -50, opacity: 0, scale: 0.9 }}
            className="fixed top-6 right-6 bg-slate-900/95 backdrop-blur-md border border-slate-800 rounded-2xl p-4 shadow-2xl z-50 flex gap-3 items-start max-w-sm pointer-events-auto"
          >
            <div className="gradient-badge w-8 h-8 rounded-lg bg-indigo-600 shrink-0 flex items-center justify-center font-black text-xs text-white shadow-md shadow-indigo-500/25">
              SR
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-center">
                <span className="text-[9px] font-bold text-slate-400 tracking-wider uppercase">SPEND RADAR</span>
                <span className="text-[9px] text-indigo-300 font-bold bg-indigo-500/20 px-1.5 py-0.5 rounded-full uppercase">Realtime Sync</span>
              </div>
              <p className="text-xs text-slate-100 font-sans mt-1 leading-relaxed font-semibold">
                {iphoneNotification.message}
              </p>
              <div className="flex items-center gap-1 text-[10px] text-zinc-500 mt-2 font-mono">
                <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                <span>Simultaneous partner device notification</span>
              </div>
            </div>
            <button 
              onClick={() => setIphoneNotification(null)}
              className="text-slate-400 hover:text-slate-200 transition shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Corporate Web Header bar */}
      <nav className="border-b border-zinc-100 bg-white/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-500 flex items-center justify-center font-black text-white text-base shadow-md shadow-indigo-100">
              SR
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-slate-900 text-sm tracking-tight leading-none block">Spend Radar</span>
                <span className="text-[9px] font-bold tracking-wider text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-full uppercase border border-indigo-100 shrink-0">Live Sandbox</span>
              </div>
              <span className="text-[10.5px] text-slate-500 block font-medium mt-0.5">Automated visual spending charts for couples</span>
            </div>
          </div>

          {/* Dynamic Studio Layout Mode Selector */}
          <div className="bg-slate-150/90 p-1 rounded-2xl flex items-center gap-1 border border-slate-200/50">
            <button
              onClick={() => setViewMode("simulator")}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold rounded-xl transition-all ${
                viewMode === "simulator"
                  ? "bg-white text-indigo-600 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">iPhone App Studio</span>
              <span className="sm:hidden">App</span>
            </button>
            <button
              onClick={() => setViewMode("fullscreen")}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold rounded-xl transition-all ${
                viewMode === "fullscreen"
                  ? "bg-white text-indigo-600 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Fullscreen Web SaaS</span>
              <span className="sm:hidden">Web</span>
            </button>
          </div>
          
          <div className="flex items-center gap-3">
            <span className="hidden lg:flex text-slate-500 text-xs font-mono items-center gap-1.5 bg-emerald-50/70 border border-emerald-100 rounded-full py-1.5 px-3.5 shadow-sm">
              <Cloud className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
              <span className="text-emerald-700 font-bold">Firebase Live Sync</span>
              <span className="text-slate-400">({householdId})</span>
            </span>
            
            {/* Developer Console Toggle Link */}
            <button
              onClick={() => setIsDevConsoleOpen(true)}
              className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold py-2 px-3.5 rounded-xl transition duration-150 shadow-sm shrink-0"
              title="Open Mock SMS & Seeder Console"
            >
              <Terminal className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
              <span className="hidden sm:inline">Sandbox Console</span>
              <span className="sm:hidden">Dev</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Main Core Platform Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-5 lg:p-7 flex flex-col justify-center">
        {viewMode === "simulator" ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start w-full">
            
            {/* Left: SMS Simulator & Flow Explainer - 5/12 columns */}
            <div className="lg:col-span-5 space-y-6">
              <SmsSimulator
                onTransactionExtracted={handleTransactionExtracted}
                activeUser={activeUser}
                partnerUser={partnerUser}
              />

              {/* Data Extraction Mechanism Explainer Card */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl" />
                <h3 className="text-sm font-bold text-slate-100 tracking-wider uppercase mb-3 font-sans flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>SMS/Email Background Ingest</span>
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed mb-4">
                  In a production native application bundle, the Spend Radar client registers a secure OS-level broadcast interceptor or connects via IMAP alerts. When banks push UPI/credit card charges directly to the device, the app parses them autonomously:
                </p>
                <div className="space-y-3.5 text-xs">
                  <div className="flex gap-2.5 items-start">
                    <span className="w-5 h-5 rounded-full bg-slate-800 flex items-center justify-center font-bold text-[10px] text-zinc-350 shrink-0 mt-0.5">1</span>
                    <p className="text-slate-300 leading-snug"><strong className="text-slate-100 font-semibold">Instant Interception:</strong> Device captures SMS, UPI toast, or email receipt header (e.g. Swiggy, Uber, credit card push codes).</p>
                  </div>
                  <div className="flex gap-2.5 items-start">
                    <span className="w-5 h-5 rounded-full bg-slate-800 flex items-center justify-center font-bold text-[10px] text-zinc-350 shrink-0 mt-0.5">2</span>
                    <p className="text-slate-335 leading-snug"><strong className="text-slate-100 font-semibold">Gemini LLM Structuring:</strong> An embedded serverless runner analyzes the plaintext, formats transaction properties, tags categories, and checks anomaly rules.</p>
                  </div>
                  <div className="flex gap-2.5 items-start">
                    <span className="w-5 h-5 rounded-full bg-slate-800 flex items-center justify-center font-bold text-[10px] text-zinc-350 shrink-0 mt-0.5">3</span>
                    <p className="text-slate-335 leading-snug"><strong className="text-slate-100 font-semibold">Joint Ledger Sync:</strong> Updates are saved to Cloud Firestore, refreshing budgets and streaks in real-time across both partner screens simultaneously.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: iPhone Frame Running the App - 7/12 columns */}
            <div className="lg:col-span-7 flex justify-center w-full">
              <IPhoneFrame
                activeUser={activeUser}
                partnerUser={partnerUser}
                transactions={transactions}
                budget={budget}
                notification={iphoneNotification}
                onClearNotification={() => setIphoneNotification(null)}
                onStartLockScreen={false}
              >
                <div className="w-full h-full bg-white text-slate-900 flex flex-col">
                  <RadarApp
                    transactions={transactions}
                    setTransactions={setTransactions}
                    budget={budget}
                    setBudget={setBudget}
                    streaks={streaks}
                    insights={insights}
                    setInsights={setInsights}
                    activeUser={activeUser}
                    partnerUser={partnerUser}
                    onNotificationTriggered={triggerIphoneNotification}
                    onSwitchUser={handleSwitchUser}
                    isTourActive={isTourActive}
                    setIsTourActive={setIsTourActive}
                  />
                </div>
              </IPhoneFrame>
            </div>

          </div>
        ) : (
          /* Fullscreen widescreen SaaS view */
          <div className="bg-white border border-slate-100 rounded-3xl shadow-lg shadow-slate-100/30 overflow-hidden flex flex-col flex-1 min-h-[750px] w-full">
            <RadarApp
              transactions={transactions}
              setTransactions={setTransactions}
              budget={budget}
              setBudget={setBudget}
              streaks={streaks}
              insights={insights}
              setInsights={setInsights}
              activeUser={activeUser}
              partnerUser={partnerUser}
              onNotificationTriggered={triggerIphoneNotification}
              onSwitchUser={handleSwitchUser}
              isTourActive={isTourActive}
              setIsTourActive={setIsTourActive}
            />
          </div>
        )}
      </main>

      {/* Dev Sandbox Console Side Drawer */}
      <AnimatePresence>
        {isDevConsoleOpen && (
          <>
            {/* Backdrop blur overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDevConsoleOpen(false)}
              className="fixed inset-0 bg-slate-950/45 backdrop-blur-sm z-50 pointer-events-auto"
            />

            {/* Sidebar drawer card */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 26, stiffness: 220 }}
              className="fixed top-0 right-0 h-full w-[410px] max-w-[95vw] bg-slate-900 text-slate-100 shadow-2xl border-l border-slate-800 z-50 flex flex-col pointer-events-auto"
            >
              {/* Drawer Title Bar */}
              <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/40 shrink-0">
                <div className="flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-amber-400" />
                  <h3 className="text-xs font-bold text-slate-200 tracking-wider uppercase font-mono">Sandbox Dev Tools</h3>
                </div>
                <button
                  onClick={() => setIsDevConsoleOpen(false)}
                  className="w-8 h-8 rounded-full hover:bg-slate-800/80 flex items-center justify-center text-slate-400 hover:text-white transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer scroll container */}
              <div className="flex-1 overflow-y-auto p-5 space-y-6">
                
                {/* Database Reset panel */}
                <div className="bg-slate-950/40 border border-slate-800 p-5 rounded-2xl space-y-3.5 shadow-md">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
                    <h4 className="text-xs font-bold text-slate-200 tracking-wider uppercase font-zinc">Database State Manager</h4>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Instantly seed high-fidelity credit card transaction histories, sync fresh budgets, or wipe the joint ledger blank inside remote Firestore to evaluate cold-start states.
                  </p>
                  
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => {
                        handleResetSandbox("seeded");
                        setIsDevConsoleOpen(false);
                      }}
                      className="flex-1 bg-indigo-600 hover:bg-indigo-550 text-white text-[11px] font-extrabold py-3 px-2 rounded-xl transition duration-155 flex items-center justify-center gap-1.5 shadow shadow-indigo-900/50"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Seed Demo Ledger</span>
                    </button>
                    
                    <button
                      onClick={() => {
                        handleResetSandbox("empty");
                        setIsDevConsoleOpen(false);
                      }}
                      className="flex-1 bg-transparent hover:bg-slate-800 border border-slate-800 text-slate-300 text-[11px] font-bold py-3 px-2 rounded-xl transition duration-155 flex items-center justify-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-450" />
                      <span>Wipe Blank</span>
                    </button>
                  </div>
                </div>

                {/* SMS Live Simulator box */}
                <div className="border border-slate-800 bg-slate-950/20 rounded-2xl overflow-hidden relative shadow-sm">
                  <div className="absolute top-0 right-0 py-0.5 px-2 bg-indigo-900 border-l border-b border-indigo-700/50 rounded-bl text-[8px] font-bold uppercase tracking-wider text-indigo-300">
                    Gemini AI Agent
                  </div>
                  <div className="p-4 border-b border-slate-800 bg-slate-900/40">
                    <h4 className="text-xs font-extrabold tracking-wide text-zinc-100 flex items-center gap-1.5">
                      <span>MOCK SMS CO-PILOT EXTRACTOR</span>
                    </h4>
                    <p className="text-[10px] text-zinc-400 mt-1 leading-relaxed animate-pulse">
                      Select simulated notification templates below. The Gemini compiler reads, extracts transaction telemetry, categories, and logs them in realtime.
                    </p>
                  </div>
                  <div className="bg-slate-900/80">
                    <SmsSimulator
                      onTransactionExtracted={handleTransactionExtracted}
                      activeUser={activeUser}
                      partnerUser={partnerUser}
                    />
                  </div>
                </div>

              </div>

              {/* Drawer footer label */}
              <div className="p-4 border-t border-slate-800/80 text-center bg-slate-950/40 shrink-0">
                <span className="text-[10px] font-mono text-slate-500">Documented MVP Sandbox Database Connector</span>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Ambient Footer */}
      <footer className="border-t border-slate-100 bg-white py-5 text-center text-[11px] text-slate-400 tracking-wide font-sans shadow-inner">
        🚀 Spend Radar © 2026. Made with Google AI Studio & Gemini-3.5-Flash. Full-Fledged Responsive Web Workspace.
      </footer>

    </div>
  );
}
