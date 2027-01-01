import fs from "node:fs";
import path from "node:path";
import PDFDocument from "pdfkit";
import { Response } from "express";

const LOGO_PATH = path.resolve(import.meta.dirname, "../../assets/logo.png");
const BRAND_RED = "#dc2626";

const drawPageBorder = (doc: PDFKit.PDFDocument) => {
  doc
    .save()
    .rect(18, 18, doc.page.width - 36, doc.page.height - 36)
    .lineWidth(2)
    .strokeColor(BRAND_RED)
    .stroke()
    .restore();
};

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

export const streamOrderInvoicePdf = (
  order: any,
  res: Response,
  options: { whatsappNumber?: string; inline?: boolean } = {}
) => {
  const doc = new PDFDocument({ size: "A4", margin: 32 });
  const invoiceCode = order.code || String(order._id);
  const whatsappNumber = options.whatsappNumber?.trim() || "";
  const disposition = options.inline ? "inline" : "attachment";

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `${disposition}; filename="invoice-${invoiceCode}.pdf"`
  );

  doc.pipe(res);

  drawPageBorder(doc);
  doc.on("pageAdded", () => drawPageBorder(doc));

  // Header with Logo
  const hasLogo = fs.existsSync(LOGO_PATH);
  if (hasLogo) {
    try {
      doc.image(LOGO_PATH, 32, 30, { height: 48 });
    } catch {
      // Fallback gracefully if image cannot be decoded
    }
  }

  const titleX = hasLogo ? 90 : 32;
  doc
    .font("Helvetica-Bold")
    .fontSize(20)
    .fillColor("#111827")
    .text("TORQUE TOYZZ", titleX, 30);

  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor("#6b7280")
    .text("Precision Diecast & RC Collectibles", titleX, 53)
    .text("Perambur, Chennai, Tamil Nadu", titleX, 66);

  // Highlighted & bold contact strip (Email, Website, WhatsApp) on a single line
  const contactParts = [
    "support@torquetoyzz.com",
    "www.torquetoyzz.com",
    ...(whatsappNumber ? [`WhatsApp: ${whatsappNumber}`] : []),
  ];
  const contactText = contactParts.join("   |   ");
  doc.save();
  doc.roundedRect(32, 95, 531, 20, 4).fill("#fef2f2");
  doc
    .font("Helvetica-Bold")
    .fontSize(8.5)
    .fillColor(BRAND_RED)
    .text(contactText, 40, 101, {
      width: 515,
      align: "center",
      lineBreak: false,
    });
  doc.restore();

  doc
    .font("Helvetica-Bold")
    .fontSize(17)
    .fillColor(BRAND_RED)
    .text("TAX INVOICE", 370, 30, { align: "right", width: 193 });

  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor("#374151")
    .text(`Invoice #: ${invoiceCode}`, 370, 54, { align: "right", width: 193 })
    .text(`Order Date: ${formatDate(order.createdAt)}`, 370, 68, {
      align: "right",
      width: 193,
    })
    .text(
      `Status: ${String(order.status || "placed").toUpperCase()}`,
      370,
      81,
      { align: "right", width: 193 }
    );

  // Divider
  doc
    .moveTo(32, 123)
    .lineTo(563, 123)
    .strokeColor(BRAND_RED)
    .lineWidth(1.5)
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

  const leftColX = 32;
  const leftColWidth = 290;
  const rightColX = 356;
  const rightColWidth = 207;

  doc
    .font("Helvetica-Bold")
    .fontSize(10)
    .fillColor("#111827")
    .text("Billed & Shipped To", leftColX, 134, { width: leftColWidth });

  doc.font("Helvetica").fontSize(9.5).fillColor("#374151");

  const drawWrappedLine = (
    text: string,
    x: number,
    yPos: number,
    width: number,
    extraGap = 5
  ) => {
    const lineHeight = doc.heightOfString(text, { width, lineGap: 2 });
    doc.text(text, x, yPos, { width, lineGap: 2 });
    return yPos + Math.max(lineHeight, 13) + extraGap;
  };

  let leftY = 152;
  leftY = drawWrappedLine(customer.name || "Customer", leftColX, leftY, leftColWidth, 4);
  leftY = drawWrappedLine(customer.email || "—", leftColX, leftY, leftColWidth, 4);

  if (customer.phone) {
    leftY = drawWrappedLine(`Phone: ${customer.phone}`, leftColX, leftY, leftColWidth, 6);
  }
  addressLines.forEach((line) => {
    leftY = drawWrappedLine(line, leftColX, leftY, leftColWidth, 5);
  });

  // Payment Info
  doc
    .font("Helvetica-Bold")
    .fontSize(10)
    .fillColor("#111827")
    .text("Payment Details", rightColX, 134, { width: rightColWidth });

  doc.font("Helvetica").fontSize(9.5).fillColor("#374151");
  let rightY = 152;
  rightY = drawWrappedLine(
    `Method: ${String(order.payment?.method || "N/A").toUpperCase()}`,
    rightColX,
    rightY,
    rightColWidth,
    5
  );
  rightY = drawWrappedLine(
    `Payment Status: ${String(order.payment?.status || "pending").toUpperCase()}`,
    rightColX,
    rightY,
    rightColWidth,
    5
  );

  if (order.payment?.transaction_id) {
    rightY = drawWrappedLine(
      `Txn ID: ${order.payment.transaction_id}`,
      rightColX,
      rightY,
      rightColWidth,
      5
    );
  }

  // Items Table Header
  let y = Math.max(leftY, rightY, 210) + 24;
  doc.rect(32, y, 531, 24).fill("#f3f4f6");

  doc
    .font("Helvetica-Bold")
    .fontSize(9)
    .fillColor("#111827")
    .text("#", 40, y + 7, { width: 24 })
    .text("Item", 68, y + 7, { width: 260 })
    .text("Qty", 336, y + 7, { width: 45, align: "right" })
    .text("Unit Price", 390, y + 7, { width: 80, align: "right" })
    .text("Amount", 476, y + 7, { width: 80, align: "right" });

  y += 24;

  // Line Items
  const items = Array.isArray(order.items) ? order.items : [];
  items.forEach((item: any, idx: number) => {
    const itemName = item.name || "Product";
    doc.font("Helvetica").fontSize(9);
    const nameHeight = doc.heightOfString(itemName, { width: 260, lineGap: 1.5 });
    const rowHeight = Math.max(28, nameHeight + 16);

    if (y + rowHeight > 720) {
      doc.addPage();
      y = 36;
    }
    const qty = Number(item.quantity || 1);
    const unitPrice = Number(item.price || 0);
    const lineTotal = qty * unitPrice;

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#1f2937")
      .text(String(idx + 1), 40, y + 8, { width: 24 })
      .text(itemName, 68, y + 8, { width: 260, lineGap: 1.5 })
      .text(String(qty), 336, y + 8, { width: 45, align: "right" })
      .text(formatCurrency(unitPrice), 390, y + 8, { width: 80, align: "right" })
      .text(formatCurrency(lineTotal), 476, y + 8, { width: 80, align: "right" });

    y += rowHeight;
    doc
      .moveTo(32, y)
      .lineTo(563, y)
      .strokeColor("#e5e7eb")
      .lineWidth(0.5)
      .stroke();
  });

  // Pricing Summary
  y += 16;
  if (y > 700) {
    doc.addPage();
    y = 36;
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
      .text(label, 366, y, { width: 105, align: "left" })
      .fillColor("#111827")
      .text(val, 471, y, { width: 85, align: "right" });
    y += 18;
  });

  doc
    .moveTo(366, y + 2)
    .lineTo(563, y + 2)
    .strokeColor("#111827")
    .lineWidth(1)
    .stroke();

  y += 10;
  doc
    .font("Helvetica-Bold")
    .fontSize(11)
    .fillColor("#111827")
    .text("Total Amount:", 366, y, { width: 105, align: "left" })
    .text(formatCurrency(pricing.total || 0), 471, y, {
      width: 85,
      align: "right",
    });

  // Footer (pinned near bottom of full A4 page)
  const footerSupport = whatsappNumber
    ? `support@torquetoyzz.com  |  www.torquetoyzz.com  |  WhatsApp: ${whatsappNumber}`
    : "support@torquetoyzz.com  |  www.torquetoyzz.com";

  doc
    .font("Helvetica-Bold")
    .fontSize(8.5)
    .fillColor(BRAND_RED)
    .text(
      `Thank you for shopping with Torque Toyzz! ${footerSupport}`,
      32,
      794,
      { align: "center", width: 531 }
    );

  doc.end();
};
