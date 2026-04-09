"use client";

import { useRef } from "react";
import { formatRupiah, formatDate } from "@/lib/utils";
import { CheckCircle2, XCircle, Clock, Printer, TicketCheck } from "lucide-react";

interface InvoiceProps {
  transaction: {
    orderId: string;
    productName: string;
    price: number;
    gameId: string;
    zoneId?: string | null;
    status: string;
    digiflazzNote?: string | null;
    createdAt: Date | string;
    updatedAt?: Date | string;
  } | null;
  showPrintButton?: boolean;
}

export default function PremiumInvoice({ transaction, showPrintButton = true }: InvoiceProps) {
  const printRef = useRef<HTMLDivElement>(null);

  if (!transaction) return null;

  const isSuccess = transaction.status === "SUCCESS" || transaction.status === "Sukses";
  const isFailed = transaction.status === "FAILED" || transaction.status === "Gagal";
  const isPending = !isSuccess && !isFailed;

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      <div className="flex justify-center w-full my-6 print:hidden z-20 relative">
        {showPrintButton && (
          <button 
            onClick={handlePrint}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white font-bold py-2.5 px-6 rounded-xl shadow-lg transition-all"
          >
            <Printer className="w-5 h-5" />
            Cetak Invoice
          </button>
        )}
      </div>

      <div 
        id="printable-invoice"
        ref={printRef}
        className="w-full max-w-sm sm:max-w-md mx-auto bg-[#111823]/90 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 shadow-[0_20px_50px_rgba(0,0,0,0.5)] relative overflow-hidden 
        print:absolute print:left-0 print:top-0 print:m-0 print:w-full print:bg-white print:border-none print:shadow-none print:text-black print:overflow-visible print:z-[999999]"
      >
        {/* Header / Logo Area */}
        <div className="text-center mb-6 pb-6 border-b border-white/10 print:border-slate-300 border-dashed">
          <h2 className="text-2xl font-black text-white tracking-widest print:text-black">ETERSHOP</h2>
          <p className="text-[10px] text-slate-400 mt-1 print:text-slate-600 font-semibold uppercase tracking-widest">Pusat Layanan Digital</p>
        </div>

        {/* Status Badge */}
        <div className="flex justify-center mb-6">
          {isSuccess ? (
             <div className="flex flex-col items-center gap-2">
               <div className="w-14 h-14 bg-emerald-500/10 rounded-full flex items-center justify-center print:bg-white border border-emerald-500/30 print:border-emerald-500/50">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 print:text-emerald-500" />
               </div>
               <span className="text-lg font-black text-emerald-400 tracking-widest mt-1 print:text-emerald-600">L U N A S</span>
             </div>
          ) : isFailed ? (
             <div className="flex flex-col items-center gap-2">
               <div className="w-14 h-14 bg-rose-500/10 rounded-full flex items-center justify-center print:bg-white border border-rose-500/30 print:border-rose-500/50">
                  <XCircle className="w-8 h-8 text-rose-500" />
               </div>
               <span className="text-lg font-black text-rose-400 tracking-widest mt-1 print:text-rose-600">G A G A L</span>
             </div>
          ) : transaction.status === "PAID" ? (
             <div className="flex flex-col items-center gap-2">
               <div className="w-14 h-14 bg-blue-500/10 rounded-full flex items-center justify-center print:bg-white border border-blue-500/30 print:border-blue-500/50">
                  <Clock className="w-8 h-8 text-blue-400 animate-pulse print:text-blue-500" />
               </div>
               <span className="text-lg font-black text-blue-400 tracking-widest mt-1 print:text-blue-600">DIPROSES</span>
             </div>
          ) : (
             <div className="flex flex-col items-center gap-2">
               <div className="w-14 h-14 bg-yellow-500/10 rounded-full flex items-center justify-center print:bg-white border border-yellow-500/30 print:border-yellow-500/50">
                  <Clock className="w-8 h-8 text-yellow-400 animate-pulse print:text-yellow-600" />
               </div>
               <span className="text-lg font-black text-yellow-400 tracking-widest mt-1 print:text-yellow-600">P E N D I N G</span>
             </div>
          )}
        </div>

        {/* Internal ID Section */}
        <div className="bg-[#0a0f16]/80 p-4 rounded-xl border border-white/5 mb-6 print:bg-slate-50 print:border-slate-300">
           <p className="text-[10px] uppercase font-bold tracking-widest text-slate-500 mb-1 print:text-slate-500">Nomor Pesanan</p>
           <div className="flex items-center gap-2 text-sm text-white font-mono font-bold break-all print:text-black">
             <TicketCheck className="w-4 h-4 text-blue-400 print:text-slate-400 shrink-0" />
             {transaction.orderId}
           </div>
        </div>

        {/* Data Rows */}
        <div className="space-y-4 mb-6 px-1">
          <div className="flex justify-between items-start border-b border-white/5 pb-3 print:border-slate-300 border-dashed">
            <span className="text-xs text-slate-500 font-bold uppercase tracking-wider print:text-slate-500">Waktu</span>
            <span className="text-xs font-semibold text-white text-right print:text-black">
              {formatDate(new Date(transaction.createdAt))}
            </span>
          </div>

          <div className="flex justify-between items-start border-b border-white/5 pb-3 print:border-slate-300 border-dashed">
             <span className="text-xs text-slate-500 font-bold uppercase tracking-wider mt-0.5 print:text-slate-500">Produk</span>
             <span className="text-sm font-black text-blue-400 text-right max-w-[65%] leading-snug print:text-slate-800">
               {transaction.productName}
             </span>
          </div>

          <div className="flex justify-between items-start border-b border-white/5 pb-3 print:border-slate-300 border-dashed">
             <span className="text-xs text-slate-500 font-bold uppercase tracking-wider mt-0.5 print:text-slate-500">ID Tujuan</span>
             <span className="text-sm font-mono font-bold text-white text-right max-w-[65%] leading-snug break-all print:text-black">
                {transaction.gameId} {transaction.zoneId ? `(${transaction.zoneId})` : ""}
             </span>
          </div>

          {isSuccess && transaction.digiflazzNote && (
            <div className="flex justify-between items-start border-b border-white/5 pb-3 print:border-slate-300 border-dashed">
              <span className="text-xs text-slate-500 font-bold uppercase tracking-wider flex-shrink-0 mt-0.5 print:text-slate-500">Serial No</span>
              <span className="text-xs font-mono font-bold text-emerald-400 text-right max-w-[70%] break-words leading-relaxed selection:bg-emerald-500/30 print:text-emerald-700">
                {transaction.digiflazzNote}
              </span>
            </div>
          )}
        </div>

        {/* Total Cost */}
        <div className="bg-[#0a0f16]/80 rounded-xl p-5 flex flex-col items-center justify-center border border-white/5 print:bg-white print:border-slate-300 print:border">
           <span className="text-[10px] text-slate-400 font-bold tracking-widest uppercase mb-1 print:text-slate-500">Total Transaksi</span>
           <span className="text-2xl sm:text-3xl font-black text-white tabular-nums print:text-black">
              {formatRupiah(transaction.price)}
           </span>
        </div>

        {/* Footer Note */}
        <div className="mt-8 text-center pt-6 opacity-70 print:opacity-100">
           <p className="text-[9px] text-slate-400 uppercase tracking-widest font-black mb-1 print:text-slate-600">
             TERIMA KASIH TELAH BERBELANJA
           </p>
           <p className="text-[9px] text-slate-500 print:text-slate-500">
             Simpan struk ini sebagai bukti pembayaran yang sah.
           </p>
        </div>
      </div>
    </>
  );
}
