let adminToken = "";

const loginPanel = document.querySelector("#login-panel");
const requestsPanel = document.querySelector("#requests-panel");
const tokenInput = document.querySelector("#admin-token");
const loginStatus = document.querySelector("#login-status");
const statusLine = document.querySelector("#admin-status");
const list = document.querySelector("#requests-list");

function setMessage(message) {
  statusLine.textContent = message;
}

async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "X-Admin-Token": adminToken,
      ...(options.headers || {})
    },
    cache: "no-store"
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "ارتباط با سرور ناموفق بود.");
  return data;
}

function makeText(tag, className, value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = value ?? "";
  return element;
}

function renderRequests(items) {
  list.replaceChildren();
  if (!items.length) {
    list.append(makeText("p", "empty", "هنوز درخواستی ثبت نشده است."));
    return;
  }

  for (const item of items) {
    const card = document.createElement("article");
    card.className = "request-card";
    card.append(
      makeText("h3", "", `${item.requestType} — ${item.currency}`),
      makeText("p", "meta", `مقدار: ${new Intl.NumberFormat("fa-IR").format(item.amount)} | ${new Date(item.createdAt).toLocaleString("fa-IR")}`),
      makeText("p", "", `روش تماس: ${item.contactMethod}`),
      makeText("p", "", `راه تماس: ${item.contact}`)
    );
    if (item.note) card.append(makeText("p", "note", `توضیحات: ${item.note}`));

    const controls = document.createElement("div");
    controls.className = "status-controls";
    const select = document.createElement("select");
    for (const value of ["در انتظار بررسی", "در حال بررسی", "تکمیل‌شده", "ردشده"]) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      option.selected = value === item.status;
      select.append(option);
    }
    const save = document.createElement("button");
    save.type = "button";
    save.textContent = "ذخیره وضعیت";
    save.addEventListener("click", async () => {
      save.disabled = true;
      try {
        await api(`/api/admin/requests/${encodeURIComponent(item.id)}`, {
          method: "PATCH",
          body: JSON.stringify({ status: select.value })
        });
        setMessage("وضعیت درخواست به‌روزرسانی شد.");
        await loadRequests();
      } catch (error) {
        setMessage(error.message);
      } finally {
        save.disabled = false;
      }
    });
    controls.append(select, save);
    card.append(controls);
    list.append(card);
  }
}

async function loadRequests() {
  setMessage("در حال دریافت درخواست‌ها…");
  const data = await api("/api/admin/requests?limit=100");
  renderRequests(data.requests);
  setMessage(`${data.requests.length} درخواست نمایش داده شد.`);
}

function logout() {
  adminToken = "";
  tokenInput.value = "";
  requestsPanel.hidden = true;
  loginPanel.hidden = false;
  list.replaceChildren();
  loginStatus.textContent = "";
  setMessage("");
}

async function login() {
  adminToken = tokenInput.value.trim();
  if (adminToken.length < 32) {
    loginStatus.textContent = "کلید دسترسی باید حداقل ۳۲ نویسه باشد.";
    return;
  }
  loginStatus.textContent = "در حال بررسی کلید…";
  try {
    await loadRequests();
    loginPanel.hidden = true;
    requestsPanel.hidden = false;
  } catch (error) {
    adminToken = "";
    loginStatus.textContent = error.message;
  }
}

document.querySelector("#login-button").addEventListener("click", login);
tokenInput.addEventListener("keydown", event => {
  if (event.key === "Enter") login();
});
document.querySelector("#refresh-button").addEventListener("click", async () => {
  try { await loadRequests(); } catch (error) { setMessage(error.message); }
});
document.querySelector("#logout-button").addEventListener("click", logout);
