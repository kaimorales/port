const tools = document.querySelector('.shelf-tools');
const shelf = document.querySelector('.shelf');

for (const button of tools.querySelectorAll('button')) {
  button.addEventListener('click', () => {
    for (const peer of button.parentElement.querySelectorAll('button')) {
      peer.setAttribute('aria-pressed', String(peer === button));
    }

    if (button.dataset.view) {
      shelf.dataset.view = button.dataset.view;
    } else {
      const favoritesOnly = button.dataset.filter === 'favorites';
      for (const book of shelf.children) {
        book.hidden = favoritesOnly && !book.hasAttribute('data-favorite');
      }
    }
  });
}
tools.hidden = false;
