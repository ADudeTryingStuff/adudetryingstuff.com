const searchRoot = document.querySelector("[data-search]");
const searchInput = document.querySelector("[data-search-input]");
const searchResults = document.querySelector("[data-search-results]");
const searchList = document.querySelector("[data-search-list]");
const searchMessage = document.querySelector("[data-search-message]");
const searchStatus = document.querySelector("[data-search-status]");
const searchShortcut = document.querySelector("[data-search-shortcut]");
const searchStartLabel = searchRoot?.dataset.searchStartLabel || "Start typing to search.";
const searchNoResultsLabel = searchRoot?.dataset.searchNoResultsLabel || "No results found.";
const searchUnavailableLabel =
  searchRoot?.dataset.searchUnavailableLabel || "Search is currently unavailable.";
const searchResultsCountLabel =
  searchRoot?.dataset.searchResultsCountLabel || "Results found: {count}.";

let searchIndex = null;
let isSearchUnavailable = false;
let activeResultIndex = -1;

function getSearchContainer() {
  if (!searchInput) {
    return null;
  }

  return searchInput.closest("dialog, [data-search-modal], [data-search-drawer]");
}

function openSearchContainer() {
  const container = getSearchContainer();

  if (!container) {
    return;
  }

  if (container.tagName === "DIALOG" && !container.open) {
    if (typeof container.showModal === "function") {
      container.showModal();
    } else {
      container.setAttribute("open", "");
    }
  }

  container.hidden = false;
  container.classList.add("is-open");
  container.setAttribute("aria-hidden", "false");
}

function closeSearchContainer() {
  const container = getSearchContainer();

  if (!container) {
    return;
  }

  if (container.tagName === "DIALOG" && container.open) {
    container.close();
  }

  container.hidden = true;
  container.classList.remove("is-open");
  container.setAttribute("aria-hidden", "true");
}

function focusSearchInput() {
  if (!searchInput) {
    return;
  }

  openSearchContainer();
  searchInput.focus();
  searchInput.select();
  runSearch(searchInput.value.trim());
}

function getSearchShortcutLabel() {
  const platform = navigator.userAgentData?.platform || navigator.platform || "";

  return /Mac|iPhone|iPad|iPod/.test(platform) ? "⌘ K" : "Ctrl+K";
}

function updateSearchShortcutLabel() {
  if (!searchShortcut) {
    return;
  }

  searchShortcut.textContent = getSearchShortcutLabel();
}

function initSearchIndex() {
  if (
    !window.elasticlunr ||
    !window.elasticlunr.Index ||
    typeof window.elasticlunr.Index.load !== "function" ||
    !window.searchIndex
  ) {
    return null;
  }

  return window.elasticlunr.Index.load(window.searchIndex);
}

function setSearchExpanded(isExpanded) {
  searchInput?.setAttribute("aria-expanded", String(isExpanded));
}

function announceSearchStatus(message) {
  if (searchStatus) {
    searchStatus.textContent = message;
  }
}

function clearSearchResults() {
  if (!searchResults || !searchList || !searchMessage) {
    return;
  }

  activeResultIndex = -1;
  searchInput?.removeAttribute("aria-activedescendant");
  searchList.replaceChildren();
  searchMessage.textContent = "";
  searchMessage.hidden = true;
  searchResults.hidden = true;
  setSearchExpanded(false);
  announceSearchStatus("");
}

function renderSearchMessage(message) {
  if (!searchResults || !searchList || !searchMessage) {
    return;
  }

  activeResultIndex = -1;
  searchInput?.removeAttribute("aria-activedescendant");
  searchList.replaceChildren();
  searchMessage.textContent = message;
  searchMessage.hidden = false;
  searchResults.hidden = false;
  setSearchExpanded(true);
  announceSearchStatus(message);
}

function getSearchResultItems() {
  if (!searchResults || !searchList || searchResults.hidden) {
    return [];
  }

  return Array.from(searchList.querySelectorAll(".site-search-result"));
}

function clearActiveSearchResult() {
  getSearchResultItems().forEach((item) => {
    item.classList.remove("is-active");
    item.setAttribute("aria-selected", "false");
  });

  activeResultIndex = -1;
  searchInput?.removeAttribute("aria-activedescendant");
}

