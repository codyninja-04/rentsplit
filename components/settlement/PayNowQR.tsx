'use client';

import QRCode from 'qrcode';
import { useEffect, useRef } from 'react';
import { buildPayNowQRString } from '@/lib/paynow/generate-qr';
import type { HouseholdMember, Transfer } from '@/lib/types';
import { formatMoney } from '@/lib/format';

interface Props {
  transfer: Transfer;
  recipientMember: HouseholdMember;
  month: string;
  currency: string;
}

// Renders the PayNow QR straight onto a canvas with no loading state, which is
// the whole point: by the time the modal is open the code is already there to
// scan. The high-contrast dark-on-white modules are tuned for phone cameras.
export function PayNowQR({ transfer, recipientMember, month, currency }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!transfer.paynow_value || !recipientMember.paynow_type || !canvasRef.current) return;

    const qrString = buildPayNowQRString({
      recipientType: recipientMember.paynow_type,
      recipientValue: transfer.paynow_value,
      amount: transfer.amount,
      reference: `${month} rent/expenses`,
    });

    QRCode.toCanvas(canvasRef.current, qrString, {
      width: 240,
      margin: 2,
      color: { dark: '#111827', light: '#FFFFFF' },
    });
  }, [transfer, recipientMember, month]);

  if (!transfer.paynow_value || !recipientMember.paynow_type) {
    return (
      <div className="py-4 text-center text-sm text-slate-500">
        {recipientMember.display_name} has not added their PayNow details yet. Ask them to update it
        in Settings, then regenerate.
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <canvas ref={canvasRef} className="rounded-lg" />
      <p className="text-xs text-slate-500">Scan with any Singapore banking app</p>
      <p className="text-sm font-medium">
        Pay {recipientMember.display_name} {formatMoney(transfer.amount, currency)}
      </p>
    </div>
  );
}
