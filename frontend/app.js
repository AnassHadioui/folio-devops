const $ = id => document.getElementById(id);
const labels = { reserved: 'Réservée', collected: 'Empruntée', returned: 'Rendue', cancelled: 'Annulée' };
const transitions = {
  reserved: ['reserved', 'collected', 'cancelled'],
  collected: ['collected', 'returned'],
  returned: ['returned'],
  cancelled: ['cancelled']
};
const dialog = $('dialog');
let books = [];
let reservations = [];
let current;
let timer;

function element(tag, text = '', className = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function button(text, className, action) {
  const node = element('button', text, 'button ' + className);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

async function api(path, method = 'GET', body) {
  const options = { method };
  if (body) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }
  const response = await fetch('/api/' + path, options);
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.error || 'Service indisponible (HTTP ' + response.status + ').');
    error.status = response.status;
    throw error;
  }
  return data;
}

const searchable = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const stockLabel = amount => amount ? amount + (amount === 1 ? ' disponible' : ' disponibles') : 'Indisponible';

function bookCard(book) {
  const card = element('article', '', 'book');
  card.dataset.bookId = book.id;
  const display = element('div', '', 'book-display');
  display.setAttribute('aria-hidden', 'true');
  const cover = element('div', '', 'cover ' + book.cover);
  cover.append(element('span', book.author, 'cover-author'), element('span', book.title, 'cover-title'));
  display.append(cover);
  const body = element('div', '', 'book-body');
  const footer = element('div', '', 'book-footer');
  const reserve = button('Réserver', 'outline', () => open('create', book));
  reserve.disabled = book.available === 0;
  reserve.setAttribute('aria-label', 'Réserver ' + book.title);
  footer.append(element('span', stockLabel(book.available), book.available ? 'stock' : 'stock out'), reserve);
  body.append(element('p', book.category, 'category'), element('h3', book.title), element('p', book.author, 'author'), footer);
  card.append(display, body);
  return card;
}

function renderBooks() {
  const query = searchable($('search').value.trim());
  const category = $('category').value;
  const filtered = books.filter(book => (!category || book.category === category)
    && searchable(book.title + ' ' + book.author).includes(query));
  $('book-count').textContent = filtered.length + (filtered.length === 1 ? ' titre' : ' titres');
  $('books').replaceChildren(...(filtered.length ? filtered.map(bookCard) : [element('p', 'Aucun livre ne correspond à la recherche.', 'empty')]));

  const featured = books.find(book => book.id === 1);
  $('feature-reserve').disabled = !featured?.available;
  $('feature-stock').textContent = featured ? stockLabel(featured.available) : '';
}

function reservationRow(item) {
  const row = element('article', '', 'reservation');
  row.dataset.reservationId = item.id;
  const details = element('div');
  details.append(element('h3', item.title), element('p', item.reader));
  const badge = element('div');
  badge.append(element('span', labels[item.status], 'badge ' + item.status));
  const actions = element('div', '', 'reservation-actions');
  const edit = button('Modifier', 'outline', () => open('edit', item));
  edit.setAttribute('aria-label', 'Modifier la réservation de ' + item.reader);
  actions.append(edit);
  if (['returned', 'cancelled'].includes(item.status)) {
    const remove = button('Supprimer', 'outline', () => open('delete', item));
    remove.setAttribute('aria-label', 'Supprimer la réservation de ' + item.reader);
    actions.append(remove);
  }
  row.append(details, badge, actions);
  return row;
}

function renderReservations() {
  const active = reservations.filter(item => ['reserved', 'collected'].includes(item.status)).length;
  $('reservation-count').textContent = active;
  $('reservation-count').hidden = false;
  $('ledger').replaceChildren(...(reservations.length
    ? reservations.map(reservationRow)
    : [element('p', 'Aucune réservation enregistrée.', 'empty')]));
}

