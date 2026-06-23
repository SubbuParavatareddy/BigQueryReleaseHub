// Global Application State
let appState = {
    releaseNotes: [],
    filteredNotes: [],
    selectedNote: null,
    activeCategory: 'all',
    searchQuery: '',
    isLoading: false
};

// DOM Elements
const DOM = {
    refreshBtn: document.getElementById('refresh-btn'),
    refreshSpinner: document.getElementById('refresh-spinner'),
    searchInput: document.getElementById('search-input'),
    filterPills: document.querySelectorAll('.filter-pills .pill'),
    notesContainer: document.getElementById('notes-container'),
    tweetTextarea: document.getElementById('tweet-textarea'),
    charCount: document.getElementById('char-count'),
    charProgress: document.getElementById('char-progress'),
    optDate: document.getElementById('opt-date'),
    optType: document.getElementById('opt-type'),
    optLink: document.getElementById('opt-link'),
    optHashtags: document.getElementById('opt-hashtags'),
    copyBtn: document.getElementById('copy-btn'),
    tweetBtn: document.getElementById('tweet-btn'),
    mobileComposerTrigger: document.getElementById('mobile-composer-trigger'),
    composerBadge: document.getElementById('composer-badge'),
    sidebarSection: document.querySelector('.sidebar-section')
};

// Emoji map for release note categories
const emojiMap = {
    'Feature': '🟢',
    'Announcement': '📢',
    'Breaking': '🚨',
    'Issue': '⚠️',
    'Change': '🔄',
    'Update': '📝'
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    fetchReleaseNotes(false);
});

// --- Event Listeners ---
function setupEventListeners() {
    // Refresh Button
    DOM.refreshBtn.addEventListener('click', () => {
        if (!appState.isLoading) {
            fetchReleaseNotes(true);
        }
    });

    // Search Input (with debounce)
    let searchTimeout;
    DOM.searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        appState.searchQuery = e.target.value.toLowerCase().strip ? e.target.value.toLowerCase().trim() : e.target.value.toLowerCase();
        searchTimeout = setTimeout(() => {
            filterAndRenderNotes();
        }, 150);
    });

    // Filter Pills
    DOM.filterPills.forEach(pill => {
        pill.addEventListener('click', (e) => {
            DOM.filterPills.forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            appState.activeCategory = pill.dataset.type;
            filterAndRenderNotes();
        });
    });

    // Textarea manual edits
    DOM.tweetTextarea.addEventListener('input', () => {
        updateCharacterCount();
        enableComposerActions();
    });

    // Formatting Options
    [DOM.optDate, DOM.optType, DOM.optLink, DOM.optHashtags].forEach(opt => {
        opt.addEventListener('change', () => {
            if (appState.selectedNote) {
                generateTweetText(appState.selectedNote);
            }
        });
    });

    // Copy to Clipboard Action
    DOM.copyBtn.addEventListener('click', () => {
        const text = DOM.tweetTextarea.value;
        if (!text) return;

        navigator.clipboard.writeText(text).then(() => {
            // Success animation/feedback
            const originalText = DOM.copyBtn.querySelector('span').innerText;
            const originalSvg = DOM.copyBtn.querySelector('svg').innerHTML;
            
            DOM.copyBtn.classList.add('flash-success');
            DOM.copyBtn.querySelector('span').innerText = 'Copied!';
            DOM.copyBtn.querySelector('svg').innerHTML = `
                <path d="M20 6L9 17l-5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            `;

            setTimeout(() => {
                DOM.copyBtn.classList.remove('flash-success');
                DOM.copyBtn.querySelector('span').innerText = originalText;
                DOM.copyBtn.querySelector('svg').innerHTML = originalSvg;
            }, 2000);
        }).catch(err => {
            console.error('Failed to copy text: ', err);
            alert('Could not copy to clipboard. Please copy manually.');
        });
    });

    // Post to X Button Action
    DOM.tweetBtn.addEventListener('click', () => {
        const text = DOM.tweetTextarea.value;
        if (!text) return;

        const encodedText = encodeURIComponent(text);
        const twitterUrl = `https://x.com/intent/tweet?text=${encodedText}`;
        window.open(twitterUrl, '_blank', 'noopener,noreferrer');
    });

    // Mobile Composer Toggle
    DOM.mobileComposerTrigger.addEventListener('click', () => {
        // Toggle mobile-open class on sidebar section
        const isMobileOpen = DOM.sidebarSection.classList.toggle('mobile-open');
        
        if (isMobileOpen) {
            // Create a temporary close button in the modal header if it doesn't exist
            let closeBtn = document.getElementById('mobile-composer-close');
            if (!closeBtn) {
                closeBtn = document.createElement('button');
                closeBtn.id = 'mobile-composer-close';
                closeBtn.className = 'btn btn-secondary close-modal-btn';
                closeBtn.innerHTML = `
                    <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                    <span>Close</span>
                `;
                closeBtn.style.alignSelf = 'flex-end';
                closeBtn.style.marginBottom = '1rem';
                closeBtn.addEventListener('click', () => {
                    DOM.sidebarSection.classList.remove('mobile-open');
                });
                DOM.sidebarSection.querySelector('.composer-card').prepend(closeBtn);
            }
        }
    });

    // Close mobile modal on selection
    DOM.sidebarSection.addEventListener('click', (e) => {
        if (e.target === DOM.sidebarSection) {
            DOM.sidebarSection.classList.remove('mobile-open');
        }
    });
}

