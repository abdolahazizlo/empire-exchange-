const form = document.querySelector("#order-form");
const preview = document.querySelector("#preview");

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const side = document.querySelector("#side").value;
  const currency = document.querySelector("#currency").value;
  const amount = document.querySelector("#amount").value;
  const method = document.querySelector("#contact-method").value;
  const contact = document.querySelector("#contact").value.trim();
  const note = document.querySelector("#note").value.trim();

  if (!form.reportValidity()) return;

  const rows = [
    ["نوع درخواست", side],
    ["ارز", currency],
    ["مقدار تقریبی", amount],
    ["روش تماس", method],
    ["راه تماس واردشده", contact],
    ["توضیحات", note || "—"]
  ];

  preview.replaceChildren();
  const heading = document.createElement("h3");
  heading.textContent = "پیش‌نمایش محلی درخواست";
  preview.append(heading);

  rows.forEach(([label, value]) => {
    const line = document.createElement("p");
    line.textContent = label + ": " + value;
    preview.append(line);
  });

  const warning = document.createElement("p");
  warning.textContent = "این فقط پیش‌نمایش داخل همین مرورگر است؛ اطلاعات به هیچ سروری ارسال یا ذخیره نشده است.";
  preview.append(warning);
  preview.hidden = false;
  preview.scrollIntoView({ behavior: "smooth", block: "nearest" });
});