const calendar = document.querySelector('#calendar');
const label = document.querySelector('#activity-count');
const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
});

function draw(days) {
  const cells = days.map(({ level }, index) => {
    const cell = document.createElement('span');
    cell.dataset.level = level;
    cell.dataset.day = index;
    return cell;
  });
  // The first week can start partway through the column (Sunday first).
  cells[0].style.gridRowStart = new Date(days[0].date).getUTCDay() + 1;
  calendar.replaceChildren(...cells);
  const count = days.reduce((sum, day) => sum + day.count, 0);
  const total = count.toLocaleString('en-US') + ' contributions in the last year';
  label.textContent = total;
  calendar.tabIndex = 0;
  calendar.setAttribute('role', 'group');
  calendar.setAttribute('aria-label', total + '. Use arrow keys to explore daily counts.');
  calendar.hidden = false;

  let selected;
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
    if (event.target.dataset.day) show(Number(event.target.dataset.day));
  };
  calendar.onpointerleave = event => {
    if (event.pointerType === 'mouse') show();
  };
  calendar.onclick = event => {
    if (event.target.dataset.day) show(Number(event.target.dataset.day));
  };
  calendar.onfocus = () => {
    label.setAttribute('aria-live', 'polite');
    if (selected === undefined) show(days.length - 1);
  };
  calendar.onblur = () => {
    label.removeAttribute('aria-live');
    show();
  };
  calendar.onkeydown = event => {
    const step = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[event.key];
    if (!step) return;
    event.preventDefault();
    show(Math.max(0, Math.min(days.length - 1, (selected ?? days.length - 1) + step)));
  };
}

async function loadCalendar() {
  const response = await fetch('https://github-contributions-api.jogruber.de/v4/kaimorales?y=last', {
    referrerPolicy: 'no-referrer',
    credentials: 'omit',
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) return;
  const { contributions } = await response.json();
  if (!Array.isArray(contributions) || contributions.length < 365 || contributions.length > 371) return;
  const start = Date.parse(contributions[0].date);
  if (!contributions.every(({ date, count, level }, i) =>
    Date.parse(date) === start + i * 86400000 &&
    Number.isSafeInteger(count) && count >= 0 &&
    Number.isInteger(level) && level >= 0 && level <= 4
  )) return;
  if (!calendar.hidden && (document.activeElement === calendar || calendar.matches(':hover'))) return;
  draw(contributions);
}

// The profile link remains usable if the public feed is unavailable.
function refresh() {
  if (!document.hidden) loadCalendar().catch(() => {});
}

refresh();
setInterval(refresh, 15 * 60 * 1000);
document.addEventListener('visibilitychange', refresh);
