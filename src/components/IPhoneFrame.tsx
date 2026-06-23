import React, { useState, useEffect } from "react";
import { User, Transaction, HouseholdBudget } from "../types";
import { Smartphone, Wifi, Battery, ShieldAlert, Sparkles, AlertCircle, Volume2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface IPhoneFrameProps {
  children: React.ReactNode;
  activeUser: User;
  partnerUser: User;
  transactions: Transaction[];
  budget: HouseholdBudget;
  notification: { message: string; isUrgent?: boolean; id: number } | null;
  onClearNotification: () => void;
  onStartLockScreen: boolean;
}

export default function IPhoneFrame({
  children,
  activeUser,
  partnerUser,
  transactions,
  budget,
  notification,
  onClearNotification,
  onStartLockScreen = false,
}: IPhoneFrameProps) {
  const [screenState, setScreenState] = useState<"lock" | "home" | "app">("app");
  
  // Real-time dynamic clock for iOS Status Bar
  const [formattedTime, setFormattedTime] = useState("");
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      let hours = now.getHours();
      const minutes = String(now.getMinutes()).padStart(2, "0");
      setFormattedTime(`${hours}:${minutes}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000 * 30);
    return () => clearInterval(interval);
  }, []);

  // Today joint spend calculation for Home Screen widgets
  const [todaySpend, setTodaySpend] = useState(0);
  const [monthSpend, setMonthSpend] = useState(0);

  useEffect(() => {
    const nowStr = new Date().toISOString().split("T")[0]; // today's date
    let rawToday = 0;
    let rawMonth = 0;

    transactions.forEach((tx) => {
      if (tx.category !== "Investments") {
        rawMonth += tx.amount;
        if (tx.timestamp.startsWith(nowStr)) {
          rawToday += tx.amount;
        }
      }
    });

    setTodaySpend(rawToday || 1240); // default to PRD value if ledger is empty
    setMonthSpend(rawMonth || 22400);
  }, [transactions]);

  const remainingBudget = Math.max(budget.netOperationalLimit - monthSpend, 0);
  const exhaustionRate = Math.min(Math.round((monthSpend / budget.netOperationalLimit) * 100), 100);

  return (
    <div className="flex flex-col items-center">
      
      {/* Physical phone device frame wrapper */}
      <div className="relative w-[375px] h-[812px] bg-slate-950 rounded-[55px] p-3.5 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.8)] border-[6px] border-slate-800 ring-4 ring-slate-900 overflow-hidden select-none select-none">
        
        {/* Dynamic Island / Camera Notch */}
        <div className="absolute top-5 left-1/2 transform -translate-x-1/2 w-28 h-6 bg-black rounded-full z-50 flex items-center justify-between px-3">
          <div className="w-2.5 h-2.5 rounded-full bg-slate-900" />
          <div className="w-4 h-1.5 rounded-full bg-slate-900" />
          <div className="w-1.5 h-1.5 rounded-full bg-[#051125]" />
        </div>

        {/* Physical sound / lock sidebar buttons representation */}
        <div className="absolute left-[-9px] top-28 w-2 h-7 bg-slate-800 rounded-l-md" />
        <div className="absolute left-[-9px] top-40 w-2 h-11 bg-slate-800 rounded-l-md" />
        <div className="absolute left-[-9px] top-56 w-2 h-11 bg-slate-800 rounded-l-md" />
        <div className="absolute right-[-9px] top-40 w-2 h-16 bg-slate-800 rounded-r-md" />

        {/* Real-time iOS Status Bar floating overlay */}
        <div className="absolute top-3.5 left-8 right-8 h-8 z-40 flex justify-between items-center px-2 text-slate-100 text-xs font-semibold font-sans">
          <span>{formattedTime}</span>
          <div className="flex items-center gap-1.5 scale-90">
            <Wifi className="w-3.5 h-3.5" />
            <span className="font-mono text-[9px] font-bold tracking-tighter">5G</span>
            <Battery className="w-4 h-4 text-emerald-400 rotate-9" />
          </div>
        </div>

        {/* Dynamic iOS Push Notification Banner */}
        <AnimatePresence>
          {notification && (
            <motion.div
              initial={{ y: -100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -100, opacity: 0 }}
              className="absolute top-10 left-4 right-4 bg-slate-900/95 backdrop-blur-md border border-slate-800/80 rounded-2xl p-3.5 shadow-2xl z-50 flex gap-2.5 items-start cursor-pointer hover:bg-slate-850"
              onClick={() => {
                setScreenState("app");
                onClearNotification();
              }}
            >
              <div className="w-7 h-7 rounded-lg bg-amber-500 shrink-0 flex items-center justify-center font-black text-xs text-slate-950">
                SR
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-slate-400">SPEND RADAR</span>
                  <span className="text-[8px] text-slate-500 font-semibold uppercase tracking-wider">now</span>
                </div>
                <p className="text-[11.5px] text-slate-100 font-sans mt-0.5 leading-relaxed font-semibold">
                  {notification.message}
                </p>
                <div className="flex items-center gap-1 text-[9px] text-slate-500 mt-1">
                  <Sparkles className="w-2.5 h-2.5 text-amber-500 shrink-0" />
                  <span>Gemini parsed background context</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Interactive screen layers */}
        <div className="w-full h-full rounded-[41px] overflow-hidden bg-slate-950 relative">
          
          {/* iOS WALLPAPER BACKGROUND */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#1b2a4a] via-[#091530] to-[#040814] -z-10" />

          {/* LAYER 1: LOCK SCREEN */}
          {screenState === "lock" && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full h-full flex flex-col justify-between p-6 pt-12 text-slate-100 select-none relative"
            >
              {/* Date & Big iOS Clock */}
              <div className="text-center space-y-1">
                <p className="text-xs font-semibold text-slate-300 uppercase tracking-wider font-sans mt-2">
                  {new Date().toLocaleDateString("en-IN", { weekday: "long", month: "long", day: "numeric" })}
                </p>
                <h1 className="text-6xl font-extrabold tracking-tighter text-slate-50 relative mt-1 font-sans">
                  {formattedTime}
                </h1>

                {/* LOCK SCREEN ACCESSORY WIDGET from PRD */}
                <div className="mt-4 inline-flex items-center gap-2 px-3 py-1 bg-slate-900/60 border border-slate-800/40 rounded-full text-[10px] font-bold text-slate-300 backdrop-blur-sm">
                  <span>REMAINING BUDGET:</span>
                  <span className="text-emerald-400 font-mono">₹{remainingBudget.toLocaleString("en-IN")}</span>
                </div>
              </div>

              {/* Stacked active notifications */}
              <div className="flex-1 flex flex-col justify-end gap-2.5 mb-10 overflow-y-auto max-h-[300px]">
                <div className="bg-slate-900/80 backdrop-blur-md border border-slate-850 p-3 rounded-2xl space-y-1">
                  <div className="flex justify-between text-[9px] text-slate-400">
                    <span className="font-bold flex items-center gap-1"><Volume2 className="w-3 h-3 text-amber-400" /> SPEND SHIELD</span>
                    <span>9:40 AM</span>
                  </div>
                  <p className="text-[11px] text-slate-200">Warning: Rohan has spent 2.4x the standard baseline average today alone!</p>
                </div>

                <div className="bg-slate-900/80 backdrop-blur-md border border-slate-850 p-3 rounded-2xl space-y-1">
                  <div className="flex justify-between text-[9px] text-slate-400">
                    <span className="font-bold flex items-center gap-1">🏦 HDFC NOTIFICATION</span>
                    <span>Yesterday</span>
                  </div>
                  <p className="text-[11px] text-slate-300">Zippy: Ingested ₹499 spent at Swiggy via HDFC Card ending 4321.</p>
                </div>
              </div>

              {/* Swipe/Click sliding Unlock trigger */}
              <button 
                onClick={() => setScreenState("home")}
                className="w-full py-4.5 bg-slate-900/30 border border-slate-850/20 backdrop-blur-md hover:bg-slate-900/60 text-slate-100 rounded-2xl text-xs font-bold tracking-wide transition flex items-center justify-center gap-2 animate-bounce cursor-pointer mb-5"
              >
                <span>Swipe up or click to Unlock 🔓</span>
              </button>
            </motion.div>
          )}

          {/* LAYER 2: HOME SCREEN WITH LIVE GLANCEABLE WIDGETS */}
          {screenState === "home" && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full h-full p-5 pt-12 flex flex-col justify-between relative overflow-y-auto select-none"
            >
              <div className="space-y-4">
                
                {/* 2A: Row of small and custom widgets */}
                <div className="grid grid-cols-2 gap-3.5">
                  
                  {/* [SMALL WIDGET from PRD] */}
                  <div 
                    onClick={() => setScreenState("app")}
                    className="aspect-square bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-3.5 rounded-3xl cursor-pointer flex flex-col justify-between shadow-lg relative group transition hover:border-slate-700/60 overflow-hidden"
                  >
                    <div className="flex justify-between items-start">
                      <span className="text-[8px] font-extrabold text-slate-500 uppercase tracking-widest font-mono">Spend Radar</span>
                      <Sparkles className="w-3 h-3 text-amber-500" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight font-mono">TODAY SPEND</p>
                      <h3 className="text-lg font-black text-slate-50 mt-1 font-mono">
                        ₹{todaySpend.toLocaleString("en-IN")}
                      </h3>
                    </div>
                  </div>

                  {/* MINI CLOCK / WEATHER WIDGET */}
                  <div className="aspect-square bg-gradient-to-br from-blue-950/40 to-slate-900 border border-slate-850 p-3.5 rounded-3xl flex flex-col justify-between shadow-lg">
                    <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wide">Mumbai</span>
                    <div>
                      <h3 className="text-3xl font-light text-slate-100">28°</h3>
                      <p className="text-[10px] text-slate-400">Mostly Clear</p>
                    </div>
                  </div>
                </div>

                {/* 2B: [MEDIUM WIDGET: SUMMARY from PRD] */}
                <div 
                  onClick={() => setScreenState("app")}
                  className="w-full bg-slate-900 border border-slate-800 p-4 rounded-[28px] cursor-pointer shadow-lg space-y-3 hover:border-slate-700 transition"
                >
                  <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 font-mono tracking-tight uppercase">
                    <span>Joint Spending Summary</span>
                    <span className="text-amber-500 flex items-center gap-0.5"><Sparkles className="w-2.5 h-2.5" /> LIVE</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[9px] text-slate-500 block uppercase font-mono font-bold leading-none">Today spend</span>
                      <span className="font-extrabold text-slate-100 mt-1 block font-mono">₹{todaySpend.toLocaleString("en-IN")}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-500 block uppercase font-mono font-bold leading-none">Month totals</span>
                      <span className="font-extrabold text-slate-100 mt-1 block font-mono">₹{monthSpend.toLocaleString("en-IN")}</span>
                    </div>
                  </div>

                  {/* Progress Gauge representing 52% or active dynamic */}
                  <div className="space-y-1 pt-1">
                    <div className="flex justify-between items-center text-[9px] text-slate-400 font-semibold font-mono leading-none">
                      <span>Exhaustion Level</span>
                      <span className={exhaustionRate > 80 ? "text-rose-400" : "text-amber-400"}>{exhaustionRate}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${exhaustionRate > 80 ? 'bg-rose-500' : 'bg-amber-500'}`} 
                        style={{ width: `${exhaustionRate}%` }} 
                      />
                    </div>
                  </div>
                </div>

                {/* 2C: [LARGE WIDGET: BUDGET GAUGE BREAKDOWN from PRD] */}
                <div 
                  onClick={() => setScreenState("app")}
                  className="w-full bg-slate-950/80 border border-slate-900 p-4 rounded-[28px] cursor-pointer shadow-lg space-y-3 hover:border-slate-850 transition text-slate-200"
                >
                  <div className="flex justify-between items-end">
                    <span className="text-[9px] font-extrabold text-slate-500 uppercase tracking-widest font-mono">Categories Track</span>
                    <span className="text-[9px] text-emerald-400 font-bold flex items-center gap-0.5">₹{remainingBudget.toLocaleString("en-IN")} Left</span>
                  </div>

                  {/* Progress bars matching exact custom style in PRD */}
                  <div className="space-y-2 text-[10px]">
                    {budget.categories.slice(0, 3).map((cat, idx) => {
                      const sharePct = Math.min(Math.round((cat.spent / cat.limit) * 100), 100);
                      return (
                        <div key={idx} className="space-y-1">
                          <div className="flex justify-between text-[9px] text-slate-400 font-medium">
                            <span className="font-bold">{cat.category}</span>
                            <span className="font-mono">{sharePct}%</span>
                          </div>
                          <div className="w-full h-1 bg-slate-900 rounded-full overflow-hidden">
                            <div className="bg-amber-500 h-full rounded-full" style={{ width: `${sharePct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>

              {/* Grid of iOS App Icons at the bottom */}
              <div className="grid grid-cols-4 gap-4 px-2 pb-5 text-center">
                {/* Spend Radar App Launcher icon */}
                <button 
                  onClick={() => setScreenState("app")}
                  className="flex flex-col items-center gap-1 cursor-pointer select-none group"
                >
                  <div className="w-12 h-12 rounded-2xl bg-amber-500 hover:bg-amber-400 transition flex items-center justify-center font-bold text-slate-950 text-xl shadow-lg shadow-amber-500/20 ring-2 ring-slate-950 group-active:scale-95 duration-100">
                    SR
                  </div>
                  <span className="text-[9px] text-slate-200 font-medium truncate w-full shadow-inner leading-none">Spend Radar</span>
                </button>

                <div className="flex flex-col items-center gap-1">
                  <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-xl shadow">
                    🧭
                  </div>
                  <span className="text-[9px] text-slate-400 leading-none">Safari</span>
                </div>

                <div className="flex flex-col items-center gap-1">
                  <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-xl shadow">
                    📅
                  </div>
                  <span className="text-[9px] text-slate-400 leading-none">Calendar</span>
                </div>

                <button 
                  onClick={() => setScreenState("lock")}
                  className="flex flex-col items-center gap-1"
                >
                  <div className="w-12 h-12 rounded-2xl bg-slate-905 border border-slate-900 flex items-center justify-center text-lg shadow">
                    🔒
                  </div>
                  <span className="text-[9px] text-slate-400 leading-none">Lock</span>
                </button>
              </div>

            </motion.div>
          )}

          {/* LAYER 3: APPS VIEW */}
          {screenState === "app" && (
            <div className="w-full h-full relative pt-4 select-none">
              
              {/* Virtual iOS App frame */}
              {children}

              {/* Native iOS Home Bar bottom click-and-minimize trigger */}
              <div 
                onClick={() => setScreenState("home")}
                className="absolute bottom-1.5 left-1/2 transform -translate-x-1/2 w-32 h-1.5 bg-slate-400/60 rounded-full hover:bg-slate-300 transition cursor-pointer z-50 shadow-inner"
                title="Go to Home Screen"
              />
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
