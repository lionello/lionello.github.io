const input = document.querySelector('#c64-query');
const status = document.querySelector('#c64-search-status');
const results = document.querySelector('#c64-results');
const directory = document.querySelector('#c64-posts');
const pagination = document.querySelector('#c64-pagination');
const loadStatus = document.querySelector('#c64-load-status');
const directoryCommand = loadStatus.textContent;
let loadingLink;
let loadTimer;

function resetLoad() {
  clearTimeout(loadTimer);
  if (!loadingLink) return;
  loadingLink.classList.remove('is-loading');
  loadingLink.closest('.c64-files')?.classList.remove('is-loading');
  loadingLink = undefined;
  loadStatus.classList.remove('is-loading');
  loadStatus.textContent = directoryCommand;
}

function enableDiskControls(list) {
  list.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    event.preventDefault();
    resetLoad();
    loadingLink = link;
    list.classList.add('is-loading');
    link.classList.add('is-loading');
    loadStatus.classList.add('is-loading');
    loadStatus.textContent = `LOAD "${link.querySelector('.c64-file-title').textContent}",8`;
    // Let the cursor and inverse-video row paint before following the link.
    loadTimer = setTimeout(() => window.location.assign(link.href), 240);
  });

  list.addEventListener('keydown', (event) => {
    if (!['ArrowUp', 'ArrowDown'].includes(event.key) ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const row = event.target.closest('li');
    if (!row) return;

    event.preventDefault();
    const adjacent = event.key === 'ArrowUp' ? row.previousElementSibling : row.nextElementSibling;
    adjacent?.querySelector('a').focus();
  });
}

enableDiskControls(directory);
enableDiskControls(results);
window.addEventListener('pageshow', resetLoad);
let indexRequest;

function loadIndex() {
  indexRequest ??= fetch(input.dataset.index)
    .then((response) => {
      if (!response.ok) throw new Error('Could not load the search index');
      return response.json();
    })
    .then((posts) => posts.map((post, index) => ({
      ...post,
      slot: index + 1,
      keywords: [post.title, post.categories, post.tags, post.content].join(' ').toLowerCase(),
    })))
    .catch((error) => {
      indexRequest = undefined;
      throw error;
    });

  return indexRequest;
}

function resultRow(post) {
  const row = document.createElement('li');
  const link = document.createElement('a');
  const slot = document.createElement('span');
  const title = document.createElement('span');
  const type = document.createElement('span');
  const date = document.createElement('time');

  link.href = post.url;
  slot.className = 'c64-file-slot';
  slot.setAttribute('aria-hidden', 'true');
  slot.textContent = post.slot;
  title.className = 'c64-file-title';
  title.textContent = post.title;
  type.className = 'c64-file-type';
  type.setAttribute('aria-hidden', 'true');
  type.textContent = 'SEQ';
  date.dateTime = post.date.slice(0, 10);
  date.textContent = date.dateTime;

  link.append(slot, title, type, date);
  row.append(link);
  return row;
}

let searchRevision = 0;

input.addEventListener('input', async () => {
  resetLoad();
  const revision = ++searchRevision;
  const query = input.value.trim().toLowerCase();
  results.replaceChildren();
  results.hidden = !query;
  directory.hidden = Boolean(query);
  if (pagination) pagination.hidden = Boolean(query);
  status.textContent = query ? 'Searching…' : '';
  if (!query) return;

  try {
    const posts = await loadIndex();
    if (revision !== searchRevision) return;

    const terms = query.split(/\s+/);
    const matches = posts.filter((post) => terms.every((term) => post.keywords.includes(term)));
    const displayed = matches.slice(0, 50);
    results.replaceChildren(...displayed.map(resultRow));
    if (matches.length > displayed.length) {
      status.textContent = `Showing ${displayed.length} of ${matches.length} matching posts. Refine your search to see fewer results.`;
    } else {
      status.textContent = `${matches.length} matching ${matches.length === 1 ? 'post' : 'posts'}.`;
    }
  } catch {
    if (revision !== searchRevision) return;
    directory.hidden = false;
    if (pagination) pagination.hidden = false;
    status.textContent = 'Search is temporarily unavailable. You can still browse the directory.';
  }
});

input.parentElement.hidden = false;
