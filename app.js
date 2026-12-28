const form = document.querySelector("#order-form");
const statusBox = document.querySelector("#preview");
const submitButton = form.querySelector('button[type="submit"]');

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  const values = new FormData(form);
  const payload = {
    requestType: values.get("request-type"),
    currency: values.get("currency"),
    amount: Number(values.get("amount")),
    contactMethod: values.get("contact-method"),
    contact: String(values.get("contact") || "").trim(),
    note: String(values.get("note") || "").trim(),
    consent: values.get("privacy-consent") === "yes"
  };

  submitButton.disabled = true;
  submitButton.textContent = "در حال ارسال…";
  statusBox.hidden = false;
  statusBox.textContent = "درخواست در حال ارسال است…";

  try {
    const response = await fetch("/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "ارسال درخواست ناموفق بود.");

    form.reset();
    statusBox.replaceChildren();
    const heading = document.createElement("h3");
    heading.textContent = "درخواست ثبت شد";
    const message = document.createElement("p");
    message.textContent = "درخواست شما برای بررسی اولیه ذخیره شد؛ این ثبت به معنی تأیید سفارش یا انجام معامله نیست.";
    const reference = document.createElement("p");
    reference.textContent = `کد پیگیری: ${data.request.id}`;
    statusBox.append(heading, message, reference);
  } catch (error) {
    statusBox.textContent = error.message || "ارتباط با سرور برقرار نشد. لطفاً بعداً دوباره تلاش کنید.";
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "ارسال درخواست برای بررسی";
    statusBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
});
