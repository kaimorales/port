const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');

function loadCalendar() {
  const calendar = {
    dataset: {},
    replaceChildren(...cells) { this.cells = cells; },
    setAttribute() {}
  };
  const context = {
    document: {
      hidden: true,
      querySelector: id => id === '#calendar' ? calendar : {},
      createElement: () => ({ dataset: {}, style: {} }),
      addEventListener() {}
    },
    setInterval() {}
  };
  vm.runInNewContext(fs.readFileSync(require.resolve('../activity.js'), 'utf8'), context);
  return { calendar, context };
}

test('log shading ignores feed levels and future days', () => {
  const { calendar, context } = loadCalendar();
  const days = [0, 1, 2, 4, 5, 24, 25, 99, 100, 167, 1000000].map((count, i) => ({
    date: '2027-01-' + String(i + 1).padStart(2, '0'), count, level: 4
  }));
  context.draw(days, '2027-01-10');
  assert.deepEqual(calendar.cells.map(cell => cell.dataset.level),
    [0, 1, 1, 2, 2, 3, 3, 4, 4, 4, undefined]);
});

test('the same count adapts to activity across the year', () => {
  const { context } = loadCalendar();
  const scale = counts => context.calendarScale(counts.map(count => ({ count })));
  assert.equal(scale([0, 0])(0), 0);
  assert.equal(scale([2])(2), 4);
  assert.equal(scale([2, 167])(2), 1);
  assert.equal(scale([2, 167])(167), 4);
});

test('a single extreme day leaves established shades intact', () => {
  const { context } = loadCalendar();
  const days = Array.from({ length: 19 }, (_, i) => ({ count: i + 1 }));
  const before = context.calendarScale(days);
  const after = context.calendarScale([...days, { count: 1000000 }]);
  for (const { count } of days) assert.equal(after(count), before(count));
  assert.equal(after(1000000), 4);
});

test('GitHub calendar parser matches tooltip IDs and rejects missing counts', async () => {
  const { parseCalendar } = await import('../calendar/parse.mjs');
  const html = Array.from({ length: 366 }, (_, i) => {
    const date = new Date(Date.UTC(2028, 0, i + 1)).toISOString().slice(0, 10);
    const value = ['No contributions', '1 contribution', '1,234 contributions'][i] || '2 contributions';
    return `<td data-date="${date}" id="cell-${i}"></td><tool-tip for="cell-${i}">${value} on Monday</tool-tip>`;
  }).reverse().join('');
  const days = parseCalendar(html, 2028);
  assert.equal(days.length, 366);
  assert.deepEqual(days.slice(0, 3).map(day => day.count), [0, 1, 1234]);
  assert.throws(() => parseCalendar(html.replace('for="cell-1"', ''), 2028), /Incomplete/);
});
