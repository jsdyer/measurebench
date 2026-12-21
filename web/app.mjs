import {speedLink} from './speed-link.mjs';
import { mount } from "./explore.mjs";
import { calculate, UNITS } from "./model.mjs";
const $ = (id) => document.getElementById(id);
let config = {},
  lastResult = "",
  remoteRequest = null;
function clearAnswer() {
  $("remote-answer").replaceChildren();
  $("remote-credit").replaceChildren();
  $("remote-credit").hidden = true;
  $("pin-result").disabled = true;
}
function showCredit(question) {
  const link = document.createElement("a");
  const target = new URL("https://www.wolframalpha.com/input");
  target.searchParams.set("i", question.replace(/\s+/g, " "));
  link.href = target.href;
  link.textContent = "View this result on Wolfram|Alpha";
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  $("remote-credit").replaceChildren(link);
  $("remote-credit").hidden = false;
}
function render() {
  sync();
  const box = $("result");
  box.replaceChildren();
  box.classList.remove("error");
  clearAnswer();
  $("remote-status").textContent = "";
  remoteRequest?.abort();
  try {
    const r = calculate($("query").value, {
      efficiency: Number($("efficiency").value),
    });
    const h = document.createElement("h2");
    h.textContent = r.headline;
    const p = document.createElement("p");
    p.textContent = r.detail;
    const formula = document.createElement("code");
    formula.textContent = r.formula;
    const ul = document.createElement("ul");
    for (const text of r.notes) {
      const li = document.createElement("li");
      li.textContent = text;
      ul.append(li);
    }
    box.append(h, p, formula, ul);
    lastResult = [r.detail, r.headline, r.formula, ...r.notes].join("\n");
    $("copy").disabled = false;
  } catch (error) {
    box.classList.add("error");
    box.textContent = error.message;
    lastResult = "";
    $("copy").disabled = true;
  }
}
$("calculator").addEventListener("submit", (e) => {
  e.preventDefault();
  render();
});
$("efficiency").addEventListener("change", render);
$("query").addEventListener("input", sync);
function sync() {
  $("external-query").value = $("query").value;
  $("external-query").dispatchEvent(new Event("input"));
}
$("external-query").addEventListener("input", () => {
  $("pin-result").disabled = true;
  remoteRequest?.abort();
  clearAnswer();
  $("remote-status").textContent = "";
});
$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(lastResult);
    $("copy").textContent = "Copied";
    setTimeout(() => ($("copy").textContent = "Copy calculation"), 1800);
  } catch {
    $("copy").textContent = "Copy unavailable — select the answer";
  }
});
$("wolfram").addEventListener("click", async () => {
  const query = $("external-query").value.trim();
  if (!query || query.length > 300) {
    $("remote-status").textContent =
      "Enter a question of up to 300 characters first.";
    return;
  }
  $("pin-result").disabled = true;
  remoteRequest?.abort();
  const request = new AbortController();
  remoteRequest = request;
  $("wolfram").disabled = true;
  clearAnswer();
  $("remote-status").textContent = "Asking Wolfram through the CoolCode proxy…";
  const timeout = setTimeout(() => request.abort(), 20000);
  try {
    if (!config.api_base)
      throw new Error(
        "The optional answer service is not configured. Local calculations still work.",
      );
    const response = await fetch(config.api_base + config.wolfram_path, {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
      signal: request.signal,
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    const body = await response.json();
    if (!response.ok)
      throw new Error(
        body.error?.message ||
          "The optional answer service is unavailable or its shared quota has been reached.",
      );
    if (typeof body.answer !== "string" || !body.answer.trim())
      throw new Error(
        "No short answer was returned. Try a more specific question.",
      );
    if (remoteRequest !== request || $("external-query").value.trim() !== query)
      return;
    if (body.cached === true) throw new Error("A live answer is unavailable. Try again later.");
    $("remote-answer").textContent = body.answer;
    showCredit(query);
    $("pin-result").disabled = false;
    $("remote-status").textContent =
      "Live answer from Wolfram|Alpha. Check the units and assumptions.";
  } catch (e) {
    if (remoteRequest === request && $("external-query").value.trim() === query)
      $("remote-status").textContent =
        e.name === "AbortError"
          ? "The request was cancelled or timed out. Local calculations still work."
          : e.message;
  } finally {
    clearTimeout(timeout);
    if (remoteRequest === request) {
      $("wolfram").disabled = false;
      remoteRequest = null;
    }
  }
});
if (document.body.dataset.useCase === "upload-time") {
  $("query").value = "10 GB at 20 Mbps";
}
const groups = new Map();
for (const [unit, group] of UNITS) {
  if (!groups.has(group)) groups.set(group, []);
  groups.get(group).push(unit);
}
groups.set("storage", [
  "b",
  "B",
  "kB",
  "MB",
  "GB",
  "TB",
  "PB",
  "KiB",
  "MiB",
  "GiB",
  "TiB",
  "PiB",
  "and corresponding bits",
]);
groups.set("data rates", [
  "Mbps",
  "Gbps",
  "MB/s",
  "MiB/s",
  "and other storage units per second",
]);
groups.set("temperature", ["C", "F", "K"]);
// Offer the same dimension and unit names as the free-text calculator.
const dimensions = $("dimension");
const from = $("from-unit"), to = $("to-unit");
for (const key of groups.keys()) dimensions.add(new Option(key[0].toUpperCase() + key.slice(1), key));

function setUnits() {
  const names = groups.get(dimensions.value).filter(name => !name.startsWith("and "));
  for (const menu of [from, to])
    menu.replaceChildren(...names.map(unit => new Option(unit, unit)));
  to.selectedIndex = 1;
  if (dimensions.value === "storage") {
    from.value = "TB";
    to.value = "GiB";
  }
}
dimensions.value = "storage";
setUnits();
dimensions.onchange = setUnits;
$("reverse").onclick = () => { [from.value, to.value] = [to.value, from.value]; };
$("open-picker").onclick = () => {
  $("units-panel").open = true;
  $("amount").focus({ preventScroll: true });
};
if (location.hash === "#units-panel") $("units-panel").open = true;
$("unit-picker").onsubmit = event => {
  event.preventDefault();
  $("query").value = $("amount").value + " " + from.value + " to " + to.value;
  render();
  if (matchMedia("(max-width: 880px)").matches)
    $("result").scrollIntoView({ block: "nearest" });
};
for (const [name, units] of groups) {
  const p = document.createElement("p");
  const b = document.createElement("strong");
  b.textContent = name + ": ";
  p.append(b, document.createTextNode(units.join(", ")));
  $("units").append(p);
}
try {
  const response = await fetch("./config.json");
  if (!response.ok) throw new Error("config");
  config = await response.json();
  for (const example of config.examples || []) {
    if (typeof example.query !== "string" || typeof example.label !== "string")
      continue;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = example.label;
    button.addEventListener("click", () => {
      $("query").value = example.query;
      render();
    });
    $("examples").append(button);
  }
} catch {
  $("remote-status").textContent =
    "Example settings could not load. The local calculator still works.";
}
function acceptCalculation() {
  const link = speedLink(location.hash);
  if (!link || link.invalid) return false;
  $('query').value = '1 GB at ' + link.mbps + ' Mbps';
  $('efficiency').value = 100;
  render();
  // The imported calculation is local. Keep it out of the optional service's field.
  $('external-query').value = '';
  return true;
}
if (!acceptCalculation()) render();
window.addEventListener('hashchange', acceptCalculation);
mount(config);
window.addEventListener("pagehide", () => {
  remoteRequest?.abort();
  remoteRequest = null;
  $("wolfram").disabled = false;
  clearAnswer();
  $("clear-pin").click();
  $("remote-status").textContent = "";
});
