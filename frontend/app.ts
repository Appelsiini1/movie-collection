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
  extra_info?: string | null;
}

interface CollectionExtraInfo {
  resolutions: string[] | null;
  fin_subtitle: boolean | null;
  fin_audio: boolean | null;
  disk_type: "Steelbook" | "UHD" | "Blu-ray" | "DVD" | null;
  burn_in_subs: boolean | null;
  extras: boolean | null;
}

function emptyExtraInfo(): CollectionExtraInfo {
  return {
    resolutions: null,
    fin_subtitle: null,
    fin_audio: null,
    disk_type: null,
    burn_in_subs: null,
    extras: null,
  };
}

function parseExtraInfo(value: string | null | undefined): CollectionExtraInfo {
  if (!value) return emptyExtraInfo();
  try {
    const parsed = JSON.parse(value) as Partial<CollectionExtraInfo>;
    return { ...emptyExtraInfo(), ...parsed };
  } catch {
    return emptyExtraInfo();
  }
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
  if (response.status === 409) throw new Error("Item already exists.");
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
      <div class="search-bar">
        <input id="search-input" name="query" type="search" placeholder="Search for a title…" aria-label="Search title" required />
        <button type="reset" aria-label="Clear search input">&times;</button>
      </div>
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
    } catch (error: any) {
      console.log("Save error:", error.message.error || error.message);
      button.textContent = error.message.includes("item already exists.")
        ? "Already added."
        : "Try again";
      window.setTimeout(() => {
        button.textContent = previousText;
        button.disabled = false;
      }, 1400);
    }
  });
}

function booleanLabel(value: boolean | null): string {
  if (value === true) return "Yes";
  if (value === false) return "No";
  return "Unknown";
}

function extraInfoView(info: CollectionExtraInfo): string {
  return `<dl class="extra-info-list">
    <div><dt>Resolution</dt><dd>${escapeHtml(info.resolutions?.join(", ") || "Unknown")}</dd></div>
    <div><dt>Finnish subtitles</dt><dd>${escapeHtml(booleanLabel(info.fin_subtitle))}</dd></div>
    <div><dt>Finnish audio</dt><dd>${escapeHtml(booleanLabel(info.fin_audio))}</dd></div>
    <div><dt>Disk type</dt><dd>${escapeHtml(info.disk_type || "Unknown")}</dd></div>
    <div><dt>Burn-in subtitles</dt><dd>${escapeHtml(booleanLabel(info.burn_in_subs))}</dd></div>
    <div><dt>Extras</dt><dd>${escapeHtml(booleanLabel(info.extras))}</dd></div>
  </dl>`;
}

function extraInfoForm(info: CollectionExtraInfo): string {
  const booleanOptions = (value: boolean | null) => `
    <option value="" ${value === null ? "selected" : ""}>Unknown</option>
    <option value="true" ${value === true ? "selected" : ""}>Yes</option>
    <option value="false" ${value === false ? "selected" : ""}>No</option>`;

  return `<form class="extra-info-form">
    <label>Resolution(s)<input name="resolutions" value="${escapeHtml(info.resolutions?.join(", ") || "")}" placeholder="4K, 1080p" /></label>
    <label>Finnish subtitles<select name="fin_subtitle">${booleanOptions(info.fin_subtitle)}</select></label>
    <label>Finnish audio<select name="fin_audio">${booleanOptions(info.fin_audio)}</select></label>
    <label>Disk type<select name="disk_type">
      <option value="" ${info.disk_type === null ? "selected" : ""}>Unknown</option>
      ${["Steelbook", "UHD", "Blu-ray", "DVD"].map((disk) => `<option value="${disk}" ${info.disk_type === disk ? "selected" : ""}>${disk}</option>`).join("")}
    </select></label>
    <label>Burn-in subtitles<select name="burn_in_subs">${booleanOptions(info.burn_in_subs)}</select></label>
    <label>Extras<select name="extras">${booleanOptions(info.extras)}</select></label>
  </form>`;
}

