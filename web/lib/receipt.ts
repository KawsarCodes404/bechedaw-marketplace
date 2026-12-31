import type { Order } from './api';

export async function downloadReceipt(order: Order) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF();
  const amount = `BDT ${new Intl.NumberFormat('en-BD').format(order.amount)}`;
  doc.setFillColor(16, 63, 58);
  doc.rect(0, 0, 210, 42, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.text('Bechedaw', 16, 19);
  doc.setFontSize(11);
  doc.text('Payment receipt', 16, 30);
  doc.setTextColor(32, 51, 47);
  let y = 58;
  for (const [label, value] of [
    ['Order', order.orderNumber], ['Date', new Date(order.createdAt).toLocaleDateString('en-GB')],
    ['Buyer', order.buyerName], ['Seller', order.sellerName], ['Item', order.listingTitle],
    ['Payment status', order.paymentStatus], ['Amount paid', amount],
  ]) {
    doc.setFontSize(10);
    doc.setTextColor(100, 113, 107);
    doc.text(label, 16, y);
    doc.setTextColor(32, 51, 47);
    const lines = doc.splitTextToSize(value, 125) as string[];
    doc.text(lines, 65, y);
    y += Math.max(12, lines.length * 6 + 4);
  }
  doc.setDrawColor(223, 227, 222);
  doc.line(16, y + 3, 194, y + 3);
  doc.setFontSize(10);
  doc.text('Thank you for shopping with Bechedaw.', 16, y + 13);
  doc.save(`bechedaw-${order.orderNumber.replace(/[^a-z0-9-]/gi, '-')}.pdf`);
}
