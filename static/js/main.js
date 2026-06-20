/**
 * BigQuery Release Notes Explorer - Client Application Logic
 * Implements client-side state management, search indexing, category filtering,
 * persistent bookmarks via localStorage, tweet intent sharing, and UI animations.
 */

document.addEventListener('DOMContentLoaded', () => {
    const STORAGE_KEYS = {
        bookmarks: 'bq_release_bookmarks',
        theme: 'bq_release_theme'
    };

    // App State
    let rawReleases = [];
    let filteredReleases = [];
    let categoriesList = {}; // maps category name to count
    let selectedCategories = new Set();
    let bookmarkedNotes = JSON.parse(localStorage.getItem(STORAGE_KEYS.bookmarks) || '[]');

    // DOM Elements
    const pageBody = document.body;
    const feedStatus = document.getElementById('feedStatus');
    const searchInput = document.getElementById('searchInput');
    const clearSearch = document.getElementById('clearSearch');
    const sortSelect = document.getElementById('sortSelect');
    const exportCsvBtn = document.getElementById('exportCsvBtn');
    const themeToggle = document.getElementById('themeToggle');
    const categoryFilters = document.getElementById('categoryFilters');
    const resetCategories = document.getElementById('resetCategories');
    const bookmarksList = document.getElementById('bookmarksList');
    const bookmarkCount = document.getElementById('bookmarkCount');
    const totalCount = document.getElementById('totalCount');
    const featureCount = document.getElementById('featureCount');
    const announcementCount = document.getElementById('announcementCount');
    const issueCount = document.getElementById('issueCount');
    const loadingState = document.getElementById('loadingState');
    const errorState = document.getElementById('errorState');
    const errorMessage = document.getElementById('errorMessage');
    const retryBtn = document.getElementById('retryBtn');
    const emptyResults = document.getElementById('emptyResults');
    const feedList = document.getElementById('feedList');
    const scrollTopBtn = document.getElementById('scrollTopBtn');

    // Create Toast Container
    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    document.body.appendChild(toast);

    // ==========================================================================
    // Initialization & Data Fetching
    // ==========================================================================
    
    function init() {
        applySavedTheme();
        fetchReleaseNotes();
        renderBookmarks();
        setupEventListeners();
    }

    async function fetchReleaseNotes() {
        const refreshIcon = document.querySelector('#refreshFeedBtn .refresh-icon');
        if (refreshIcon) refreshIcon.classList.add('spinning');
        
        const isInitialLoad = rawReleases.length === 0;
        if (isInitialLoad) {
            setLoading(true);
        }
        
        try {
            const response = await fetch('/api/releases');
            const data = await response.json();
            
            if (data.success && data.releases) {
                rawReleases = data.releases;
                setStatus(true, 'Live Connected');
                processData();
                applyFilters();
                if (isInitialLoad) setLoading(false);
                showToast('Release notes updated', 'success');
            } else {
                throw new Error(data.error || 'Server returned invalid format');
            }
        } catch (err) {
            console.error('Failed to load release notes:', err);
            setStatus(false, 'Offline Cache');
            if (isInitialLoad) {
                errorMessage.textContent = err.message || 'Could not connect to the release notes server.';
                setLoading(false);
                showError(true);
            } else {
                showToast('Update failed. Using offline cache.', 'error');
            }
        } finally {
            if (refreshIcon) refreshIcon.classList.remove('spinning');
        }
    }

    // ==========================================================================
    // State Handlers & UI Modifiers
    // ==========================================================================
    
    function setLoading(isLoading) {
        if (isLoading) {
            loadingState.style.display = 'flex';
            errorState.style.display = 'none';
            feedList.style.display = 'none';
            emptyResults.style.display = 'none';
        } else {
            loadingState.style.display = 'none';
        }
    }

    function showError(isError) {
        if (isError) {
            errorState.style.display = 'flex';
            feedList.style.display = 'none';
            emptyResults.style.display = 'none';
            loadingState.style.display = 'none';
        } else {
            errorState.style.display = 'none';
        }
    }

    function setStatus(isOnline, text) {
        const dot = feedStatus.querySelector('.status-dot');
        const statusText = feedStatus.querySelector('.status-text');
        
        dot.className = 'status-dot';
        if (isOnline) {
            dot.classList.add('online');
        } else {
            dot.classList.add('offline');
        }
        statusText.textContent = text;
    }

    function applySavedTheme() {
        const savedTheme = localStorage.getItem(STORAGE_KEYS.theme) || 'dark';
        const isLightMode = savedTheme === 'light';
        pageBody.dataset.theme = isLightMode ? 'light' : 'dark';
        if (themeToggle) {
            themeToggle.checked = isLightMode;
        }
    }

    // Process raw data to populate stats and unique categories
    function processData() {
        categoriesList = {};
        let totalItems = 0;
        let features = 0;
        let announcements = 0;
        let issues = 0;

        rawReleases.forEach(entry => {
            entry.notes.forEach(note => {
                totalItems++;
                const cat = note.category || 'General';
                categoriesList[cat] = (categoriesList[cat] || 0) + 1;

                const lowerCat = cat.toLowerCase();
                if (lowerCat.includes('feature')) features++;
                else if (lowerCat.includes('announcement')) announcements++;
                else if (lowerCat.includes('issue') || lowerCat.includes('breaking')) issues++;
            });
        });

        totalCount.textContent = totalItems;
        featureCount.textContent = features;
        announcementCount.textContent = announcements;
        issueCount.textContent = issues;

        renderCategoryFilters();
    }

    // ==========================================================================
    // Search & Filter Operations
    // ==========================================================================
    
    function applyFilters() {
        const searchQuery = searchInput.value.toLowerCase().trim();
        const sortOrder = sortSelect.value;

        filteredReleases = [];

        rawReleases.forEach(entry => {
            const filteredNotes = entry.notes.filter(note => {
                if (selectedCategories.size > 0 && !selectedCategories.has(note.category)) {
                    return false;
                }

                if (searchQuery) {
                    const matchCategory = note.category.toLowerCase().includes(searchQuery);
                    const matchContent = note.content.toLowerCase().includes(searchQuery);
                    const matchDate = entry.date.toLowerCase().includes(searchQuery);
                    return matchCategory || matchContent || matchDate;
                }

                return true;
            });

            if (filteredNotes.length > 0) {
                filteredReleases.push({
                    ...entry,
                    notes: filteredNotes
                });
            }
        });

        filteredReleases.sort((a, b) => {
            const dateA = new Date(a.updated || a.date);
            const dateB = new Date(b.updated || b.date);
            return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
        });

        renderFeedList();
    }

    // ==========================================================================
    // DOM Rendering Functions
    // ==========================================================================
    
    function renderCategoryFilters() {
        categoryFilters.innerHTML = '';
        
        const sortedCats = Object.entries(categoriesList).sort((a, b) => b[1] - a[1]);
        
        if (sortedCats.length === 0) {
            categoryFilters.innerHTML = '<div class="filter-placeholder">No categories found</div>';
            return;
        }

        sortedCats.forEach(([category, count]) => {
            const isActive = selectedCategories.has(category);
            const filterItem = document.createElement('div');
            filterItem.className = `filter-item ${isActive ? 'active' : ''}`;
            
            const styleVars = getCategoryStyleVariables(category);
            filterItem.style.setProperty('--active-color', styleVars.color);
            filterItem.style.setProperty('--active-bg', styleVars.bg);

            filterItem.innerHTML = `
                <div class="filter-left">
                    <span class="filter-checkbox">
                        <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    </span>
                    <span class="filter-name">${category}</span>
                </div>
                <span class="filter-count">${count}</span>
            `;

            filterItem.addEventListener('click', () => {
                toggleCategoryFilter(category, filterItem);
            });

            categoryFilters.appendChild(filterItem);
        });
    }

    function toggleCategoryFilter(category, element) {
        if (selectedCategories.has(category)) {
            selectedCategories.delete(category);
            element.classList.remove('active');
        } else {
            selectedCategories.add(category);
            element.classList.add('active');
        }
        applyFilters();
    }

    function renderFeedList() {
        feedList.innerHTML = '';
        
        if (filteredReleases.length === 0) {
            feedList.style.display = 'none';
            emptyResults.style.display = 'flex';
            return;
        }

        emptyResults.style.display = 'none';
        feedList.style.display = 'flex';

        filteredReleases.forEach(entry => {
            const dateGroup = document.createElement('div');
            dateGroup.className = 'date-group';

            dateGroup.innerHTML = `
                <div class="date-header">
                    <h2 class="date-title">${entry.date}</h2>
                    <div class="date-line"></div>
                </div>
            `;

            entry.notes.forEach(note => {
                const card = document.createElement('article');
                card.className = 'release-card';
                card.id = note.id;

                const isBookmarked = bookmarkedNotes.some(b => b.id === note.id);
                const styleVars = getCategoryStyleVariables(note.category);
                card.style.setProperty('--border-color-hover', styleVars.color);
                card.style.setProperty('--glow-color', styleVars.bg);

                card.innerHTML = `
                    <div class="release-card-header">
                        <span class="category-badge badge-${note.category.toLowerCase().replace(/\s+/g, '-')}">${note.category}</span>
                        <div class="card-controls">
                            <button class="card-action-btn bookmark-btn ${isBookmarked ? 'active' : ''}" title="${isBookmarked ? 'Remove Bookmark' : 'Bookmark Note'}">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
                            </button>
                            <button class="card-action-btn copy-btn" title="Copy Content">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                            </button>
                            <button class="card-action-btn tweet-btn" title="Tweet about this update">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 24 24"><path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/></svg>
                            </button>
                            <a href="${entry.link}" target="_blank" rel="noopener noreferrer" class="card-action-btn" title="View Source Release Doc">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                            </a>
                        </div>
                    </div>
                    <div class="release-card-body">
                        ${note.content}
                    </div>
                `;

                card.querySelector('.bookmark-btn').addEventListener('click', (e) => {
                    e.stopPropagation();
                    toggleBookmark(note.id, note.category, entry.date, card.querySelector('.release-card-body').innerText, e.currentTarget);
                });

                card.querySelector('.copy-btn').addEventListener('click', (e) => {
                    e.stopPropagation();
                    copyNoteText(card.querySelector('.release-card-body').innerText);
                });

                card.querySelector('.tweet-btn').addEventListener('click', (e) => {
                    e.stopPropagation();
                    tweetNote(note.category, entry.date, card.querySelector('.release-card-body').innerText, entry.link);
                });

                dateGroup.appendChild(card);
            });

            feedList.appendChild(dateGroup);
        });
    }

    // Render local bookmark items into sidebar
    function renderBookmarks() {
        bookmarksList.innerHTML = '';
        bookmarkCount.textContent = bookmarkedNotes.length;

        if (bookmarkedNotes.length === 0) {
            bookmarksList.innerHTML = `
                <div class="empty-bookmarks">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
                    <p>No bookmarked notes yet. Click the star icon on any card to save it here.</p>
                </div>
            `;
            return;
        }

        bookmarkedNotes.forEach(bookmark => {
            const item = document.createElement('div');
            item.className = 'bookmark-nav-item';
            
            const cleanPreview = bookmark.preview.length > 50 ? bookmark.preview.substring(0, 50) + '...' : bookmark.preview;

            item.innerHTML = `
                <div class="bookmark-nav-info">
                    <span class="bookmark-nav-title">${cleanPreview}</span>
                    <span class="bookmark-nav-meta">${bookmark.date} &bull; ${bookmark.category}</span>
                </div>
                <button class="remove-bookmark-btn" title="Remove Bookmark">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
            `;

            item.addEventListener('click', (e) => {
                if (e.target.closest('.remove-bookmark-btn')) return;
                navigateToNote(bookmark.id);
            });

            item.querySelector('.remove-bookmark-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                removeBookmark(bookmark.id);
            });

            bookmarksList.appendChild(item);
        });
    }

    function navigateToNote(id) {
        let foundNote = null;
        let foundDateGroup = null;

        for (const entry of rawReleases) {
            const note = entry.notes.find(n => n.id === id);
            if (note) {
                foundNote = note;
                foundDateGroup = entry;
                break;
            }
        }

        if (!foundNote) {
            showToast('Selected note could not be found in feed data.', 'error');
            return;
        }

        let cardElement = document.getElementById(id);
        
        if (!cardElement) {
            selectedCategories.clear();
            searchInput.value = '';
            clearSearch.style.display = 'none';
            
            renderCategoryFilters();
            applyFilters();
            cardElement = document.getElementById(id);
        }

        if (cardElement) {
            cardElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            
            cardElement.classList.remove('highlighted-pulse');
            void cardElement.offsetWidth;
            cardElement.classList.add('highlighted-pulse');
        }
    }

    // ==========================================================================
    // Bookmarking & Storage Operations
    // ==========================================================================
    
    function toggleBookmark(id, category, date, previewText, buttonElement) {
        const index = bookmarkedNotes.findIndex(b => b.id === id);
        
        if (index > -1) {
            bookmarkedNotes.splice(index, 1);
            buttonElement.classList.remove('active');
            buttonElement.title = 'Bookmark Note';
            showToast('Bookmark removed', 'success');
        } else {
            const cleanPreview = previewText.replace(/\s+/g, ' ').trim();
            bookmarkedNotes.push({ id, category, date, preview: cleanPreview });
            buttonElement.classList.add('active');
            buttonElement.title = 'Remove Bookmark';
            showToast('Note bookmarked successfully!', 'success');
        }

        localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarkedNotes));
        renderBookmarks();
    }

    function removeBookmark(id) {
        bookmarkedNotes = bookmarkedNotes.filter(b => b.id !== id);
        localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarkedNotes));
        renderBookmarks();
        
        const liveBtn = document.querySelector(`#${id} .bookmark-btn`);
        if (liveBtn) {
            liveBtn.classList.remove('active');
            liveBtn.title = 'Bookmark Note';
        }
        showToast('Bookmark removed', 'success');
    }

    // ==========================================================================
    // Helper Utilities & Event Listeners
    // ==========================================================================
    
    function getCategoryStyleVariables(category) {
        const cat = category.toLowerCase();
        if (cat.includes('feature')) {
            return { color: 'var(--cat-feature)', bg: 'var(--cat-feature-bg)' };
        } else if (cat.includes('announcement')) {
            return { color: 'var(--cat-announcement)', bg: 'var(--cat-announcement-bg)' };
        } else if (cat.includes('issue')) {
            return { color: 'var(--cat-issue)', bg: 'var(--cat-issue-bg)' };
        } else if (cat.includes('breaking')) {
            return { color: 'var(--cat-breaking)', bg: 'var(--cat-breaking-bg)' };
        } else if (cat.includes('change')) {
            return { color: 'var(--cat-change)', bg: 'var(--cat-change-bg)' };
        } else {
            return { color: 'var(--cat-general)', bg: 'var(--cat-general-bg)' };
        }
    }

    function copyNoteText(text) {
        navigator.clipboard.writeText(text.trim()).then(() => {
            showToast('Copied content to clipboard!', 'success');
        }).catch(err => {
            console.error('Failed to copy text: ', err);
            showToast('Failed to copy content.', 'error');
        });
    }

    function exportVisibleNotesToCsv() {
        const rows = [];

        filteredReleases.forEach(entry => {
            entry.notes.forEach(note => {
                rows.push({
                    date: entry.date,
                    updated: entry.updated || '',
                    category: note.category,
                    content: stripHtml(note.content),
                    sourceLink: entry.link
                });
            });
        });

        if (rows.length === 0) {
            showToast('No visible notes to export.', 'error');
            return;
        }

        const header = ['date', 'updated', 'category', 'content', 'sourceLink'];
        const lines = [
            header.join(','),
            ...rows.map(row => header.map(key => escapeCsvValue(row[key])).join(','))
        ];

        const csvBlob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const downloadUrl = URL.createObjectURL(csvBlob);
        const anchor = document.createElement('a');
        const dateStamp = new Date().toISOString().slice(0, 10);

        anchor.href = downloadUrl;
        anchor.download = `bigquery-release-notes-${dateStamp}.csv`;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        URL.revokeObjectURL(downloadUrl);

        showToast(`Exported ${rows.length} notes to CSV.`, 'success');
    }

    function stripHtml(html) {
        const parser = document.createElement('div');
        parser.innerHTML = html;
        return (parser.textContent || parser.innerText || '').replace(/\s+/g, ' ').trim();
    }

    function escapeCsvValue(value) {
        const normalized = String(value ?? '').replace(/"/g, '""');
        return `"${normalized}"`;
    }

    function setTheme(isLightMode) {
        const theme = isLightMode ? 'light' : 'dark';
        pageBody.dataset.theme = theme;
        localStorage.setItem(STORAGE_KEYS.theme, theme);
        showToast(`${isLightMode ? 'Light' : 'Dark'} mode enabled.`, 'success');
    }

    function tweetNote(category, date, text, link) {
        let cleanText = text.replace(/\s+/g, ' ').trim();
        const prefix = `BigQuery Update: [${category}] (${date})\n`;
        const suffix = `\n#BigQuery #GoogleCloud`;
        const linkWeight = 23;
        const reservedLen = prefix.length + suffix.length + linkWeight + 4;
        const maxDescLen = Math.max(50, 280 - reservedLen);
        
        if (cleanText.length > maxDescLen) {
            cleanText = cleanText.substring(0, maxDescLen - 3) + '...';
        }
        
        const tweetText = `${prefix}${cleanText}${suffix}`;
        const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}&url=${encodeURIComponent(link)}`;
        window.open(twitterUrl, '_blank', 'noopener,noreferrer');
        showToast('Opening Twitter...', 'success');
    }

    function showToast(message, type = 'success') {
        toast.textContent = message;
        toast.className = `toast-notification show ${type}`;
        
        if (type === 'success') {
            toast.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="toast-icon"><polyline points="20 6 9 17 4 12"></polyline></svg> ${message}`;
        }

        setTimeout(() => {
            toast.classList.remove('show');
        }, 2500);
    }

    function setupEventListeners() {
        searchInput.addEventListener('input', () => {
            if (searchInput.value.length > 0) {
                clearSearch.style.display = 'block';
            } else {
                clearSearch.style.display = 'none';
            }
            applyFilters();
        });

        clearSearch.addEventListener('click', () => {
            searchInput.value = '';
            clearSearch.style.display = 'none';
            applyFilters();
        });

        sortSelect.addEventListener('change', applyFilters);

        resetCategories.addEventListener('click', () => {
            if (selectedCategories.size > 0) {
                selectedCategories.clear();
                renderCategoryFilters();
                applyFilters();
            }
        });

        retryBtn.addEventListener('click', fetchReleaseNotes);

        window.addEventListener('scroll', () => {
            if (window.scrollY > 300) {
                scrollTopBtn.classList.add('visible');
            } else {
                scrollTopBtn.classList.remove('visible');
            }
        });

        scrollTopBtn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });

        const refreshFeedBtn = document.getElementById('refreshFeedBtn');
        if (refreshFeedBtn) {
            refreshFeedBtn.addEventListener('click', fetchReleaseNotes);
        }

        if (exportCsvBtn) {
            exportCsvBtn.addEventListener('click', exportVisibleNotesToCsv);
        }

        if (themeToggle) {
            themeToggle.addEventListener('change', (event) => {
                setTheme(event.currentTarget.checked);
            });
        }
    }

    init();
});