// --- Fetch API Data ---
function fetchReleaseNotes(forceRefresh) {
    appState.isLoading = true;
    toggleLoadingState(true);
    
    let url = '/api/notes';
    if (forceRefresh) {
        url += '?refresh=true';
    }

    fetch(url)
        .then(response => response.json())
        .then(result => {
            appState.isLoading = false;
            toggleLoadingState(false);
            
            if (result.status === 'success') {
                appState.releaseNotes = result.data;
                filterAndRenderNotes();
            } else {
                renderErrorState(result.message || 'Unknown server error fetching notes.');
            }
        })
        .catch(err => {
            appState.isLoading = false;
            toggleLoadingState(false);
            renderErrorState(err.message || 'Network error fetching data.');
        });
}

// --- Filter and Search Logic ---
function filterAndRenderNotes() {
    const { releaseNotes, searchQuery, activeCategory } = appState;
    
    appState.filteredNotes = releaseNotes.filter(note => {
        const matchesCategory = activeCategory === 'all' || note.type.toLowerCase() === activeCategory.toLowerCase();
        
        const noteText = note.text.toLowerCase();
        const noteDate = note.date.toLowerCase();
        const noteType = note.type.toLowerCase();
        const matchesSearch = !searchQuery || 
                              noteText.includes(searchQuery) || 
                              noteDate.includes(searchQuery) || 
                              noteType.includes(searchQuery);
        
        return matchesCategory && matchesSearch;
    });

    renderFeed();
}

// --- Render Layouts ---
function toggleLoadingState(loading) {
    if (loading) {
        DOM.refreshSpinner.classList.add('spinner-spin');
        DOM.notesContainer.innerHTML = `
            <div class="skeleton-list">
                <div class="skeleton-card"></div>
                <div class="skeleton-card"></div>
                <div class="skeleton-card"></div>
            </div>
        `;
    } else {
        DOM.refreshSpinner.classList.remove('spinner-spin');
    }
}

function renderErrorState(message) {
    DOM.notesContainer.innerHTML = `
        <div class="info-state error-state">
            <svg class="icon" style="width: 3rem; height: 3rem; color: #ef4444; margin-bottom: 1rem;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <h3>Unable to fetch release notes</h3>
            <p>${message}</p>
            <button class="btn btn-secondary" onclick="window.location.reload()" style="margin-top: 1rem;">Retry</button>
        </div>
    `;
}

function renderFeed() {
    const notes = appState.filteredNotes;
    
    if (notes.length === 0) {
        DOM.notesContainer.innerHTML = `
            <div class="info-state">
                <svg class="icon" style="width: 3rem; height: 3rem; margin-bottom: 1rem;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                <h3>No release notes found</h3>
                <p>Try adjusting your search filters or click refresh.</p>
            </div>
        `;
        return;
    }

    // Group notes by date
    const groupedNotes = {};
    notes.forEach(note => {
        if (!groupedNotes[note.date]) {
            groupedNotes[note.date] = [];
        }
        groupedNotes[note.date].push(note);
    });

    // Generate HTML feed structure
    DOM.notesContainer.innerHTML = '';
    
    Object.keys(groupedNotes).forEach(date => {
        const dateGroupDiv = document.createElement('div');
        dateGroupDiv.className = 'date-group';
        
        const dateHeader = document.createElement('h3');
        dateHeader.className = 'date-header';
        dateHeader.innerText = date;
        dateGroupDiv.appendChild(dateHeader);
        
        groupedNotes[date].forEach(note => {
            const card = document.createElement('div');
            card.className = 'update-card';
            if (appState.selectedNote && appState.selectedNote.id === note.id) {
                card.classList.add('selected');
            }
            
            const lowerType = note.type.toLowerCase();
            const tagClass = ['feature', 'announcement', 'breaking', 'issue', 'change'].includes(lowerType) ? lowerType : 'default';
            
            card.innerHTML = `
                <div class="card-top">
                    <span class="type-tag ${tagClass}">${note.type}</span>
                    <span class="card-date">${note.date}</span>
                </div>
                <div class="card-body">
                    ${note.html}
                </div>
                <div class="select-indicator">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
                    </svg>
                    <span>Draft Tweet</span>
                </div>
            `;
            
            card.addEventListener('click', (e) => {
                // Ignore clicks on anchor links inside the card body
                if (e.target.tagName === 'A') {
                    return;
                }
                selectNote(note);
            });
            
            dateGroupDiv.appendChild(card);
        });
        
        DOM.notesContainer.appendChild(dateGroupDiv);
    });
}

