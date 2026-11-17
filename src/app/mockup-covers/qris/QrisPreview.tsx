"use client";

import { useState } from "react";
import { QrisBody, type QrisState } from "@/components/payment/QrisBody";

const SAMPLE = "00020101021226610014COM.GO-JEK.WWW01189360091400000000000210G000000000PRATINJAU5204581253033605802ID5909PRATINJAU6007JAKARTA6304ABCD";

export function QrisPreview() {
  const [exp] = useState(() => [new Date(Date.now() + 14 * 60000 + 32000).toISOString(), new Date(Date.now() + 95000).toISOString()]);
  const cols: { state: QrisState; label: string; exp: string }[] = [
    { state: "waiting", label: "Menunggu", exp: exp[0] },
    { state: "waiting", label: "Hampir habis", exp: exp[1] },
    { state: "paid", label: "Dibayar", exp: exp[0] },
  ];
  return (
    <div className="container mx-auto grid gap-6 px-4 py-10 md:grid-cols-3">
      {cols.map((c) => (
        <div key={c.label} className="px-panel p-5" data-col={c.label}>
          <QrisBody amount={45000} qrString={SAMPLE} expiredAt={c.exp} state={c.state} code="ETR-PRATINJ-P1" canvasId={`qr-${c.label}`}
            paidNote="Halaman pesanan diperbarui sebentar lagi." failNote="QR gagal dimuat." />
        </div>
      ))}
    </div>
  );
}
