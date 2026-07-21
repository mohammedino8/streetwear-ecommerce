import nodemailer from "nodemailer";

function hasSmtpConfig() {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_PORT &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS,
  );
}

function formatItems(items) {
  return items
    .map(
      (item) =>
        `${item.name} - ${item.size}/${item.color} x${item.qty} (${item.price.toFixed(2)} MAD)`,
    )
    .join("\n");
}

async function sendMail({ to, subject, text }) {
  if (!hasSmtpConfig()) {
    console.info(`[email skipped] ${subject} -> ${to}`);
    return;
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: String(process.env.SMTP_SECURE || "false") === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
  });
}

export async function sendOrderEmails(order) {
  const itemsText = formatItems(order.items);
  const customerText = `Merci pour votre commande ${order.customerName}.

Numero de commande: ${order.orderNumber}

Articles:
${itemsText}

Total: ${order.total.toFixed(2)} MAD
Adresse: ${order.address}

Nous vous contacterons bientot pour confirmer la livraison.`;

  const adminText = `Nouvelle commande recue.

Numero: ${order.orderNumber}
Client: ${order.customerName}
Email: ${order.customerEmail}
Telephone: ${order.customerPhone}
Adresse: ${order.address}

Articles:
${itemsText}

Total: ${order.total.toFixed(2)} MAD`;

  await Promise.all([
    sendMail({
      to: order.customerEmail,
      subject: `Confirmation de commande ${order.orderNumber}`,
      text: customerText,
    }),
    sendMail({
      to: process.env.ADMIN_EMAIL,
      subject: `Nouvelle commande ${order.orderNumber}`,
      text: adminText,
    }),
  ]);
}
