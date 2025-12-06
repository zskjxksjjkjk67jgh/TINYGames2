// Smooth scrolling for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Hamburger menu toggle
const hamburger = document.querySelector('.hamburger');
const navLinks = document.querySelector('.nav-links');

if (hamburger) {
    hamburger.addEventListener('click', () => {
        navLinks.style.display = navLinks.style.display === 'flex' ? 'none' : 'flex';
        hamburger.classList.toggle('active');
    });
}

// Add scroll animation to elements
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -100px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

// Observe elements for animation
document.querySelectorAll('.number-card, .game-card, .blog-post, .community-card').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(el);
});

// Add sticky navbar background on scroll
window.addEventListener('scroll', () => {
    const navbar = document.querySelector('.navbar');
    if (window.scrollY > 50) {
        navbar.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.5)';
    } else {
        navbar.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.3)';
    }
});

// Close mobile menu when link is clicked
if (navLinks) {
    navLinks.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            navLinks.style.display = 'none';
            if (hamburger) {
                hamburger.classList.remove('active');
            }
        });
    });
}

// Add loading animation
window.addEventListener('load', () => {
    document.body.style.opacity = '1';
});

// Parallax effect for hero section
window.addEventListener('scroll', () => {
    const hero = document.querySelector('.hero');
    if (hero) {
        const scrollPosition = window.scrollY;
        hero.style.backgroundPosition = `center ${scrollPosition * 0.5}px`;
    }
});

// --- Fetch Pet Simulator Z game data ---
async function fetchGameData(gameId) {
    try {
        const resp = await fetch(`https://games.roblox.com/v1/games?universeIds=${gameId}`);
        if (!resp.ok) throw new Error('Game fetch failed');
        const json = await resp.json();
        const game = json?.data?.[0];
        if (!game) throw new Error('Game not found');

        const iconResp = await fetch(`https://thumbnails.roblox.com/v1/games/icons?universeIds=${gameId}&size=256x256&format=png&isCircular=false`);
        let iconUrl = null;
        if (iconResp.ok) {
            const iconJson = await iconResp.json();
            iconUrl = iconJson?.data?.[0]?.imageUrl || null;
        }

        return {
            name: game.name,
            playerCount: game.playerCount,
            visits: game.visits,
            favorites: game.favoriteCount,
            iconUrl
        };
    } catch (err) {
        console.error('Error fetching game data:', err);
        return null;
    }
}

async function populateGameData() {
    const gameCard = document.querySelector('.game-card.featured[data-game-id]');
    if (!gameCard) return;

    const gameId = gameCard.getAttribute('data-game-id');
    const gameData = await fetchGameData(gameId);

    if (gameData) {
        // Update thumbnail
        const imgEl = gameCard.querySelector('.game-thumbnail');
        if (imgEl && gameData.iconUrl) {
            imgEl.src = gameData.iconUrl;
        }

        // Update player count
        const playerCountEl = gameCard.querySelector('.player-count');
        if (playerCountEl && gameData.playerCount) {
            playerCountEl.textContent = gameData.playerCount.toLocaleString();
        }

        // Update likes/favorites
        const likesEl = gameCard.querySelector('.game-likes');
        if (likesEl && gameData.favorites) {
            likesEl.textContent = gameData.favorites.toLocaleString();
        }
    }
}

// --- Roblox group metadata loader ---
async function fetchRobloxGroup(groupId) {
    try {
        const groupResp = await fetch(`https://groups.roblox.com/v1/groups/${groupId}`);
        if (!groupResp.ok) throw new Error('Group fetch failed');
        const groupData = await groupResp.json();

        const thumbResp = await fetch(`https://thumbnails.roblox.com/v1/groups?groupIds=${groupId}&size=420x240&format=png&isCircular=false`);
        let imageUrl = null;
        if (thumbResp.ok) {
            const thumbJson = await thumbResp.json();
            imageUrl = thumbJson?.data?.[0]?.imageUrl || null;
        }

        return {
            name: groupData.name,
            memberCount: groupData.memberCount,
            description: groupData.description || '',
            imageUrl
        };
    } catch (err) {
        console.error('Error fetching group:', err);
        return null;
    }
}

async function populateRobloxGroups(scope = document) {
    const cards = scope.querySelectorAll('.group-card[data-group-id]');
    if (!cards.length) return;

    // Try to load pre-fetched static JSON first to avoid CORS and speed up
    try {
        const staticResp = await fetch('./groups-data.json');
        if (staticResp.ok) {
            const json = await staticResp.json();
            const map = new Map(json.groups.map(g => [String(g.id), g]));
            for (const card of cards) {
                const id = card.getAttribute('data-group-id');
                const meta = map.get(id);
                if (!meta) continue;

                const thumbEl = card.querySelector('.group-thumb');
                if (meta.imageUrl && thumbEl) {
                    thumbEl.innerHTML = `<img src="${meta.imageUrl}" alt="${meta.name} thumbnail" style="width: 100%; height: 100%; object-fit: cover;">`;
                }
                const countEl = card.querySelector('.group-count');
                if (countEl) countEl.textContent = `${meta.memberCount.toLocaleString()} members`;
                const titleEl = card.querySelector('h3');
                if (titleEl && meta.name) titleEl.textContent = meta.name;
                const joinBtn = card.querySelector('.join-btn');
                if (joinBtn) joinBtn.href = `https://www.roblox.com/groups/${id}`;
            }
            return; // done
        }
    } catch (err) {
        // ignore and fallback to live fetch
    }

    // Fallback: live fetch per group (may hit CORS)
    for (const card of cards) {
        const id = card.getAttribute('data-group-id');
        if (!id) continue;
        const meta = await fetchRobloxGroup(id).catch(() => null);
        if (!meta) continue;

        // update thumbnail if available
        const thumbEl = card.querySelector('.group-thumb');
        if (meta.imageUrl && thumbEl) {
            thumbEl.innerHTML = `<img src="${meta.imageUrl}" alt="${meta.name} thumbnail" style="width: 100%; height: 100%; object-fit: cover;">`;
        }

        // update member count
        const countEl = card.querySelector('.group-count');
        if (countEl) countEl.textContent = `${meta.memberCount.toLocaleString()} members`;

        // update title if needed
        const titleEl = card.querySelector('h3');
        if (titleEl && meta.name) titleEl.textContent = meta.name;

        // update join link to exact group id
        const joinBtn = card.querySelector('.join-btn');
        if (joinBtn) joinBtn.href = `https://www.roblox.com/groups/${id}`;
    }
}

// Populate game and groups on initial load
window.addEventListener('DOMContentLoaded', () => {
    populateGameData();
    populateRobloxGroups(document);
});
