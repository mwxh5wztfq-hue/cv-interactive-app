const STORAGE_KEY = "daily-weight-expense-records";
const $ = (selector) => document.querySelector(selector);
const state = { records: loadRecords(), rangeDays: 30 };
const dateInput = $("#dateInput");
const weightInput = $("#weightInput");
const expenseInput = $("#expenseInput");
const noteInput = $("#noteInput");
const entryForm = $("#entryForm");
const recordsBody = $("#recordsBody");
const expenseList = $("#expenseList");
const weightChart = $("#weightChart");
const rangeSelect = $("#rangeSelect");
function toDateKey(date = new Date()) { const year = date.getFullYear(); const month = String(date.getMonth() + 1).padStart(2, "0"); const day = String(date.getDate()).padStart(2, "0"); return `${year}-${month}-${day}`; }
function formatDate(dateKey) { const date = new Date(`${dateKey}T00:00:00`); return `${date.getMonth() + 1}/${date.getDate()}`; }
function formatKg(value) { return Number.isFinite(value) ? `${value.toFixed(1)} kg` : "--"; }
function formatMoney(value) { if (!Number.isFinite(value)) return "--"; const sign = value > 0 ? "+" : value < 0 ? "-" : ""; return `${sign}¥${Math.abs(value).toFixed(2)}`; }
function parseNumber(value) { if (value === "") return null; const parsed = Number(value); return Number.isFinite(parsed) ? parsed : null; }
function loadRecords() { try { const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); return Array.isArray(saved) ? saved : []; } catch { return []; } }
function saveRecords() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.records)); }
function startOfWeek(date) { const copy = new Date(date); const day = copy.getDay() || 7; copy.setHours(0, 0, 0, 0); copy.setDate(copy.getDate() - day + 1); return copy; }
function inPeriod(record, period) { const today = new Date(); const date = new Date(`${record.date}T00:00:00`); if (period === "week") return date >= startOfWeek(today) && date <= today; if (period === "month") return date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth(); return date.getFullYear() === today.getFullYear(); }
function summarize(period) { const records = state.records.filter((record) => inPeriod(record, period)); const weights = records.map((record) => record.weight).filter((value) => Number.isFinite(value)); const averageWeight = weights.length ? weights.reduce((total, value) => total + value, 0) / weights.length : null; const expense = records.reduce((total, record) => total + (record.expense || 0), 0); return { averageWeight, expense }; }
function renderSummaries() { const week = summarize("week"); const month = summarize("month"); const year = summarize("year"); $("#weekWeight").textContent = formatKg(week.averageWeight); $("#weekExpense").textContent = formatMoney(week.expense); $("#monthWeight").textContent = formatKg(month.averageWeight); $("#monthExpense").textContent = formatMoney(month.expense); $("#yearWeight").textContent = formatKg(year.averageWeight); $("#yearExpense").textContent = formatMoney(year.expense); }
function renderChart() { const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - state.rangeDays + 1); cutoff.setHours(0, 0, 0, 0); const points = state.records.filter((record) => Number.isFinite(record.weight)).filter((record) => new Date(`${record.date}T00:00:00`) >= cutoff).sort((a, b) => a.date.localeCompare(b.date)); weightChart.innerHTML = ""; if (!points.length) { weightChart.classList.add("empty-state"); weightChart.textContent = "还没有体重数据"; return; } weightChart.classList.remove("empty-state"); const weights = points.map((point) => point.weight); const min = Math.min(...weights); const max = Math.max(...weights); const span = Math.max(max - min, 1); points.forEach((point) => { const bar = document.createElement("div"); const height = 18 + ((point.weight - min) / span) * 82; bar.className = "bar"; bar.style.height = `${height}%`; bar.dataset.value = formatKg(point.weight); bar.dataset.label = formatDate(point.date); weightChart.appendChild(bar); }); }
function renderExpenseList() { const items = state.records.filter((record) => Number.isFinite(record.expense) && record.expense !== 0).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12); const balance = state.records.reduce((total, record) => total + (record.expense || 0), 0); $("#balanceLabel").textContent = `累计 ${formatMoney(balance)}`; expenseList.innerHTML = ""; if (!items.length) { expenseList.innerHTML = '<div class="empty-state">还没有花销数据</div>'; return; } items.forEach((item) => { const row = document.createElement("div"); const amountClass = item.expense >= 0 ? "plus" : "minus"; row.className = "expense-row"; row.innerHTML = `<time>${formatDate(item.date)}</time><span>${item.note || "未填写备注"}</span><strong class="${amountClass}">${formatMoney(item.expense)}</strong>`; expenseList.appendChild(row); }); }
function renderRecords() { const rows = [...state.records].sort((a, b) => b.date.localeCompare(a.date)); recordsBody.innerHTML = ""; if (!rows.length) { recordsBody.innerHTML = '<tr><td colspan="5">还没有保存记录</td></tr>'; return; } rows.forEach((record) => { const tr = document.createElement("tr"); const amountClass = (record.expense || 0) >= 0 ? "amount-plus" : "amount-minus"; tr.innerHTML = `<td>${record.date}</td><td>${Number.isFinite(record.weight) ? formatKg(record.weight) : "--"}</td><td class="${amountClass}">${Number.isFinite(record.expense) ? formatMoney(record.expense) : "--"}</td><td>${record.note || ""}</td><td><button class="delete-button" type="button" data-id="${record.id}" title="删除">x</button></td>`; recordsBody.appendChild(tr); }); }
function render() { renderSummaries(); renderChart(); renderExpenseList(); renderRecords(); }
function upsertRecord(formData) { const date = formData.get("date"); const weight = parseNumber(formData.get("weight")); const expense = parseNumber(formData.get("expense")); const note = String(formData.get("note") || "").trim(); const existingIndex = state.records.findIndex((record) => record.date === date); const existing = state.records[existingIndex] || {}; const nextRecord = { id: existing.id || crypto.randomUUID(), date, weight, expense, note }; if (existingIndex >= 0) state.records.splice(existingIndex, 1, nextRecord); else state.records.push(nextRecord); saveRecords(); render(); }
function fillFormForDate(dateKey) { const record = state.records.find((item) => item.date === dateKey); dateInput.value = dateKey; weightInput.value = Number.isFinite(record?.weight) ? record.weight : ""; expenseInput.value = Number.isFinite(record?.expense) ? record.expense : ""; noteInput.value = record?.note || ""; }
entryForm.addEventListener("submit", (event) => { event.preventDefault(); upsertRecord(new FormData(entryForm)); fillFormForDate(dateInput.value); });
dateInput.addEventListener("change", () => fillFormForDate(dateInput.value));
$("#fillTodayButton").addEventListener("click", () => fillFormForDate(toDateKey()));
rangeSelect.addEventListener("change", () => { state.rangeDays = Number(rangeSelect.value); renderChart(); });
recordsBody.addEventListener("click", (event) => { const button = event.target.closest(".delete-button"); if (!button) return; state.records = state.records.filter((record) => record.id !== button.dataset.id); saveRecords(); render(); });
$("#clearButton").addEventListener("click", () => { if (!state.records.length) return; if (!confirm("确定清空所有记录吗？")) return; state.records = []; saveRecords(); render(); fillFormForDate(toDateKey()); });
$("#todayLabel").textContent = toDateKey();
fillFormForDate(toDateKey());
render();
