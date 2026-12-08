(() => {
  const track = document.getElementById('grooming-photos');
  const cards = Array.from(track.children);
  const prev = document.getElementById('photo-prev');
  const next = document.getElementById('photo-next');
  const count = document.getElementById('photo-count');
  const controls = document.querySelector('.gp-photo-controls');
  let first = 0;

  function update() {
    const box = track.getBoundingClientRect();
    // Ignore the narrow peek of the next portrait at the edge on phones.
    const visible = cards.filter(card => {
      const rect = card.getBoundingClientRect();
      return Math.min(rect.right, box.right) - Math.max(rect.left, box.left) > rect.width / 2;
    });
    if (!visible.length) return;
    first = cards.indexOf(visible[0]);
    const last = cards.indexOf(visible[visible.length - 1]);
    const range = first === last ? first + 1 : (first + 1) + '–' + (last + 1);
    const label = range + ' of ' + cards.length;
    if (count.textContent !== label) count.textContent = label;
    prev.disabled = track.scrollLeft <= 1;
    next.disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 1;
    controls.hidden = track.scrollWidth <= track.clientWidth;
  }

  function move(step) {
    const card = cards[Math.max(0, Math.min(cards.length - 1, first + step))];
    track.scrollBy({left: card.getBoundingClientRect().left - track.getBoundingClientRect().left});
  }

  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  track.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      move(event.key === 'ArrowRight' ? 1 : -1);
    }
  });
  track.addEventListener('scroll', update, {passive: true});
  window.addEventListener('resize', update);
  update();
})();
