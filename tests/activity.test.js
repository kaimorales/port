const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');

test('calendar shades follow counts even when the feed reports level 4 for every day', () => {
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
  const days = [0, 1, 2, 4, 5, 24, 25, 99, 100, 167, 0].map((count, i) => ({
    date: '2027-01-' + String(i + 1).padStart(2, '0'), count, level: 4
  }));
  context.draw(days, '2027-01-10');
  assert.deepEqual(calendar.cells.map(cell => cell.dataset.level),
    [0, 1, 1, 1, 2, 2, 3, 3, 4, 4, undefined]);
});