async function refresh() {
  $('retry').disabled = true;
  try {
    [books, reservations] = await Promise.all([api('books'), api('reservations')]);
    const selectedCategory = $('category').value;
    const categories = [...new Set(books.map(book => book.category))].sort((a, b) => a.localeCompare(b, 'fr'));
    $('category').replaceChildren(new Option('Tous les genres', ''), ...categories.map(category => new Option(category, category)));
    if (categories.includes(selectedCategory)) $('category').value = selectedCategory;
    renderBooks();
    renderReservations();
    $('load-error').hidden = true;
  } catch (error) {
    $('load-message').textContent = 'Chargement impossible. ' + error.message;
    $('load-error').hidden = false;
  } finally {
    $('retry').disabled = false;
  }
}

function showRoute() {
  const onReservations = location.hash === '#reservations';
  $('catalogue').hidden = onReservations;
  $('reservations').hidden = !onReservations;
  $('catalogue-link').removeAttribute('aria-current');
  $('reservations-link').removeAttribute('aria-current');
  $(onReservations ? 'reservations-link' : 'catalogue-link').setAttribute('aria-current', 'page');
}

function open(mode, item) {
  current = { mode, item };
  const isEdit = mode === 'edit';
  const isDelete = mode === 'delete';
  $('dialog-title').textContent = { create: 'Réserver un exemplaire', edit: 'Modifier la réservation', delete: 'Supprimer la réservation' }[mode];
  $('dialog-book').textContent = isDelete ? item.title + ' · ' + item.reader : item.title + ' · ' + item.author;
  $('reader-field').hidden = isDelete;
  $('reader').disabled = isDelete;
  $('reader').value = item.reader || '';
  $('status-field').hidden = !isEdit;
  $('status').replaceChildren(...(isEdit ? transitions[item.status].map(status => new Option(labels[status], status)) : []));
  $('form-error').textContent = '';
  $('submit').className = 'button ' + (isDelete ? 'danger' : 'solid');
  $('submit').textContent = { create: 'Confirmer', edit: 'Enregistrer', delete: 'Supprimer' }[mode];
  dialog.showModal();
  if (!isDelete) $('reader').focus();
}

function notify(message) {
  clearTimeout(timer);
  $('toast').textContent = message;
  timer = setTimeout(() => { $('toast').textContent = ''; }, 4000);
}

$('form').addEventListener('submit', async event => {
  event.preventDefault();
  const submit = $('submit');
  if (submit.disabled) return;
  submit.disabled = true;
  $('form-error').textContent = '';
  const { mode, item } = current;
  try {
    if (mode === 'create') {
      await api('reservations', 'POST', { book_id: item.id, reader: $('reader').value });
    } else if (mode === 'edit') {
      await api('reservations/' + item.id, 'PUT', { reader: $('reader').value, status: $('status').value });
    } else {
      await api('reservations/' + item.id, 'DELETE');
    }
    dialog.close();
    await refresh();
    $(location.hash === '#reservations' ? 'reservations-link' : 'catalogue-link').focus({ preventScroll: true });
    notify({ create: 'Exemplaire réservé.', edit: 'Réservation mise à jour.', delete: 'Réservation supprimée.' }[mode]);
  } catch (error) {
    if (error.status === 409 || error.status === 404) await refresh();
    $('form-error').textContent = error.message;
  } finally {
    submit.disabled = false;
  }
});

for (const close of dialog.querySelectorAll('[data-close]')) {
  close.addEventListener('click', () => { if (!$('submit').disabled) dialog.close(); });
}
dialog.addEventListener('cancel', event => { if ($('submit').disabled) event.preventDefault(); });
$('feature-reserve').addEventListener('click', () => open('create', books.find(book => book.id === 1)));
$('search').addEventListener('input', renderBooks);
$('category').addEventListener('change', renderBooks);
$('retry').addEventListener('click', refresh);
window.addEventListener('hashchange', showRoute);
showRoute();
refresh();
