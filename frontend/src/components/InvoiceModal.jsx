import { Printer, X, Banknote } from 'lucide-react';

/**
 * Printer-friendly Cash Invoice modal.
 * Uses #printable-invoice CSS rules so only the receipt prints cleanly via window.print().
 */
export default function InvoiceModal({ sale, shopInfo, onClose }) {
  if (!sale) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden my-8">
        {/* Action Header (Hidden when printing) */}
        <div className="no-print px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-800">
            Invoice Preview — {sale.invoiceNumber}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-200 transition"
              aria-label="Close invoice"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Content */}
        <div id="printable-invoice" className="p-8 bg-white text-slate-900">
          {/* Shop Header */}
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {shopInfo?.businessName || 'Smart Retail Store'}
              </h2>
              {shopInfo?.businessAddress && (
                <p className="text-xs text-slate-600 mt-1">{shopInfo.businessAddress}</p>
              )}
              {shopInfo?.businessPhone && (
                <p className="text-xs text-slate-600">Contact: {shopInfo.businessPhone}</p>
              )}
            </div>

            <div className="sm:text-right">
              <span
                className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold mb-1 ${
                  sale.status === 'CANCELLED'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                {sale.status}
              </span>
              <p className="text-sm font-mono font-bold text-indigo-700">{sale.invoiceNumber}</p>
              <p className="text-xs text-slate-500">
                Date: {new Date(sale.saleDate || sale.createdAt).toLocaleString()}
              </p>
            </div>
          </div>

          {/* Meta Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 text-xs border-b border-slate-200">
            <div>
              <p className="text-slate-500 uppercase font-semibold">Billed By (Staff)</p>
              <p className="text-sm font-semibold text-slate-900 mt-0.5">{sale.staffName}</p>
            </div>
            <div>
              <p className="text-slate-500 uppercase font-semibold">Walk-in Customer</p>
              <p className="text-sm font-medium text-slate-900 mt-0.5">
                {sale.customerName || 'Walk-in Customer'}
                {sale.customerPhone ? ` (${sale.customerPhone})` : ''}
              </p>
            </div>
          </div>

          {/* Line Items */}
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-300 text-slate-600 text-xs uppercase">
                  <th className="py-2.5 px-2 font-semibold">#</th>
                  <th className="py-2.5 px-2 font-semibold">Product</th>
                  <th className="py-2.5 px-2 font-semibold text-right">Qty</th>
                  <th className="py-2.5 px-2 font-semibold text-right">Unit Price</th>
                  <th className="py-2.5 px-2 font-semibold text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sale.items?.map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 px-2 text-slate-500">{idx + 1}</td>
                    <td className="py-2.5 px-2">
                      <span className="font-medium text-slate-900">{item.productName}</span>
                      <span className="block text-[11px] font-mono text-slate-400">
                        {item.sku}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      {item.quantity} {item.unit || ''}
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      ₹{Number(item.sellingPrice).toFixed(2)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-semibold text-slate-900">
                      ₹{Number(item.lineTotal).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals & Cash Payment Badge */}
          <div className="mt-6 pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100 border border-slate-200 text-xs font-bold text-slate-800 w-fit">
              <Banknote className="w-4 h-4 text-emerald-600" />
              PAYMENT METHOD: CASH
            </div>

            <div className="w-full sm:w-64 space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>₹{Number(sale.subtotal).toFixed(2)}</span>
              </div>
              {Number(sale.discount) > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span>-₹{Number(sale.discount).toFixed(2)}</span>
                </div>
              )}
              {Number(sale.taxAmount) > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Tax ({sale.taxRate}%)</span>
                  <span>₹{Number(sale.taxAmount).toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-300">
                <span>Final Total</span>
                <span>₹{Number(sale.finalAmount).toFixed(2)}</span>
              </div>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-400">
            Thank you for shopping with {shopInfo?.businessName || 'us'}!
          </p>
        </div>
      </div>
    </div>
  );
}
