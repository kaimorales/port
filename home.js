// Resolve old fragment links relative to this script, even from work/index.html.
const section = location.hash.slice(1);
const destination = new Map([
  ['about', 'about/index.html'],
  ['writing', 'blog/index.html'],
  ['projects', 'projects/index.html'],
  ['research', 'work/index.html#research'],
  ['experience', 'work/index.html#experience']
]).get(section);
if (destination && !document.getElementById(section)) {
  location.replace(new URL(destination, document.currentScript.src));
}

const clock = document.querySelector('.clock time');
if (clock) {
  const easternTime = new Intl.DateTimeFormat('en-US', {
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
    clock.textContent = easternTime.format(now);
  }

  showTime();
  clock.hidden = false;
  setInterval(showTime, 1000);
}
