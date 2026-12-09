import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface UpiQrCodeProps {
  upiId: string;
  payeeName: string;
  amountInr?: number;
  note?: string;
  scannerImageDataUrl?: string | null;
  size?: number;
}

export const UpiQrCode: React.FC<UpiQrCodeProps> = ({
  upiId,
  payeeName,
  amountInr,
  note = 'Milaap Coins',
  scannerImageDataUrl,
  size = 200,
}) => {
  const [generatedQr, setGeneratedQr] = useState<string | null>(null);

  useEffect(() => {
    const trimmedUpi = upiId.trim();
    if (!trimmedUpi) {
      setGeneratedQr(null);
      return;
    }
    const params = new URLSearchParams({
      pa: trimmedUpi,
      pn: payeeName.trim() || 'Milaap',
      cu: 'INR',
      tn: note,
    });
    if (amountInr && amountInr > 0) {
      params.set('am', String(amountInr));
    }
    const upiUri = `upi://pay?${params.toString()}`;
    let active = true;
    QRCode.toDataURL(upiUri, {
      width: size * 2,
      margin: 2,
      color: {
        dark: '#0D0C10',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setGeneratedQr(url);
      })
      .catch(() => {
        if (active) setGeneratedQr(null);
      });
    return () => {
      active = false;
    };
  }, [upiId, payeeName, amountInr, note, size]);

  const src = scannerImageDataUrl || generatedQr;

  if (!src) {
    return (
      <div
        style={{ width: size, height: size }}
        className="flex items-center justify-center rounded-xl border border-dashed border-white/15 bg-[#0D0C10] p-4 text-center text-xs text-[#A8A29E]"
      >
        Enter a UPI ID or upload a QR scanner image to preview
      </div>
    );
  }

  return (
    <div className="inline-flex flex-col items-center rounded-xl bg-white p-3 shadow-lg">
      <img
        src={src}
        alt={`UPI Payment QR for ${payeeName || upiId}`}
        style={{ width: size, height: size }}
        className="object-contain rounded"
      />
      {upiId && (
        <span className="mt-2 font-mono text-[11px] font-semibold text-[#0D0C10]">
          {upiId}
        </span>
      )}
    </div>
  );
};