function setActiveSearchResult(index) {
  const items = getSearchResultItems();

  if (items.length === 0) {
    clearActiveSearchResult();
    return;
  }

  activeResultIndex = (index + items.length) % items.length;

  items.forEach((item, itemIndex) => {
    const isActive = itemIndex === activeResultIndex;

    item.classList.toggle("is-active", isActive);
    item.setAttribute("aria-selected", String(isActive));
  });

  const activeItem = items[activeResultIndex];

  searchInput?.setAttribute("aria-activedescendant", activeItem.id);
  activeItem.scrollIntoView({ block: "nearest" });
}

function openActiveSearchResult() {
  const items = getSearchResultItems();

  if (activeResultIndex < 0 || !items[activeResultIndex]) {
    return;
  }

  items[activeResultIndex].click();
}

function createResultItem(result, index) {
  const doc = searchIndex.documentStore.getDoc(result.ref);

  const link = document.createElement("a");
  link.id = `site-search-result-${index}`;
  link.className = "site-search-result";
  link.href = result.ref;
  link.tabIndex = -1;
  link.setAttribute("role", "option");
  link.setAttribute("aria-selected", "false");

  const title = document.createElement("span");
  title.className = "site-search-result-title";
  title.textContent = doc.title || result.ref;

  const description = document.createElement("span");
  description.className = "site-search-result-description";
  description.textContent = doc.description || result.ref;

  link.appendChild(title);
  link.appendChild(description);

  return link;
}

function renderSearchResults(results) {
  if (!searchResults || !searchList || !searchMessage) {
    return;
  }

  activeResultIndex = -1;
  searchInput?.removeAttribute("aria-activedescendant");
  searchList.replaceChildren();

  if (results.length === 0) {
    renderSearchMessage(searchNoResultsLabel);
    return;
  }

  const visibleResults = results.slice(0, 8);

  visibleResults.forEach((result, index) => {
    searchList.appendChild(createResultItem(result, index));
  });

  searchMessage.textContent = "";
  searchMessage.hidden = true;
  searchResults.hidden = false;
  setSearchExpanded(true);
  announceSearchStatus(
    searchResultsCountLabel.replace("{count}", String(results.length))
  );
}

function runSearch(query) {
  if (query.length === 0) {
    renderSearchMessage(searchStartLabel);
    return;
  }

  if (query.length < 2) {
    clearSearchResults();
    return;
  }

  if (isSearchUnavailable) {
    renderSearchMessage(searchUnavailableLabel);
    return;
  }

  try {
    if (!searchIndex) {
      searchIndex = initSearchIndex();
    }

    if (!searchIndex) {
      throw new Error("Search index is unavailable.");
    }

    const results = searchIndex.search(query, {
      bool: "OR",
      expand: true,
    });

    renderSearchResults(results);
  } catch (_) {
    searchIndex = null;
    isSearchUnavailable = true;
    renderSearchMessage(searchUnavailableLabel);
  }
}

if (searchInput) {
  searchInput.addEventListener("focus", () => {
    runSearch(searchInput.value.trim());
  });

  searchInput.addEventListener("input", (event) => {
    runSearch(event.target.value.trim());
  });

  searchInput.addEventListener("keydown", (event) => {
    const hasResults = getSearchResultItems().length > 0;

    if (event.key === "ArrowDown" && hasResults) {
      event.preventDefault();
      setActiveSearchResult(activeResultIndex < 0 ? 0 : activeResultIndex + 1);
      return;
    }

    if (event.key === "ArrowUp" && hasResults) {
      event.preventDefault();
      setActiveSearchResult(
        activeResultIndex < 0
          ? getSearchResultItems().length - 1
          : activeResultIndex - 1
      );
      return;
    }

    if (event.key === "Enter" && hasResults) {
      if (activeResultIndex >= 0) {
        event.preventDefault();
        openActiveSearchResult();
      }

      return;
    }

    if (event.key === "Tab") {
      clearSearchResults();
      return;
    }

    if (event.key === "Escape") {
      if (searchResults && !searchResults.hidden) {
        clearSearchResults();
        return;
      }

      searchInput.value = "";
      clearSearchResults();
      searchInput.blur();
      closeSearchContainer();
    }
  });
}

updateSearchShortcutLabel();

document.addEventListener("keydown", (event) => {
  if (!searchInput) {
    return;
  }

  if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "k") {
    event.preventDefault();
    focusSearchInput();
  }
});

document.addEventListener("click", (event) => {
  if (!searchRoot || searchRoot.contains(event.target)) {
    return;
  }

  clearSearchResults();
});
