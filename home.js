// Keep links to the original single-page portfolio working.
const section = location.hash.slice(1);
if (section === 'about') {
  location.replace('about/index.html');
} else if (['writing', 'projects', 'research', 'experience'].includes(section)) {
  location.replace('work/index.html#' + section);
}

const clock = document.querySelector('.clock time');
const pittsburgh = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  hourCycle: 'h23',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  timeZoneName: 'short'
});

function showTime() {
  const now = new Date();
  clock.dateTime = now.toISOString();
  clock.textContent = pittsburgh.format(now);
}

showTime();
clock.hidden = false;
setInterval(showTime, 1000);
