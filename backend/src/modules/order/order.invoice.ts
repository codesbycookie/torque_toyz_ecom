import PDFDocument from "pdfkit";
import { Response } from "express";

const formatCurrency = (amount: number) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (value?: string | Date) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const streamOrderInvoicePdf = (order: any, res: Response) => {
  const doc = new PDFDocument({ size: "A4", margin: 48 });
  const invoiceCode = order.code || String(order._id);

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="invoice-${invoiceCode}.pdf"`
  );

  doc.pipe(res);

  // Header
  doc
    .font("Helvetica-Bold")
    .fontSize(20)
    .fillColor("#111827")
    .text("TORQUE TOYZZ", 48, 48);

  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor("#6b7280")
    .text("Precision Diecast & RC Collectibles", 48, 72);

  doc
    .font("Helvetica-Bold")
    .fontSize(16)
    .fillColor("#111827")
    .text("TAX INVOICE", 350, 48, { align: "right", width: 197 });

  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor("#374151")
    .text(`Invoice #: ${invoiceCode}`, 350, 70, { align: "right", width: 197 })
    .text(`Order Date: ${formatDate(order.createdAt)}`, 350, 84, {
      align: "right",
      width: 197,
    })
    .text(
      `Status: ${String(order.status || "placed").toUpperCase()}`,
      350,
      98,
      { align: "right", width: 197 }
    );

  // Divider
  doc
    .moveTo(48, 122)
    .lineTo(547, 122)
    .strokeColor("#e5e7eb")
    .lineWidth(1)
    .stroke();

  // Customer & Shipping Info
  const customer = typeof order.user === "object" && order.user ? order.user : {};
  const addr = order.shipping_address || {};
  const stateName =
    typeof addr.state === "object" && addr.state ? addr.state.name : addr.state || "";
  const addressLines = [
    [addr.door, addr.street].filter(Boolean).join(", "),
    [addr.city, stateName, addr.pincode].filter(Boolean).join(", "),
  ].filter(Boolean);

  doc
    .font("Helvetica-Bold")
    .fontSize(10)
    .fillColor("#111827")
    .text("Billed & Shipped To", 48, 138);

  doc
    .font("Helvetica")
    .fontSize(9.5)
    .fillColor("#374151")
    .text(customer.name || "Customer", 48, 154)
    .text(customer.email || "—", 48, 168);

  let leftY = 182;
  if (customer.phone) {
    doc.text(`Phone: ${customer.phone}`, 48, leftY);
    leftY += 14;
  }
  addressLines.forEach((line) => {
    doc.text(line, 48, leftY, { width: 250 });
    leftY += 14;
  });

  // Payment Info
  doc
    .font("Helvetica-Bold")
    .fontSize(10)
    .fillColor("#111827")
    .text("Payment Details", 340, 138);

  doc
    .font("Helvetica")
    .fontSize(9.5)
    .fillColor("#374151")
    .text(
      `Method: ${String(order.payment?.method || "N/A").toUpperCase()}`,
      340,
      154
    )
    .text(
      `Payment Status: ${String(order.payment?.status || "pending").toUpperCase()}`,
      340,
      168
    );

  if (order.payment?.transaction_id) {
    doc.text(`Txn ID: ${order.payment.transaction_id}`, 340, 182, {
      width: 207,
    });
  }

  // Items Table Header
  let y = Math.max(leftY + 18, 225);
  doc.rect(48, y, 499, 24).fill("#f3f4f6");

  doc
    .font("Helvetica-Bold")
    .fontSize(9)
    .fillColor("#111827")
    .text("#", 56, y + 7, { width: 24 })
    .text("Item", 84, y + 7, { width: 230 })
    .text("Qty", 320, y + 7, { width: 45, align: "right" })
    .text("Unit Price", 375, y + 7, { width: 80, align: "right" })
    .text("Amount", 460, y + 7, { width: 80, align: "right" });

  y += 24;

  // Line Items
  const items = Array.isArray(order.items) ? order.items : [];
  items.forEach((item: any, idx: number) => {
    if (y > 700) {
      doc.addPage();
      y = 48;
    }
    const qty = Number(item.quantity || 1);
    const unitPrice = Number(item.price || 0);
    const lineTotal = qty * unitPrice;

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#1f2937")
      .text(String(idx + 1), 56, y + 8, { width: 24 })
      .text(item.name || "Product", 84, y + 8, { width: 230 })
      .text(String(qty), 320, y + 8, { width: 45, align: "right" })
      .text(formatCurrency(unitPrice), 375, y + 8, { width: 80, align: "right" })
      .text(formatCurrency(lineTotal), 460, y + 8, { width: 80, align: "right" });

    y += 26;
    doc
      .moveTo(48, y)
      .lineTo(547, y)
      .strokeColor("#e5e7eb")
      .lineWidth(0.5)
      .stroke();
  });

  // Pricing Summary
  y += 16;
  if (y > 680) {
    doc.addPage();
    y = 48;
  }

  const pricing = order.pricing || {};
  const summaryRows: Array<[string, string]> = [
    ["Subtotal:", formatCurrency(pricing.subtotal || 0)],
    [
      "Shipping:",
      Number(pricing.shipping_cost || 0) > 0
        ? formatCurrency(pricing.shipping_cost)
        : "FREE",
    ],
  ];

  if (Number(pricing.tax || 0) > 0) {
    summaryRows.push(["GST / Tax:", formatCurrency(pricing.tax)]);
  }
  if (Number(pricing.platform_fee || 0) > 0) {
    summaryRows.push(["Platform Fee:", formatCurrency(pricing.platform_fee)]);
  }

  summaryRows.forEach(([label, val]) => {
    doc
      .font("Helvetica")
      .fontSize(9.5)
      .fillColor("#4b5563")
      .text(label, 350, y, { width: 105, align: "left" })
      .fillColor("#111827")
      .text(val, 455, y, { width: 85, align: "right" });
    y += 18;
  });

  doc
    .moveTo(350, y + 2)
    .lineTo(547, y + 2)
    .strokeColor("#111827")
    .lineWidth(1)
    .stroke();

  y += 10;
  doc
    .font("Helvetica-Bold")
    .fontSize(11)
    .fillColor("#111827")
    .text("Total Amount:", 350, y, { width: 105, align: "left" })
    .text(formatCurrency(pricing.total || 0), 455, y, {
      width: 85,
      align: "right",
    });

  // Footer
  doc
    .font("Helvetica")
    .fontSize(8.5)
    .fillColor("#6b7280")
    .text(
      "Thank you for shopping with Torque Toyzz! For support, contact support@torquetoyzz.com.",
      48,
      760,
      { align: "center", width: 499 }
    );

  doc.end();
};
