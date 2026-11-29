type MediaType = "movie" | "tv_show";

interface SearchItem {
  id: number;
  title?: string;
  name?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string;
  poster_url?: string;
}

interface SavedItem {
  id: number;
  title: string;
  release_date: string;
  type: MediaType;
  poster_path: string;
  ext_link?: string;
  price?: number | null;
}

const view = document.querySelector<HTMLElement>("#view")!;

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function posterUrl(item: SearchItem | SavedItem): string {
  if ("poster_url" in item && item.poster_url) return item.poster_url;
  const path = item.poster_path;
  return path
    ? `https://image.tmdb.org/t/p/w500${path}`
    : "https://via.placeholder.com/500x750?text=No+Image";
}

function titleOf(item: SearchItem): string {
  return item.title || item.name || "Untitled";
}

function dateOf(item: SearchItem): string {
  return item.release_date || item.first_air_date || "";
}

function yearOf(value: string | undefined): string {
  return value ? value.slice(0, 4) : "Unknown year";
}

function setActiveNavigation(viewName: string): void {
  document
    .querySelectorAll<HTMLAnchorElement>("[data-view]")
    .forEach((link) => {
      link.classList.toggle("active", link.dataset.view === viewName);
    });
}

function heading(title: string, subtitle: string): string {
  return `<div class="view-heading"><div><h1>${escapeHtml(title)}</h1><p>${escapeHtml(subtitle)}</p></div></div>`;
}

function stateIcon(icon: string, title: string, detail: string): string {
  return `<div class="state"><div class="state-box"><div class="state-icon" aria-hidden="true">${icon}</div><strong>${escapeHtml(title)}</strong><p>${escapeHtml(detail)}</p></div></div>`;
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
  });
  if (!response.ok)
    throw new Error(
      (await response.text()) || `Request failed (${response.status})`,
    );
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return text ? (JSON.parse(text) as T) : (undefined as T);
}

async function saveItem(
  item: SearchItem,
  type: MediaType,
  destination: "collection" | "wishlist",
): Promise<void> {
  const title = titleOf(item);
  const date = dateOf(item) || "1900-01-01";
  const body: Record<string, unknown> = {
    id: item.id,
    title,
    release_date: date,
    type,
    poster_path: item.poster_path || "",
  };
  if (destination === "wishlist") body.ext_link = "";

  await request(`/api/movie/${destination}`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

function searchCard(item: SearchItem, type: MediaType): string {
  return `<article class="media-card">
    <div class="poster-wrap">
      <img src="${escapeHtml(posterUrl(item))}" alt="${escapeHtml(titleOf(item))}" loading="lazy" />
      <span class="media-type">${type === "movie" ? "Movie" : "TV"}</span>
    </div>
    <div class="card-body">
      <h2 class="card-title">${escapeHtml(titleOf(item))}</h2>
      <p class="card-meta">${escapeHtml(yearOf(dateOf(item)))}</p>
      <div class="card-actions">
        <button class="secondary save-button" data-action="collection" data-id="${item.id}" data-type="${type}">+ Collection</button>
        <button class="secondary save-button" data-action="wishlist" data-id="${item.id}" data-type="${type}">☆ Wishlist</button>
      </div>
    </div>
  </article>`;
}

async function renderSearch(): Promise<void> {
  setActiveNavigation("search");
  view.innerHTML = `<div class="view">${heading("Discover", "Search movies and TV shows")}
    <form class="search-panel" id="search-form">
      <input id="search-input" name="query" type="search" placeholder="Search for a title…" aria-label="Search title" required />
      <select id="search-type" name="type" aria-label="Media type">
        <option value="movie">Movies</option>
        <option value="tv">TV shows</option>
      </select>
      <button type="submit">Search</button>
    </form>
    <div id="search-results">${stateIcon("⌕", "Start exploring", "Search The Movie Database for a title.")}</div>
  </div>`;

  const form = document.querySelector<HTMLFormElement>("#search-form")!;
  const results = document.querySelector<HTMLElement>("#search-results")!;
  let currentItems: SearchItem[] = [];

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submit = form.querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    )!;
    const input = document.querySelector<HTMLInputElement>("#search-input")!;
    const mediaSelect =
      document.querySelector<HTMLSelectElement>("#search-type")!;
    const query = input.value.trim();
    if (!query) return;

    submit.disabled = true;
    results.innerHTML =
      '<div class="state loading" aria-label="Loading"></div>';
    try {
      const mediaType = mediaSelect.value;
      const data = await request<{ results: SearchItem[] }>(
        `/api/${mediaType === "movie" ? "movie" : "tv"}/search?${new URLSearchParams({ query })}`,
      );
      currentItems = data.results || [];
      if (!currentItems.length) {
        results.innerHTML = stateIcon(
          "◇",
          "No results",
          `Nothing matched “${query}”.`,
        );
      } else {
        const type: MediaType = mediaType === "movie" ? "movie" : "tv_show";
        results.innerHTML = `<div class="results-grid">${currentItems.map((item) => searchCard(item, type)).join("")}</div>`;
      }
    } catch (error) {
      console.log(error);
      results.innerHTML = stateIcon(
        "!",
        "Search unavailable",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      submit.disabled = false;
    }
  });

  results.addEventListener("click", async (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>(
      ".save-button",
    );
    if (!button) return;
    const item = currentItems.find(
      (entry) => entry.id === Number(button.dataset.id),
    );
    if (!item) return;
    button.disabled = true;
    const previousText = button.textContent;
    try {
      await saveItem(
        item,
        button.dataset.type as MediaType,
        button.dataset.action as "collection" | "wishlist",
      );
      button.textContent = "Saved";
    } catch (error) {
      console.log(error);
      button.textContent = "Try again";
      window.setTimeout(() => {
        button.textContent = previousText;
        button.disabled = false;
      }, 1400);
    }
  });
}

