// Makes a simple one-page PDF invoice and stores it.
import { saveFile, publicUrl } from "./storage";

function makePdf(lines: string[]) {
  const text = lines
    .map((l, i) => `BT /F1 12 Tf 50 ${780 - i * 20} Td (${l.replace(/[()\\]/g, "")}) Tj ET`)
    .join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((obj, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf, "latin1");
}

type InvoiceOrder = {
  id: number;
  total: number;
  createdAt: Date;
  items: { name: string; price: number; qty: number }[];
};

export async function createInvoice(order: InvoiceOrder, customerName: string) {
  const lines = [
    "VibeKart - Tax Invoice",
    `Invoice for order #${order.id}`,
    `Date: ${order.createdAt.toISOString().slice(0, 10)}`,
    `Customer: ${customerName}`,
    "",
    ...order.items.map((i) => `${i.qty} x ${i.name.replace(/[^\x20-\x7E]/g, "?")}  Rs. ${i.price * i.qty}`),
    "",
    `Total: Rs. ${order.total}`,
  ];
  await saveFile("public", `invoices/${order.id}.pdf`, makePdf(lines));
  return publicUrl(`invoices/${order.id}.pdf`);
}
