import React, { useState } from "react";
import { SmsTemplate, User } from "../types";
import { PRESET_SMS_TEMPLATES } from "../data";
import { Sparkles, Send, AlertCircle, RefreshCw, Smartphone, CreditCard } from "lucide-react";

interface SmsSimulatorProps {
  onTransactionExtracted: (extracted: {
    merchant: string;
    amount: number;
    method: string;
    category: string;
    isAnomalous: boolean;
    userId: string;
    rawText: string;
  }) => void;
  activeUser: User;
  partnerUser: User;
}

export default function SmsSimulator({
  onTransactionExtracted,
  activeUser,
  partnerUser,
}: SmsSimulatorProps) {
  const [selectedUser, setSelectedUser] = useState<"rohan" | "partner">("rohan");
  const [customText, setCustomText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<any | null>(null);

  const simulatePreset = async (template: SmsTemplate) => {
    await parseSms(template.text, template.suggestedUser === "rohan" ? activeUser.id : partnerUser.id);
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customText.trim()) return;
    const targetUserId = selectedUser === "rohan" ? activeUser.id : partnerUser.id;
    await parseSms(customText, targetUserId);
  };

  const parseSms = async (text: string, userId: string) => {
    setIsLoading(true);
    setError(null);
    setSuccessInfo(null);

    try {
      const response = await fetch("/api/parse-transaction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: text }),
      });

      if (!response.ok) {
        throw new Error(`Failed with status: ${response.status}`);
      }

      const decoded = await response.json();
      
      const payload = {
        merchant: decoded.merchant,
        amount: Number(decoded.amount),
        method: decoded.method,
        category: decoded.category,
        isAnomalous: !!decoded.isAnomalous,
        userId: userId,
        rawText: text,
      };

      setSuccessInfo({
        ...payload,
        isSimulated: decoded.isSimulated
      });

      // Call the parent callback to update the state & display notifications
      onTransactionExtracted(payload);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "An error occurred while calling the Gemini parser.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white border border-slate-100 rounded-3xl p-6 text-slate-900 flex flex-col h-full shadow-sm overflow-y-auto max-h-[850px] scrollbar-thin">
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="w-5 h-5 text-indigo-600" />
        <h2 className="text-xl font-bold font-sans tracking-tight">AI Ingestion Simulator</h2>
      </div>

      <p className="text-xs text-slate-500 mb-6 leading-relaxed">
        Spend Radar intercepts bank transaction notifications (SMS or email receipts) on iOS instantly to bypass manual logging altogether.
        Select a template or type custom text below to test the <span className="text-indigo-600 font-semibold font-mono">gemini-3.5-flash</span> parser.
      </p>

      {/* Preset Bank Alerts list */}
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
        Preset Financial Triggers
      </h3>
      <div className="grid grid-cols-1 gap-2.5 mb-6">
        {PRESET_SMS_TEMPLATES.map((tpl, idx) => (
          <button
            key={idx}
            onClick={() => simulatePreset(tpl)}
            disabled={isLoading}
            className="text-left text-xs bg-slate-50 hover:bg-slate-100/80 border border-slate-100 hover:border-slate-200 transition p-3 rounded-xl flex items-start gap-2.5 group disabled:opacity-50 shadow-sm"
          >
            <Smartphone className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-center mb-1">
                <span className="font-mono text-[10px] text-slate-400 font-bold uppercase tracking-tight">
                  SMS: {tpl.sender}
                </span>
                <span className="text-[9px] bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded text-indigo-600 font-bold">
                  {tpl.suggestedUser === "rohan" ? "Rohan's phone" : "Nisha's phone"}
                </span>
              </div>
              <p className="text-slate-600 line-clamp-2 italic leading-relaxed text-[11px] group-hover:text-slate-850">
                "{tpl.text}"
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Custom SMS Input Form */}
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
        Simulate Custom Notification
      </h3>
      <form onSubmit={handleCustomSubmit} className="space-y-4 mb-3">
        <div>
          <label className="block text-[10px] uppercase font-semibold text-slate-400 mb-2">
            Received On Device
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setSelectedUser("rohan")}
              className={`py-2 text-xs rounded-xl font-medium border transition flex items-center justify-center gap-1.5 ${
                selectedUser === "rohan"
                  ? "bg-indigo-600 border-indigo-600 text-white font-bold shadow-sm shadow-indigo-100"
                  : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"
              }`}
            >
              🧔 Rohan's iPhone
            </button>
            <button
              type="button"
              onClick={() => setSelectedUser("partner")}
              className={`py-2 text-xs rounded-xl font-medium border transition flex items-center justify-center gap-1.5 ${
                selectedUser === "partner"
                  ? "bg-rose-600 border-rose-600 text-white font-bold shadow-sm shadow-rose-100"
                  : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"
              }`}
            >
              👩‍💼 Nisha's iPhone
            </button>
          </div>
        </div>

        <div>
          <label className="block text-[10px] uppercase font-semibold text-slate-400 mb-1.5">
            Raw Notification String
          </label>
          <textarea
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            placeholder="e.g. Spent Rs 750 at Zara Delhi under HDFC UPI..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 font-sans min-h-[70px] resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading || !customText.trim()}
          className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-3 px-4 rounded-xl transition flex items-center justify-center gap-2 shadow-sm hover:shadow-indigo-600/10 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          {isLoading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Analyzing with Gemini...</span>
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              <span>Analyze & Ingest Notification</span>
            </>
          )}
        </button>
      </form>

      {/* Parser Response Display */}
      {isLoading && (
        <div className="bg-slate-50 rounded-2xl border border-slate-100 p-4 text-center mt-3 animate-pulse space-y-2 shadow-inner">
          <div className="h-3 w-1/3 bg-slate-200 mx-auto rounded"></div>
          <p className="text-[11px] text-indigo-600 font-mono">Running LLM structured parse...</p>
          <div className="h-2 w-3/4 bg-slate-200 mx-auto rounded"></div>
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-rose-800 text-xs flex mt-3 items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-rose-900">Processing Error</p>
            <p className="text-rose-700 text-[11px] leading-relaxed mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {successInfo && !isLoading && (
        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 text-emerald-800 text-xs mt-3 flex flex-col gap-2 shadow-sm animate-fadeIn">
          <div className="flex items-center justify-between">
            <span className="font-bold text-emerald-900 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              Gemini Parsing Complete!
            </span>
            <span className="text-[9px] bg-emerald-100/60 border border-emerald-200 px-2 py-0.5 rounded text-emerald-700 font-mono font-bold scale-95">
              {successInfo.isSimulated ? "Simulated API" : "Real LLM Key"}
            </span>
          </div>

          <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 space-y-1.5 font-mono text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-400 font-medium">Merchant:</span>
              <span className="text-slate-800 font-bold">{successInfo.merchant}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-medium">Amount:</span>
              <span className="text-indigo-600 font-extrabold">₹{successInfo.amount.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-medium">Category:</span>
              <span className="text-emerald-700 font-bold">{successInfo.category}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-medium">Method:</span>
              <span className="text-slate-700 font-medium">{successInfo.method}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-medium">Anomalous:</span>
              <span className={successInfo.isAnomalous ? "text-rose-600 font-bold" : "text-slate-500"}>
                {successInfo.isAnomalous ? "YES" : "NO"}
              </span>
            </div>
          </div>

          <p className="text-[10px] text-slate-500 italic mt-0.5 leading-snug">
            Check the iOS Simulator's screen. A mock notification has fired, and the transaction is saved!
          </p>
        </div>
      )}
    </div>
  );
}
