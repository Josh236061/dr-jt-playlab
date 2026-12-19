'use strict';
const categories = ['All projects', 'Games', 'Technology', 'Applications', 'I.T.', 'A.I.', '2D Designs', '3D Designs', '4D Designs', 'Cinematic'];
const player = document.querySelector('#player');
const screen = document.querySelector('#screen');
const search = document.querySelector('#search');
const filters = document.querySelector('#filters');
const cards = document.querySelector('#projects');
const status = document.querySelector('#status');
let catalog = [];
let selected = categories[0];
let ready = false;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function safeURL(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value, document.baseURI);
    return url.protocol === 'https:' || url.origin === location.origin && url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

function render() {
  if (!ready) return;
  const query = search.value.trim().toLowerCase();
  const matches = catalog.filter(project =>
    (selected === categories[0] || selected === project.category) &&
    [project.title, project.category, project.description].join(' ').toLowerCase().includes(query));
  cards.replaceChildren();
  status.textContent = matches.length ? matches.length + (matches.length === 1 ? ' project' : ' projects') : 'No projects match this view.';
  for (const project of matches) {
    const card = element('article', '', 'card');
    const art = element('div', '', 'art');
    if (project.id === 'neon-reflex') {
      art.classList.add('reflex-art');
      const tiles = element('div', '', 'tiles');
      for (let index = 0; index < 9; index++) tiles.append(element('i'));
      art.append(tiles);
    } else if (safeURL(project.cover)) {
      const cover = element('img');
      cover.alt = '';
      cover.loading = 'lazy';
      cover.src = safeURL(project.cover);
      art.append(cover);
    } else {
      art.textContent = project.category === 'Games' ? '▶' : '◈';
    }
    art.setAttribute('aria-hidden', 'true');
    const body = element('div', '', 'card-body');
    const actions = element('div', '', 'card-actions');
    const launch = element('a', project.category === 'Games' ? 'Play game' : 'Open project', 'action');
    launch.href = project.mode === 'embed' ? '#play/' + project.id : project.url;
    if (project.mode !== 'embed') {
      launch.target = '_blank';
      launch.rel = 'noopener noreferrer';
    }
    actions.append(launch);
    const sourceUrl = safeURL(project.source);
    if (sourceUrl) {
      const source = element('a', 'View source');
      source.href = sourceUrl;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      actions.append(source);
    }
    body.append(element('span', project.category, 'category'), element('h3', project.title), element('p', project.description), actions);
    card.append(art, body);
    cards.append(card);
  }
}

function syncPlayer() {
  const id = location.hash.startsWith('#play/') ? location.hash.slice(6) : '';
  const project = catalog.find(item => item.id === id && item.mode === 'embed');
  if (!project) {
    if (player.open) player.close();
    return;
  }
  document.querySelector('#player-title').textContent = project.title;
  document.querySelector('#standalone').href = project.url;
  screen.title = project.title;
  if (screen.getAttribute('src') !== project.url) screen.src = project.url;
  if (!player.open) player.showModal();
}

for (const category of categories) {
  const button = element('button', category);
  button.type = 'button';
  button.setAttribute('aria-pressed', String(category === selected));
  button.addEventListener('click', () => {
    selected = category;
    for (const filter of filters.children) filter.setAttribute('aria-pressed', String(filter === button));
    render();
  });
  filters.append(button);
}
search.addEventListener('input', render);
window.addEventListener('hashchange', syncPlayer);
player.addEventListener('close', () => {
  if (player.open) return;
  screen.removeAttribute('src');
  if (location.hash.startsWith('#play/')) history.replaceState(null, '', '#library');
});

async function loadCatalog() {
  try {
    const response = await fetch('catalog.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error('Catalog request failed');
    const entries = await response.json();
    const seen = new Set();
    catalog = entries.flatMap(project => {
      if (!project || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.id) || seen.has(project.id) ||
          typeof project.title !== 'string' || typeof project.description !== 'string' ||
          !categories.slice(1).includes(project.category) || !['embed', 'link'].includes(project.mode)) return [];
      const url = safeURL(project.url);
      if (!url) return [];
      seen.add(project.id);
      return [{ ...project, url }];
    });
    ready = true;
    render();
    syncPlayer();
  } catch {
    status.textContent = 'The project library couldn’t load. ';
    const fallback = element('a', 'Play Neon Reflex');
    fallback.href = 'projects/neon-reflex/';
    status.append(fallback);
  }
}
loadCatalog();