// --- Tweet Composer Selection & Generation ---
function selectNote(note) {
    appState.selectedNote = note;
    
    // Highlight the selected card in feed
    const cards = document.querySelectorAll('.update-card');
    cards.forEach(card => card.classList.remove('selected'));
    
    // Find card with matching date and type
    const feedCards = DOM.notesContainer.querySelectorAll('.update-card');
    feedCards.forEach((c) => {
        const typeTagText = c.querySelector('.type-tag').innerText;
        const dateText = c.querySelector('.card-date').innerText;
        // Verify match
        if (note.type === typeTagText && note.date === dateText) {
            c.classList.add('selected');
        }
    });

    // Populate composer
    generateTweetText(note);
    enableComposerActions();
    
    // Update badge/indicator on mobile trigger
    DOM.composerBadge.style.display = 'flex';
    DOM.composerBadge.innerText = '1';

    // Highlight mobile floating button
    DOM.mobileComposerTrigger.classList.add('pulse');
    setTimeout(() => DOM.mobileComposerTrigger.classList.remove('pulse'), 1000);
}

function generateTweetText(note) {
    const includeDate = DOM.optDate.checked;
    const includeType = DOM.optType.checked;
    const includeLink = DOM.optLink.checked;
    const includeHashtags = DOM.optHashtags.checked;

    let emoji = emojiMap[note.type] || '📝';
    let typeStr = note.type;
    
    let tweet = '';

    // Title / Header
    if (includeType && includeDate) {
        tweet += `${emoji} BigQuery ${typeStr} (${note.date}):\n\n`;
    } else if (includeType) {
        tweet += `${emoji} BigQuery ${typeStr}:\n\n`;
    } else if (includeDate) {
        tweet += `BigQuery Update (${note.date}):\n\n`;
    }

    // Body
    tweet += note.text;

    // Link
    if (includeLink && note.link) {
        tweet += `\n\nRead details: ${note.link}`;
    }

    // Hashtags
    if (includeHashtags) {
        tweet += `\n\n#BigQuery #GoogleCloud #GCP`;
    }

    DOM.tweetTextarea.value = tweet;
    updateCharacterCount();
}

function updateCharacterCount() {
    const text = DOM.tweetTextarea.value;
    const count = text.length;
    
    DOM.charCount.innerText = `${count} / 280`;

    // Calculate ring percentage (max 280)
    const circle = DOM.charProgress;
    const radius = circle.r.baseVal.value;
    const circumference = radius * 2 * Math.PI;
    
    circle.style.strokeDasharray = `${circumference} ${circumference}`;
    
    const percentage = Math.min((count / 280) * 100, 100);
    const offset = circumference - (percentage / 100) * circumference;
    circle.style.strokeDashoffset = offset;

    // Style and validate
    const counterContainer = document.querySelector('.tweet-char-counter');
    
    if (count > 280) {
        counterContainer.classList.add('error');
        counterContainer.classList.remove('warning');
        circle.style.stroke = '#ef4444';
        DOM.tweetBtn.disabled = true;
    } else if (count > 250) {
        counterContainer.classList.add('warning');
        counterContainer.classList.remove('error');
        circle.style.stroke = '#f59e0b';
        DOM.tweetBtn.disabled = false;
    } else {
        counterContainer.classList.remove('warning', 'error');
        circle.style.stroke = '#3b82f6';
        DOM.tweetBtn.disabled = count === 0;
    }
}

function enableComposerActions() {
    const hasText = DOM.tweetTextarea.value.trim().length > 0;
    const count = DOM.tweetTextarea.value.length;
    
    DOM.copyBtn.disabled = !hasText;
    DOM.tweetBtn.disabled = !hasText || count > 280;
}
