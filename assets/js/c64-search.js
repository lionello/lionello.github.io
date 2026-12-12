const input = document.querySelector('#c64-query');
const status = document.querySelector('#c64-search-status');
const results = document.querySelector('#c64-results');
const directory = document.querySelector('#c64-posts');
const pagination = document.querySelector('#c64-pagination');
let indexRequest;

function loadIndex() {
  indexRequest ??= fetch(input.dataset.index)
    .then((response) => {
      if (!response.ok) throw new Error('Could not load the search index');
      return response.json();
    })
    .then((posts) => posts.map((post) => ({
      ...post,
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
  const date = document.createElement('time');
  const title = document.createElement('span');
  const arrow = document.createElement('span');

  link.href = post.url;
  date.dateTime = post.date.slice(0, 10);
  date.textContent = date.dateTime;
  title.textContent = post.title;
  arrow.className = 'c64-arrow';
  arrow.setAttribute('aria-hidden', 'true');
  arrow.textContent = '↗';

  link.append(date, title, arrow);
  row.append(link);
  return row;
}

let searchRevision = 0;

input.addEventListener('input', async () => {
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
