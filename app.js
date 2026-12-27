document.addEventListener("DOMContentLoaded", () => {
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  const form = document.querySelector('form[name="az-exchange-request"]');
  if (!form) return;

  form.addEventListener("submit", (event) => {
    const amount = Number(form.elements.amount.value);
    const contact = String(form.elements.contact.value || "").trim();
    const status = form.querySelector(".form-status");

    if (!Number.isFinite(amount) || amount <= 0 || !contact) {
      event.preventDefault();
      if (status) status.textContent = "لطفاً مقدار و راه ارتباطی معتبر وارد کن.";
      return;
    }
    if (status) status.textContent = "در حال ارسال درخواست…";
  });
});