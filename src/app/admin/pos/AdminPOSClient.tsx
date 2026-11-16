"use client";

import { useState, useRef, useTransition } from "react";
import { searchProducts } from "../settings/price-actions";
import { manualCreatePosOrder } from "./pos-actions";
import { Search, PackageCheck, UserCircle, Zap, ShieldCheck, CheckCircle2, AlertCircle, Clock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import PremiumInvoice from "@/components/shared/PremiumInvoice";

export default function AdminPOSClient() {
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchTimeout = useRef<NodeJS.Timeout | null>(null);

  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [customerNo, setCustomerNo] = useState("");

  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const [lastTransaction, setLastTransaction] = useState<any | null>(null);
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);

    if (searchTimeout.current) clearTimeout(searchTimeout.current);

    if (val.trim().length >= 2) {
      setIsSearching(true);
      searchTimeout.current = setTimeout(async () => {
        const results = await searchProducts(val);
        setSearchResults(results);
        setIsSearching(false);
      }, 500);
    } else {
      setSearchResults([]);
      setIsSearching(false);
    }
  };

  const handleSelectProduct = (product: any) => {
    setSelectedProduct(product);
    setQuery("");
    setSearchResults([]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !customerNo) return;

    startTransition(async () => {
      setLastTransaction(null);
      const res = await manualCreatePosOrder(selectedProduct.sku, customerNo);
      
      if (res.success) {
        setToast({ msg: res.message, type: "success" });
        setLastTransaction(res.transaction);
        setRecentTransactions(prev => [res.transaction, ...prev].slice(0, 5));
        setSelectedProduct(null);
        setCustomerNo("");
      } else {
        setToast({ msg: res.message, type: "error" });
      }
      
      setTimeout(() => setToast(null), 8000);
    });
  };

  return (
    <div className="max-w-6xl space-y-8 pb-12">
      {/* Header */}
      <div className="px-panel relative overflow-hidden p-8">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#E8F5DF] text-grass-d flex items-center justify-center flex-shrink-0">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <h1 className="px-title px-title-shadow text-3xl md:text-4xl text-ink">Kasir POS Manual</h1>
            <p className="text-ink-2 mt-2 max-w-2xl leading-relaxed">
              Fasilitas kasir offline. Potong saldo Digiflazz secara langsung tanpa via Midtrans untuk melayani pembeli tunai atau jastip.
            </p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_400px_300px] gap-6 items-start">
        
        {/* Input Column */}
        <div className="bg-panel px-flat p-6 rounded-3xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* 1. Product Search */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest text-ink-2 flex items-center gap-2">
                <PackageCheck className="w-4 h-4" /> Cari Produk Digiflazz
              </label>
              
              {!selectedProduct ? (
                <div className="relative">
                  <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                    {isSearching ? (
                       <div className="w-5 h-5 border-2 border-grass border-t-blue-500 rounded-full animate-spin" />
                    ) : (
                       <Search className="w-5 h-5 text-ink-2" />
                    )}
                  </div>
                  <input
                    type="text"
                    value={query}
                    onChange={handleSearch}
                    placeholder="Ketik nama game / SKU..."
                    className="w-full bg-white border border-ink/20 rounded-2xl py-4 pl-12 pr-4 text-ink focus:border-grass-d focus:ring-1 focus:ring-gold/50 outline-none transition-all"
                  />
                  
                  {/* Results Dropdown */}
                  <AnimatePresence>
                    {searchResults.length > 0 && (
                      <motion.div 
                        initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                        className="absolute z-10 w-full mt-2 bg-panel px-flat rounded-2xl max-h-64 overflow-y-auto"
                      >
                        {searchResults.map((item) => (
                          <button
                            key={item.sku}
                            type="button"
                            onClick={() => handleSelectProduct(item)}
                            className="w-full text-left p-4 hover:bg-slot border-b border-ink/20 transition-colors flex items-center justify-between group"
                          >
                            <div>
                               <p className="text-ink font-bold group-hover:text-grass-d transition-colors">{item.name}</p>
                               <span className="text-[10px] uppercase tracking-widest text-ink-2">{item.brand} • SKU: {item.sku}</span>
                            </div>
                            <p className="font-mono text-grass-d font-bold">Rp {item.price.toLocaleString("id-ID")}</p>
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="bg-[#E8F5DF] border border-grass p-4 rounded-2xl flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-ink mb-1"><span className="text-grass-d">Terpilih:</span> {selectedProduct.name}</p>
                    <p className="text-xs text-ink-2 tracking-widest font-mono">SKU: {selectedProduct.sku} | Harga: Rp {selectedProduct.price.toLocaleString("id-ID")}</p>
                  </div>
                  <button type="button" onClick={() => setSelectedProduct(null)} className="text-redstone hover:text-redstone text-xs font-bold underline">Ubah</button>
                </div>
              )}
            </div>

            {/* 2. Target ID Input */}
            <div className="space-y-2">
               <label className="text-xs font-bold uppercase tracking-widest text-ink-2 flex items-center gap-2">
                 <UserCircle className="w-4 h-4" /> ID Tujuan / No HP
               </label>
               <input 
                 type="text"
                 required
                 value={customerNo}
                 onChange={(e) => setCustomerNo(e.target.value)}
                 placeholder="Contoh: 123456781234 (gabung game+zone)"
                 className="w-full bg-panel-2 border border-ink/20 rounded-2xl p-4 text-ink font-mono focus:border-grass-d focus:ring-1 focus:ring-gold/50 outline-none transition-all"
               />
               <p className="text-[10px] text-ink-2">Note: Bila game butuh Server ID, gabungkan murni angkanya tanpa spasi.</p>
            </div>

            <button 
              type="submit"
              disabled={isPending || !selectedProduct || !customerNo}
              className="w-full bg-grass-d hover:bg-grass disabled:bg-slot disabled:text-ink-2 text-white rounded-2xl py-4 font-black transition-all flex items-center justify-center gap-2 "
            >
              {isPending ? (
                 <div className="w-5 h-5 border-2 border-ink/20 border-t-white rounded-full animate-spin" />
              ) : (
                <>Bayar Pakai Saldo Digiflazz <Zap className="w-4 h-4" /></>
              )}
            </button>
            
          </form>
        </div>

        {/* Status Dashboard Panel */}
        <div className="bg-panel md: border border-grass p-6 rounded-3xl relative overflow-hidden flex flex-col justify-center print:flex print:absolute print:inset-0 print:border-none print:shadow-none print:w-full print:h-full print:z-[999999] print:bg-white print:p-0">
          <ShieldCheck className="absolute -bottom-10 -left-10 w-64 h-64 text-grass-d/10 print:hidden" />
          
          {lastTransaction ? (
            <motion.div 
              key={lastTransaction.orderId}
              initial={{ opacity: 0, x: 20 }} 
              animate={{ opacity: 1, x: 0 }} 
              className="relative z-10 w-full flex flex-col items-center"
            >
              <PremiumInvoice transaction={lastTransaction} showPrintButton={true} />
            </motion.div>
          ) : (
             <div className="relative z-10 text-center opacity-40 py-20">
                <Zap className="w-12 h-12 mx-auto mb-4" />
                <p className="font-bold">Menunggu Perintah</p>
                <p className="text-xs mt-2">Invoice akan muncul di sini.</p>
             </div>
          )}
        </div>

        {/* Recent Side History */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-ink-2 px-2 flex items-center gap-2">
            <Clock className="w-4 h-4" /> Riwayat Sesi Ini
          </h3>
          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {recentTransactions.map((t) => (
                <motion.button
                  key={t.orderId}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  onClick={() => setLastTransaction(t)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all relative overflow-hidden group ${
                    lastTransaction?.orderId === t.orderId 
                    ? "bg-[#E8F5DF] border-grass ring-1 ring-gold" 
                    : "bg-panel border-ink/20 hover:border-ink/20"
                  }`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <p className="text-[10px] font-mono font-bold text-ink-2 group-hover:text-grass-d transition-colors uppercase">
                      {t.orderId.split('-').pop()}
                    </p>
                    <span className="text-[9px] text-ink-2">Terbaru</span>
                  </div>
                  <p className="text-xs font-bold text-ink truncate mb-1">{t.productName}</p>
                  <div className="flex justify-between items-center">
                    <p className="text-[10px] text-grass-d font-bold">{t.gameId}</p>
                    <p className="text-[10px] font-black text-ink">Rp {t.price.toLocaleString("id-ID")}</p>
                  </div>
                  
                  {lastTransaction?.orderId === t.orderId && (
                    <motion.div layoutId="active-indicator" className="absolute left-0 top-0 bottom-0 w-1 bg-grass-d" />
                  )}
                </motion.button>
              ))}
            </AnimatePresence>

            {recentTransactions.length === 0 && (
              <div className="border border-dashed border-ink/20 rounded-2xl p-8 text-center bg-panel-2">
                <p className="text-[10px] text-ink-2 font-bold uppercase tracking-widest">Kosong</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-8 right-8 z-[100]">
          <motion.div 
            initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className={`px-6 py-4 rounded-2xl flex items-center gap-3 text-ink font-bold ${
              toast.type === "success" ? "bg-grass-d" : "bg-redstone"
            }`}
          >
            {toast.type === "success" ? <CheckCircle2 className="w-6 h-6" /> : <AlertCircle className="w-6 h-6" />}
            {toast.msg}
          </motion.div>
        </div>
      )}
    </div>
  );
}
