const form = document.querySelector("#order-form");
const statusBox = document.querySelector("#preview");
const submitButton = form.querySelector('button[type="submit"]');

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  submitButton.disabled = true;
  submitButton.textContent = "در حال ارسال…";
  statusBox.hidden = false;
  statusBox.textContent = "درخواست در حال ارسال است…";

  try {
    const body = new URLSearchParams(new FormData(form)).toString();
    const response = await fetch("/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body
    });

    if (!response.ok) throw new Error("submission_failed");

    form.reset();
    statusBox.replaceChildren();
    const heading = document.createElement("h3");
    heading.textContent = "درخواست ارسال شد";
    const message = document.createElement("p");
    message.textContent = "درخواست شما برای بررسی اولیه ثبت شد. این ثبت به معنی تأیید سفارش یا انجام معامله نیست.";
    statusBox.append(heading, message);
  } catch {
    statusBox.textContent = "ارسال انجام نشد. ممکن است فرم هنوز روی میزبان فعال نشده باشد؛ لطفاً بعداً دوباره تلاش کنید.";
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "ارسال درخواست برای بررسی";
    statusBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
});