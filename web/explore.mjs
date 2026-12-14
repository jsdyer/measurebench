import {speedLink} from './speed-link.mjs';
import {duration} from './model.mjs';

// Decimal gigabytes and megabits per second, including the chosen efficiency.
export function capacity(minutes, efficiency, speed) {
  const useful = speed * (efficiency / 100);
  const mb = useful * (minutes * 60) / 8;
  if (![minutes, efficiency, speed, useful, mb].every(n => Number.isFinite(n) && n > 0)
      || efficiency > 100) {
    throw Error('Use a positive speed and time, and an efficiency above 0% up to 100%.');
  }
  return { useful, mb };
}
export function race(gb, minutes, efficiency, speed) {
  if (
    ![gb, minutes, efficiency, speed].every(
      (x) => Number.isFinite(x) && x > 0,
    ) ||
    efficiency > 100
  )
    throw Error("Use positive numbers and an efficiency up to 100%.");
  const work = (gb * 8000) / (efficiency / 100);
  const needed = work / (minutes * 60);
  const rows = [
    ["Dial-up · 53.2 kbps", 0.0532],
    ["20 Mbps", 20],
    ["100 Mbps", 100],
    ["Gigabit", 1000],
    ["3 Gbps fibre", 3000],
    ["Your speed", speed],
  ].map(([label, rate]) => ({
    label,
    rate,
    seconds: work / rate,
    share: Math.min(1, rate / needed),
  }));
  if (!(needed > 0) || !Number.isFinite(needed) || rows.some((r) => !Number.isFinite(r.seconds) || r.seconds <= 0 || r.seconds > 1e30))
    throw Error("Choose a smaller example.");
  return { needed, rows };
}
const fmt = (n) => n.toLocaleString("en-CA", { maximumSignificantDigits: 4 });
export function time(s) {
  const [n, u] =
    s >= 86400
      ? [s / 86400, "days"]
      : s >= 3600
        ? [s / 3600, "h"]
        : s >= 60
          ? [s / 60, "min"]
          : [s, "s"];
  return fmt(n) + " " + u;
}
export function mount(config) {
  const $ = (id) => document.getElementById(id);
  const input = $("external-query");
  function edit(q) {
    input.value = q;
    input.dispatchEvent(new Event("input"));
    input.focus();
  }
  let imported;
  let limitMode = false;
  const accurate = n => n.toLocaleString('en-CA', {maximumSignificantDigits: 6});
  function setMode(limit) {
    limitMode = limit;
    $('limit-mode').textContent = limit ? 'Return to my file size' : 'Find the largest file that fits';
    $('limit-mode').setAttribute('aria-pressed', String(limit));
    $('size-label').hidden = limit;
  }
  $('limit-mode').onclick = () => {
    setMode(!limitMode);
    refresh();
  };
  function refresh() {
    $('finish').textContent = '';
    $('slow-link').href = '/slowweb/';
    $('slow-link').textContent = 'Explore the dial-up era';
    $("race-rows").replaceChildren();
    try {
      const [min, eff, speed] = ["minutes", "useful", "speed"].map(
        (id) => $(id).valueAsNumber,
      );
      const { mb, useful } = capacity(min, eff, speed);
      const gb = limitMode ? mb / 1000 : $('size').valueAsNumber;
      const { needed, rows } = race(gb, min, eff, speed);
      const mine = rows.at(-1);
      const delta = mine.seconds - min * 60;
      const gap = Math.abs(delta) < 1e-8 ? 'right on time'
        : duration(Math.abs(delta)) + (delta > 0 ? ' late' : ' early');
      const direction = imported?.direction;
      const label = direction ? 'Your ' + direction : 'Your transfer';
      $('finish').textContent = limitMode
        ? 'Largest file in ' + accurate(min) + ' min ≈ ' + accurate(mb) + ' MB (' + accurate(mb / 1.048576) + ' MiB).'
        : label + ' takes ' + duration(mine.seconds) + ' · ' + gap + '.';
      if (direction && speed >= .0001 && speed <= 100000) {
        $('slow-link').href += '#' + direction + '-mbps=' + Number(speed.toFixed(6));
        $('slow-link').textContent = 'Try this rate in Slow Web';
      }
      const throughput = accurate(speed) + ' Mbps line × ' + accurate(eff) + '% efficiency = '
        + accurate(useful) + ' Mbps useful throughput.';
      $('minimum').textContent = limitMode
        ? throughput + ' Multiply by ' + accurate(min * 60) + ' seconds and divide by 8 for decimal MB. The bars compare this file size.'
        : 'Minimum line speed ≈ ' + accurate(needed) + ' Mbps. ' + throughput;
      for (const r of rows) {
        const row = document.createElement("div"),
          title = document.createElement("b"),
          bar = document.createElement("progress"),
          value = document.createElement("span");
        if (r === mine) row.className = 'your-rate';
        title.textContent = r === mine ? 'Your speed · ' + fmt(speed) + ' Mbps' : r.label;
        bar.value = r.share;
        bar.max = 1;
        bar.setAttribute("aria-label", r.label + " transferred by deadline");
        value.textContent =
          time(r.seconds) +
          " · " +
          (r.share === 1 ? "finished" : fmt(100 * r.share) + "% by deadline");
        row.append(title, bar, value);
        $("race-rows").append(row);
      }
      $("check-race").disabled = false;
      $("check-race").onclick = () =>
        edit(limitMode
          ? speed + " megabits per second * " + min + " minutes * " + eff + "/100 in megabytes"
          : "(" +
            gb +
            " gigabytes * 8 bits/byte) / (" +
            min +
            " minutes * " +
            eff +
            "/100) in megabits per second",
        );
    } catch (e) {
      $("minimum").textContent = e.message;
      $("check-race").disabled = true;
    }
  }
  $("race").addEventListener("input", refresh);
  function acceptSpeed() {
    const link = speedLink(location.hash);
    if (!link) return;
    history.replaceState(history.state, '', '#race');
    imported = link;
    setMode(false);
    const note = $('speed-note');
    note.hidden = false;
    if (link.invalid) {
      $('speed').value = '';
      note.textContent = 'The speed link was invalid. Enter your rate in Mbps below.';
    } else {
      $('speed').value = link.mbps;
      $('size').value = 1;
      $('minutes').value = 1;
      $('useful').value = 100;
      note.textContent = 'Starting ' + link.direction + ' rate · ' + link.mbps +
        ' Mbps. Keep 100% to use the original speed or lower it to model a slowdown.';
    }
    refresh();
    $('race').focus({preventScroll:true});
    $('race').scrollIntoView({block:'start'});
  }
  refresh();
  acceptSpeed();
  window.addEventListener('hashchange', acceptSpeed);
  for (const [topic, options] of Object.entries(config.questions || {})) {
    const group = document.createElement("div"),
      h = document.createElement("h3");
    h.textContent = topic;
    group.append(h);
    for (const [label, q] of options) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "secondary";
      b.textContent = label;
      b.onclick = () => edit(q);
      group.append(b);
    }
    $("prompts").append(group);
  }
  $("use-local").onclick = () => edit($("query").value);
  const pin = $("pin-result"),
    saved = $("saved-answer");
  pin.onclick = () => {
    if (!$("remote-answer").textContent) return;
    const link = $("remote-credit").querySelector("a");
    if (!link) return;
    saved.replaceChildren(input.value + " → " + $("remote-answer").textContent,
      document.createElement("br"), link.cloneNode(true));
    saved.hidden = false;
    $("clear-pin").hidden = false;
  };
  $("clear-pin").onclick = () => {
    saved.textContent = "";
    saved.hidden = $("clear-pin").hidden = true;
  };
}
