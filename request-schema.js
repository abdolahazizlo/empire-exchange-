const { z } = require("zod");

const requestSchema = z.object({
  requestType: z.enum(["خرید ارز", "فروش ارز"]),
  currency: z.enum([
    "دلار آمریکا (USD)",
    "یورو (EUR)",
    "لیر ترکیه (TRY)",
    "پوند (GBP)"
  ]),
  amount: z.coerce.number().finite().positive().max(1_000_000_000_000),
  contactMethod: z.enum(["تلفن", "واتساپ", "تلگرام"]),
  contact: z.string().trim().min(4).max(80),
  note: z.string().trim().max(500).optional().default(""),
  consent: z.literal(true)
}).strict();

const statusSchema = z.object({
  status: z.enum(["در انتظار بررسی", "در حال بررسی", "تکمیل‌شده", "ردشده"])
}).strict();

module.exports = { requestSchema, statusSchema };
