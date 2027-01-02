const calendar = document.querySelector('#calendar');
const label = document.querySelector('#activity-count');
const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
});

// Use the same calendar day as the Eastern clock on the homepage.
const eastern = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'
});
function todayInEasternTime() {
  const { year, month, day } = Object.fromEntries(
    eastern.formatToParts(new Date()).map(({ type, value }) => [type, value])
  );
  return year + '-' + month + '-' + day;
}

// Scale against the 95th percentile of active days so a rare spike
// doesn't flatten the rest of the year. Log spacing separates quieter days.
function calendarScale(days) {
  const counts = days.map(day => day.count).filter(count => count > 0).sort((a, b) => a - b);
  const peak = counts[Math.ceil(counts.length * 0.95) - 1] ?? 1;
  const range = Math.log1p(peak);
  return count => Math.min(4, Math.ceil(4 * Math.log1p(count) / range));
}

let selected;
function draw(days, today) {
  const year = today.slice(0, 4);
  const lastDay = days.findIndex(day => day.date === today);
  const contributionLevel = calendarScale(days.slice(0, lastDay + 1));
  const cells = days.map(({ count }, index) => {
    const cell = document.createElement('span');
    if (index <= lastDay) {
      cell.dataset.level = contributionLevel(count);
      cell.dataset.day = index;
    }
    return cell;
  });
  // The first week can start partway through the column (Sunday first).
  cells[0].style.gridRowStart = new Date(days[0].date).getUTCDay() + 1;
  calendar.replaceChildren(...cells);
  calendar.dataset.year = year;
  const count = days.slice(0, lastDay + 1).reduce((sum, day) => sum + day.count, 0);
  const noun = count === 1 ? 'contribution' : 'contributions';
  const total = count.toLocaleString('en-US') + ' ' + noun + ' in ' + year;
  label.textContent = total;
  calendar.tabIndex = 0;
  calendar.setAttribute('role', 'group');
  calendar.setAttribute('aria-label', total + '. Use arrow keys to explore daily counts.');

  if (selected <= lastDay) show(selected);
  else selected = undefined;
  function show(index) {
    cells[selected]?.classList.remove('selected');
    selected = index;
    if (index === undefined) {
      label.textContent = total;
      return;
    }
    const day = days[index];
    cells[index].classList.add('selected');
    const noun = day.count === 1 ? 'contribution' : 'contributions';
    label.textContent = day.count + ' ' + noun + ' · ' + dateFormat.format(new Date(day.date));
  }
  calendar.onpointerover = event => {
    const day = event.target.dataset.day;
    show(day === undefined ? undefined : Number(day));
  };
  calendar.onpointerleave = event => {
    if (event.pointerType === 'mouse') show();
  };
  calendar.onclick = event => {
    if (event.target.dataset.day) show(Number(event.target.dataset.day));
  };
  calendar.onfocus = () => {
    label.setAttribute('aria-live', 'polite');
    if (selected === undefined) show(lastDay);
  };
  calendar.onblur = () => {
    label.removeAttribute('aria-live');
    show();
  };
  calendar.onkeydown = event => {
    const step = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[event.key];
    if (!step) return;
    event.preventDefault();
    show(Math.max(0, Math.min(lastDay, (selected ?? lastDay) + step)));
  };
}

async function loadCalendar() {
  const today = todayInEasternTime();
  const year = Number(today.slice(0, 4));
  const response = await fetch('https://kmurakami-calendar.vercel.app/api/contributions', {
    referrerPolicy: 'no-referrer',
    credentials: 'omit',
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) return;
  const { contributions } = await response.json();
  const start = Date.UTC(year, 0, 1);
  const expectedDays = (Date.UTC(year + 1, 0, 1) - start) / 86400000;
  if (!Array.isArray(contributions) || contributions.length !== expectedDays) return;
  if (!contributions.every(({ date, count }, i) =>
    date === new Date(start + i * 86400000).toISOString().slice(0, 10) &&
    Number.isSafeInteger(count) && count >= 0
  )) return;
  if (today !== todayInEasternTime()) return;
  draw(contributions, today);
}

let loading = false;
async function refresh() {
  if (document.hidden || loading) return;
  loading = true;
  try {
    await loadCalendar();
  } catch {
    // Keep the last successful calendar and retry on the next tick.
  } finally {
    loading = false;
  }
}

refresh();
setInterval(refresh, 60_000);
document.addEventListener('visibilitychange', refresh);