function savedCard(item: SavedItem): string {
  const isCollection = location.hash === "#collection";
  const extLink = item.ext_link;

  if (isCollection) {
    const info = parseExtraInfo(item.extra_info);
    return `<article class="media-card collection-card" data-item-id="${item.id}">
      <div class="poster-wrap">
        <img src="${escapeHtml(posterUrl(item))}" alt="${escapeHtml(item.title)}" loading="lazy" />
        <span class="media-type">${item.type === "movie" ? "Movie" : "TV"}</span>
      </div>
      <div class="card-body">
        <h2 class="card-title">${escapeHtml(item.title)}</h2>
        <p class="card-meta">${escapeHtml(yearOf(item.release_date))}${item.price != null ? ` · €${item.price.toFixed(2)}` : ""}</p>
        <div class="extra-info-view">${extraInfoView(info)}</div>
        <div class="extra-info-editor" hidden>${extraInfoForm(info)}</div>
        <div class="card-actions collection-actions">
          <button class="secondary edit-extra-button">Edit details</button>
          <button class="secondary save-extra-button" hidden>Save details</button>
          <button class="secondary cancel-extra-button" hidden>Cancel</button>
          <button class="secondary remove-button">Remove</button>
        </div>
      </div>
    </article>`;
  }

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
        <button class="secondary edit-link-button">${extLink ? "Edit link" : "Add link"}</button>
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
      items.sort((a, b) =>
        a.title
          .replace(/^(The|A|An)\s+/i, "")
          .localeCompare(b.title.replace(/^(The|A|An)\s+/i, "")),
      );
      results.innerHTML = `<div class="results-grid ${destination === "collection" ? "collection-results-grid" : ""}">${items.map(savedCard).join("")}</div>`;
      results.addEventListener("click", async (event) => {
        if (destination === "collection") {
          const card = (event.target as HTMLElement).closest<HTMLElement>(
            ".collection-card",
          );
          const editButton = (
            event.target as HTMLElement
          ).closest<HTMLButtonElement>(".edit-extra-button");
          const cancelButton = (
            event.target as HTMLElement
          ).closest<HTMLButtonElement>(".cancel-extra-button");

          if (card && editButton) {
            card.querySelector<HTMLElement>(".extra-info-view")!.hidden = true;
            card.querySelector<HTMLElement>(".extra-info-editor")!.hidden =
              false;
            editButton.hidden = true;
            card.querySelector<HTMLButtonElement>(
              ".save-extra-button",
            )!.hidden = false;
            card.querySelector<HTMLButtonElement>(
              ".cancel-extra-button",
            )!.hidden = false;
            return;
          }

          if (card && cancelButton) {
            card.querySelector<HTMLElement>(".extra-info-view")!.hidden = false;
            card.querySelector<HTMLElement>(".extra-info-editor")!.hidden =
              true;
            card.querySelector<HTMLButtonElement>(
              ".edit-extra-button",
            )!.hidden = false;
            card.querySelector<HTMLButtonElement>(
              ".save-extra-button",
            )!.hidden = true;
            cancelButton.hidden = true;
            return;
          }

          const saveButton = (
            event.target as HTMLElement
          ).closest<HTMLButtonElement>(".save-extra-button");
          if (card && saveButton) {
            const index = Array.from(
              results.querySelectorAll(".media-card"),
            ).indexOf(card);
            const item = items[index];
            if (!item) return;

            const form =
              card.querySelector<HTMLFormElement>(".extra-info-form")!;
            const data = new FormData(form);
            const nullableBoolean = (name: string): boolean | null => {
              const value = data.get(name)?.toString() || "";
              return value === "true" ? true : value === "false" ? false : null;
            };
            const resolutionText =
              data.get("resolutions")?.toString().trim() || "";
            const diskType = data.get("disk_type")?.toString() || "";
            const extraInfo: CollectionExtraInfo = {
              resolutions: resolutionText
                ? resolutionText
                    .split(",")
                    .map((value) => value.trim())
                    .filter(Boolean)
                : null,
              fin_subtitle: nullableBoolean("fin_subtitle"),
              fin_audio: nullableBoolean("fin_audio"),
              disk_type:
                diskType === "Steelbook" ||
                diskType === "UHD" ||
                diskType === "Blu-ray" ||
                diskType === "DVD"
                  ? diskType
                  : null,
              burn_in_subs: nullableBoolean("burn_in_subs"),
              extras: nullableBoolean("extras"),
            };

            saveButton.disabled = true;
            saveButton.textContent = "Saving...";
            try {
              await request(`/api/movie/collection/${item.id}`, {
                method: "PATCH",
                body: JSON.stringify({ extra_info: extraInfo }),
              });
              await renderSavedView(destination);
            } catch (error) {
              console.log(error);
              window.alert(
                error instanceof Error
                  ? error.message
                  : "Could not save details.",
              );
              saveButton.disabled = false;
              saveButton.textContent = "Save details";
            }
            return;
          }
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