function savedCard(item: SavedItem): string {
  const isCollection = location.hash === "#collection";
  console.log("isCollection:", isCollection, "item:", item);
  console.log(location.hash);
  const extLink = item.ext_link;
  return `<article class="media-card">
    <div class="poster-wrap">
      <img src="${escapeHtml(posterUrl(item))}" alt="${escapeHtml(item.title)}" loading="lazy" />
      <span class="media-type">${item.type === "movie" ? "Movie" : "TV"}</span>
    </div>
    <div class="card-body">
      <h2 class="card-title">${escapeHtml(item.title)}</h2>
      <p class="card-meta">${escapeHtml(yearOf(item.release_date))}${item.price != null ? ` · €${item.price.toFixed(2)}` : ""}</p>
      <div class="card-actions">
        ${extLink ? `<a href="${escapeHtml(extLink)}" target="_blank" rel="noreferrer"><button class="secondary">Open link</button></a>` : ""}
        ${!isCollection ? `<button class="secondary edit-link-button">${extLink ? "Edit link" : "Add link"}</button>` : ""}
        <button class="secondary remove-button">Remove</button>
      </div>
    </div>
  </article>`;
}

async function renderSavedView(
  destination: "collection" | "wishlist",
): Promise<void> {
  setActiveNavigation(destination);
  const title = destination === "collection" ? "Collection" : "Wishlist";
  const subtitle =
    destination === "collection" ? "Titles you own" : "Titles you want";
  view.innerHTML = `<div class="view"><div class="view-heading"><div><h1>${title}</h1><p>${subtitle}</p></div><div class="count-badge" id="item-count">0 items</div></div><div id="saved-results">${'<div class="state loading" aria-label="Loading"></div>'}</div></div>`;
  const results = document.querySelector<HTMLElement>("#saved-results")!;

  try {
    const items =
      (await request<SavedItem[]>(`/api/movie/${destination}/list`)) || [];
    const count = document.querySelector<HTMLElement>("#item-count")!;
    count.textContent = `${items.length} ${items.length === 1 ? "item" : "items"}`;
    if (!items.length) {
      results.innerHTML = stateIcon(
        destination === "collection" ? "◫" : "☆",
        `Your ${destination} is empty`,
        destination === "collection"
          ? "Save a title from Search to build your collection."
          : "Add titles from Search to keep track of what you want.",
      );
    } else {
      results.innerHTML = `<div class="results-grid">${items.map(savedCard).join("")}</div>`;
      results.addEventListener("click", async (event) => {
        const editButton = (
          event.target as HTMLElement
        ).closest<HTMLButtonElement>(".edit-link-button");
        if (editButton) {
          const card = editButton.closest<HTMLElement>(".media-card")!;
          const index = Array.from(
            results.querySelectorAll(".media-card"),
          ).indexOf(card);
          const item = items[index];
          if (!item) return;
          const nextLink = window
            .prompt("External link", item.ext_link || "")
            ?.trim();
          if (nextLink === undefined) return;
          if (nextLink && !/^https?:\/\//i.test(nextLink)) {
            window.alert(
              "Enter a valid link starting with http:// or https://",
            );
            return;
          }
          try {
            await request(`/api/movie/wishlist/${item.id}`, {
              method: "PATCH",
              body: JSON.stringify({ ext_link: nextLink }),
            });
            await renderSavedView(destination);
          } catch (error) {
            console.log(error);
            window.alert(
              error instanceof Error ? error.message : "Could not save link.",
            );
          }
          return;
        }

        const button = (event.target as HTMLElement).closest<HTMLButtonElement>(
          ".remove-button",
        );
        if (!button) return;
        const card = button.closest<HTMLElement>(".media-card")!;
        const index = Array.from(
          results.querySelectorAll(".media-card"),
        ).indexOf(card);
        const item = items[index];
        if (!item) return;
        button.disabled = true;
        try {
          button.textContent = "Loading...";
          await request(`/api/movie/${destination}/${item.id}`, {
            method: "DELETE",
          });
          await renderSavedView(destination);
        } catch (error) {
          console.log(error);
          button.textContent = "Try again";
        }
      });
    }
  } catch (error) {
    results.innerHTML = stateIcon(
      "!",
      "Could not load titles",
      error instanceof Error ? error.message : "Please try again.",
    );
  }
}

async function router(): Promise<void> {
  const route = location.hash.replace("#", "") || "search";
  if (route === "collection") await renderSavedView("collection");
  else if (route === "wishlist") await renderSavedView("wishlist");
  else await renderSearch();
}

window.addEventListener("hashchange", () => void router());
void router();
