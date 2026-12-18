// Quick Jump (Ctrl+K / Cmd+K) command palette for JumpBlocks.
// Global navigation, theme toggle, Beta <-> Prod switch, direct #ID jump, and live Supabase search.

import getSession, {API_ORIGIN, requestDashApi} from './dash-api.js';
import {isBetaBuild, buildSwitchUrl} from './jb-beta-console.js';

const STYLE_ID = 'jb-qj-styles';
const BACKDROP_ID = 'jb-qj-backdrop';
const SITE_ORIGIN = 'https://professionalarduino-max.github.io';

const isRu = () => {
    try {
        const lang = (localStorage.getItem('tw:language') || document.documentElement.lang || navigator.language || '').toLowerCase();
        return lang.startsWith('ru');
    } catch (e) {
        return false;
    }
};

const getRoot = () => (process.env.ROOT || './');

const ensureStyles = () => {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
#${BACKDROP_ID} {
    position: fixed;
    inset: 0;
    z-index: 100000;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding: min(12vh, 96px) 16px 24px;
    background: rgba(8, 37, 21, 0.52);
    font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
}
.jb-qj-dialog {
    width: 100%;
    max-width: 580px;
    border-radius: 14px;
    overflow: hidden;
    background: var(--ui-modal-background, #ffffff);
    color: var(--ui-modal-foreground, #1c241e);
    border: 2px solid #357e46;
    box-shadow: 0 22px 60px rgba(8, 37, 21, 0.38);
    display: flex;
    flex-direction: column;
    max-height: 76vh;
}
.jb-qj-head {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px 14px;
    background: #357e46;
    border-bottom: 3px solid #a9de6b;
}
.jb-qj-badge {
    flex: 0 0 auto;
    background: #a9de6b;
    color: #082515;
    font-weight: 800;
    font-size: 11px;
    padding: 3px 7px;
    border-radius: 6px;
    letter-spacing: 0.03em;
}
.jb-qj-input {
    flex: 1 1 auto;
    min-width: 0;
    border: none;
    outline: none;
    background: transparent;
    color: #ffffff;
    font-size: 15px;
    font-weight: 600;
    font-family: inherit;
}
.jb-qj-input::placeholder {
    color: rgba(255, 255, 255, 0.78);
    font-weight: 500;
}
.jb-qj-esc {
    flex: 0 0 auto;
    border: 1px solid rgba(255, 255, 255, 0.35);
    background: rgba(255, 255, 255, 0.14);
    color: #ffffff;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 700;
    padding: 3px 7px;
    cursor: pointer;
    font-family: inherit;
}
.jb-qj-list {
    overflow-y: auto;
    padding: 8px;
    flex: 1 1 auto;
}
.jb-qj-group {
    font-size: 11px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    opacity: 0.62;
    padding: 8px 10px 4px;
}
.jb-qj-item {
    width: 100%;
    border: none;
    background: transparent;
    color: inherit;
    font-family: inherit;
    text-align: left;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 10px;
    border-radius: 9px;
    cursor: pointer;
    font-size: 14px;
}
.jb-qj-item[aria-selected="true"] {
    background: rgba(70, 145, 70, 0.2);
    outline: 1.5px solid #469146;
}
.jb-qj-icon {
    width: 28px;
    height: 28px;
    border-radius: 7px;
    background: rgba(70, 145, 70, 0.16);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    font-weight: 800;
    flex: 0 0 28px;
    overflow: hidden;
}
.jb-qj-icon img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
}
.jb-qj-main {
    flex: 1 1 auto;
    min-width: 0;
}
.jb-qj-title {
    font-weight: 700;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.jb-qj-sub {
    font-size: 12px;
    opacity: 0.7;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.jb-qj-hint {
    font-size: 11px;
    font-weight: 700;
    opacity: 0.6;
    flex: 0 0 auto;
}
.jb-qj-empty {
    text-align: center;
    padding: 26px 12px;
    opacity: 0.7;
    font-size: 13px;
}
.jb-qj-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 14px;
    border-top: 1px solid var(--ui-black-transparent, rgba(0, 0, 0, 0.12));
    font-size: 11px;
    opacity: 0.75;
    flex-wrap: wrap;
}
.jb-qj-foot kbd {
    display: inline-block;
    padding: 1px 5px;
    border-radius: 4px;
    border: 1px solid currentColor;
    font-family: inherit;
    font-size: 10px;
    font-weight: 700;
    margin: 0 2px;
}
`;
    document.head.appendChild(style);
};

let activeClose = null;
let cachedSession = null;
let sessionLoaded = false;

const loadSessionOnce = async () => {
    if (sessionLoaded) return cachedSession;
    sessionLoaded = true;
    cachedSession = await getSession().catch(() => ({}));
    return cachedSession;
};

const toggleTheme = () => {
    try {
        const raw = localStorage.getItem('jb:theme');
        let parsed = {};
        if (raw && raw.startsWith('{')) parsed = JSON.parse(raw);
        const currentDark = parsed.gui === 'dark' ||
            (!parsed.gui && document.documentElement.style.getPropertyValue('--color-scheme').trim() === 'dark');
        parsed.gui = currentDark ? 'light' : 'dark';
        localStorage.setItem('jb:theme', JSON.stringify(parsed));
    } catch (e) {
        // ignore
    }
    window.location.reload();
};

const navigate = (url, newTab) => {
    if (newTab) {
        window.open(url, '_blank', 'noreferrer');
    } else {
        window.location.href = url;
    }
};

const getStaticItems = (ru, session) => {
    const root = getRoot();
    const beta = isBetaBuild();
    const navGroup = ru ? 'Навигация' : 'Navigation';
    const toolsGroup = ru ? 'Экосистема JumpBlocks' : 'JumpBlocks Tools';
    const actGroup = ru ? 'Действия' : 'Actions';

    const items = [
        {group: navGroup, icon: '🏠', title: ru ? 'Главная' : 'Home', sub: 'JumpBlocks', keywords: 'home main главная', url: root},
        {group: navGroup, icon: '⚡', title: ru ? 'Открыть редактор' : 'Open Editor', sub: ru ? 'Создать проект' : 'Create a project', keywords: 'editor create new редактор создать', url: `${root}editor`},
        {group: navGroup, icon: '📁', title: ru ? 'Мои работы' : 'My Stuff', sub: ru ? 'Проекты и студии' : 'Projects & studios', keywords: 'mystuff projects мои работы проекты', url: `${root}mystuff`},
        {group: navGroup, icon: '✉️', title: ru ? 'Сообщения' : 'Messages', sub: ru ? 'Уведомления' : 'Notifications', keywords: 'messages inbox сообщения уведомления', url: `${root}messages`},
        {group: navGroup, icon: '🧩', title: ru ? 'Аддоны' : 'Addons', sub: ru ? 'Настройки расширений редактора' : 'Editor addon settings', keywords: 'addons settings аддоны настройки', url: `${root}addons`}
    ];

    if (session?.id) {
        items.push({
            group: navGroup,
            icon: '👤',
            title: ru ? `Мой профиль (${session.username})` : `My Profile (${session.username})`,
            sub: `user#${session.id}`,
            keywords: `profile user ${session.username} профиль`,
            url: `${root}user#${session.id}`
        });
        items.push({
            group: navGroup,
            icon: '⚙️',
            title: ru ? 'Настройки аккаунта' : 'Account Settings',
            sub: ru ? 'Пароль и безопасность' : 'Password & security',
            keywords: 'account password settings аккаунт пароль',
            url: `${root}account-settings`
        });
        if (session.isOwner || session.role === 'dashteam' || session.role === 'dt-moderator') {
            items.push({
                group: navGroup,
                icon: '🛡️',
                title: ru ? 'Админ-панель' : 'Admin Panel',
                sub: ru ? 'Модерация, жалобы, пользователи' : 'Moderation, reports, users',
                keywords: 'admin mod reports админка жалобы модерация',
                url: `${root}admin`
            });
        }
    } else {
        items.push({group: navGroup, icon: '🔑', title: ru ? 'Войти' : 'Log in', sub: 'JumpBlocks', keywords: 'login sign in вход войти', url: `${root}login`});
        items.push({group: navGroup, icon: '✨', title: ru ? 'Регистрация' : 'Join JumpBlocks', sub: ru ? 'Создать аккаунт' : 'Create an account', keywords: 'register signup join регистрация', url: `${root}register`});
    }

    items.push(
        {group: toolsGroup, icon: '🧱', title: ru ? 'Галерея расширений' : 'Extensions Gallery', sub: '/extensions/', keywords: 'extensions gallery расширения галерея jump api', url: `${SITE_ORIGIN}/extensions/`, external: true},
        {group: toolsGroup, icon: '📦', title: 'JumpBlocks Packager', sub: ru ? 'Собрать в HTML / ZIP / EXE' : 'Package to HTML / ZIP / EXE', keywords: 'packager export html exe упаковщик пекейджер', url: `${SITE_ORIGIN}/packager/`, external: true},
        {group: toolsGroup, icon: '📂', title: 'JumpBlocks Unpackager', sub: ru ? 'Распаковать HTML / ZIP' : 'Extract HTML / ZIP back to project', keywords: 'unpackager extract распаковщик анпекейджер', url: `${SITE_ORIGIN}/unpackager/`, external: true},
        {group: toolsGroup, icon: '📖', title: ru ? 'Документация' : 'Documentation', sub: '/docs/', keywords: 'docs help documentation справка документация', url: `${SITE_ORIGIN}/docs/`, external: true},
        {group: toolsGroup, icon: '💻', title: 'JumpBlocks Desktop / PWA', sub: ru ? 'Установить как приложение' : 'Install as an app', keywords: 'desktop pwa app скачать приложение', url: `${root}desktop`},
        {group: toolsGroup, icon: '💚', title: ru ? 'Поддержка и авторы' : 'Credits', sub: './credits', keywords: 'credits authors about авторы поддержка', url: `${root}credits`},
        {group: toolsGroup, icon: '🐛', title: ru ? 'Сообщить о баге (GitHub)' : 'Report a bug (GitHub)', sub: 'GitHub Issues', keywords: 'bug issue github report баг', url: 'https://github.com/professionalarduino-max/scratch-gui/issues', external: true}
    );

    items.push(
        {group: actGroup, icon: '🌓', title: ru ? 'Переключить тему (Светлая / Тёмная)' : 'Toggle theme (Light / Dark)', sub: ru ? 'Сохранится в браузере' : 'Saved in browser', keywords: 'theme dark light тема тёмная светлая', action: toggleTheme},
        {
            group: actGroup,
            icon: beta ? '🚀' : '🧪',
            title: beta ?
                (ru ? 'Перейти на основную версию (Prod)' : 'Switch to Production (/)') :
                (ru ? 'Перейти на бета-версию (/scratch-gui/)' : 'Switch to Beta (/scratch-gui/)'),
            sub: beta ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}/scratch-gui/`,
            keywords: 'beta prod channel версия бета прод',
            url: buildSwitchUrl(beta ? 'prod' : 'beta')
        }
    );

    return items;
};

const closeQuickJump = () => {
    if (activeClose) activeClose();
};

const openQuickJump = () => {
    if (typeof document === 'undefined') return;
    if (activeClose) {
        activeClose();
        return;
    }
    ensureStyles();

    const ru = isRu();
    const prevFocus = document.activeElement;
    const backdrop = document.createElement('div');
    backdrop.id = BACKDROP_ID;
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Quick Jump');

    const dialog = document.createElement('div');
    dialog.className = 'jb-qj-dialog';

    const head = document.createElement('div');
    head.className = 'jb-qj-head';

    const badge = document.createElement('span');
    badge.className = 'jb-qj-badge';
    badge.textContent = 'JUMP';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'jb-qj-input';
    input.placeholder = ru ?
        'Куда перейти? Страница, #id, проект, студия или ник…' :
        'Jump to a page, #id, project, studio, or username…';
    input.autocomplete = 'off';
    input.spellcheck = false;

    const escBtn = document.createElement('button');
    escBtn.type = 'button';
    escBtn.className = 'jb-qj-esc';
    escBtn.textContent = 'ESC';

    head.appendChild(badge);
    head.appendChild(input);
    head.appendChild(escBtn);

    const listEl = document.createElement('div');
    listEl.className = 'jb-qj-list';

    const foot = document.createElement('div');
    foot.className = 'jb-qj-foot';
    foot.innerHTML = ru ?
        '<span><kbd>↑</kbd><kbd>↓</kbd> выбор · <kbd>Enter</kbd> открыть · <kbd>Ctrl+Enter</kbd> в новой вкладке</span><span>Quick Jump</span>' :
        '<span><kbd>↑</kbd><kbd>↓</kbd> move · <kbd>Enter</kbd> open · <kbd>Ctrl+Enter</kbd> new tab</span><span>Quick Jump</span>';

    dialog.appendChild(head);
    dialog.appendChild(listEl);
    dialog.appendChild(foot);
    backdrop.appendChild(dialog);
    document.body.appendChild(backdrop);

    let session = cachedSession;
    let remoteItems = [];
    let searching = false;
    let visibleItems = [];
    let selectedIndex = 0;
    let debounceTimer = null;
    let searchSeq = 0;

    const cleanup = () => {
        if (debounceTimer) clearTimeout(debounceTimer);
        searchSeq++;
        window.removeEventListener('keydown', onKeyDown, true);
        if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
        activeClose = null;
        if (prevFocus && typeof prevFocus.focus === 'function') {
            try { prevFocus.focus(); } catch (e) {}
        }
    };
    activeClose = cleanup;

    const runItem = (item, newTab) => {
        if (!item) return;
        cleanup();
        if (typeof item.action === 'function') {
            item.action();
        } else if (item.url) {
            navigate(item.url, Boolean(newTab || item.external));
        }
    };

    const renderList = () => {
        const rawQ = input.value.trim();
        const q = rawQ.toLowerCase();
        const root = getRoot();
        const base = getStaticItems(ru, session);

        const matched = q ? base.filter(it => (
            it.title.toLowerCase().includes(q) ||
            (it.sub || '').toLowerCase().includes(q) ||
            (it.keywords || '').toLowerCase().includes(q)
        )) : base;

        const dynamic = [];
        const idMatch = rawQ.match(/^#?(\d{1,10})$/);
        if (idMatch) {
            const id = idMatch[1];
            const idGroup = ru ? `Быстрый переход #${id}` : `Direct Jump #${id}`;
            dynamic.push(
                {group: idGroup, icon: '🎮', title: ru ? `Открыть проект #${id}` : `Open project #${id}`, sub: `./#${id}`, url: `${root}#${id}`},
                {group: idGroup, icon: '👤', title: ru ? `Открыть профиль #${id}` : `Open user #${id}`, sub: `./user#${id}`, url: `${root}user#${id}`},
                {group: idGroup, icon: '📚', title: ru ? `Открыть студию #${id}` : `Open studio #${id}`, sub: `./studio#${id}`, url: `${root}studio#${id}`}
            );
        }

        const combined = [...dynamic, ...remoteItems, ...matched];

        if (rawQ.length >= 1) {
            const sGroup = ru ? 'Поиск по сайту' : 'Site Search';
            combined.push(
                {group: sGroup, icon: '🔎', title: ru ? `Искать «${rawQ}» в проектах` : `Search projects for "${rawQ}"`, sub: './search?type=projects', url: `${root}search?q=${encodeURIComponent(rawQ)}&type=projects`},
                {group: sGroup, icon: '🔎', title: ru ? `Искать «${rawQ}» в студиях` : `Search studios for "${rawQ}"`, sub: './search?type=studios', url: `${root}search?q=${encodeURIComponent(rawQ)}&type=studios`}
            );
        }

        visibleItems = combined;
        if (selectedIndex >= visibleItems.length) selectedIndex = Math.max(0, visibleItems.length - 1);

        listEl.innerHTML = '';
        if (visibleItems.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'jb-qj-empty';
            empty.textContent = searching ? (ru ? 'Поиск…' : 'Searching…') : (ru ? 'Ничего не найдено.' : 'No results.');
            listEl.appendChild(empty);
            return;
        }

        let lastGroup = '';
        visibleItems.forEach((item, idx) => {
            if (item.group !== lastGroup) {
                lastGroup = item.group;
                const gEl = document.createElement('div');
                gEl.className = 'jb-qj-group';
                gEl.textContent = item.group;
                listEl.appendChild(gEl);
            }
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'jb-qj-item';
            btn.setAttribute('aria-selected', idx === selectedIndex ? 'true' : 'false');

            const iconWrap = document.createElement('span');
            iconWrap.className = 'jb-qj-icon';
            if (item.thumb) {
                const img = document.createElement('img');
                img.src = item.thumb;
                img.alt = '';
                img.onerror = () => { iconWrap.textContent = item.icon || '•'; };
                iconWrap.appendChild(img);
            } else {
                iconWrap.textContent = item.icon || '•';
            }

            const main = document.createElement('span');
            main.className = 'jb-qj-main';
            const title = document.createElement('div');
            title.className = 'jb-qj-title';
            title.textContent = item.title;
            main.appendChild(title);
            if (item.sub) {
                const sub = document.createElement('div');
                sub.className = 'jb-qj-sub';
                sub.textContent = item.sub;
                main.appendChild(sub);
            }

            btn.appendChild(iconWrap);
            btn.appendChild(main);

            if (item.hint || item.external) {
                const hint = document.createElement('span');
                hint.className = 'jb-qj-hint';
                hint.textContent = item.hint || '↗';
                btn.appendChild(hint);
            }

            btn.addEventListener('mouseenter', () => {
                if (selectedIndex !== idx) {
                    selectedIndex = idx;
                    updateSelection();
                }
            });
            btn.addEventListener('click', e => runItem(item, e.ctrlKey || e.metaKey));
            listEl.appendChild(btn);
        });
    };

    const updateSelection = () => {
        const nodes = listEl.querySelectorAll('.jb-qj-item');
        nodes.forEach((n, i) => {
            const sel = i === selectedIndex;
            n.setAttribute('aria-selected', sel ? 'true' : 'false');
            if (sel) n.scrollIntoView({block: 'nearest'});
        });
    };

    const triggerSearch = () => {
        const rawQ = input.value.trim();
        if (debounceTimer) clearTimeout(debounceTimer);
        searchSeq++;
        const mySeq = searchSeq;
        if (rawQ.length < 2) {
            remoteItems = [];
            searching = false;
            renderList();
            return;
        }
        searching = true;
        debounceTimer = setTimeout(async () => {
            const root = getRoot();
            const found = [];
            const tasks = [
                requestDashApi(`/search/projects?q=${encodeURIComponent(rawQ)}&limit=4`)
                    .then(r => (r.ok ? r.json() : null))
                    .then(d => {
                        if (d?.ok && Array.isArray(d.results)) {
                            d.results.forEach(p => {
                                found.push({
                                    group: ru ? 'Проекты' : 'Projects',
                                    icon: '🎮',
                                    thumb: p.thumbnailId ? `${API_ORIGIN}/projects/thumbnails/${p.thumbnailId}` : '',
                                    title: p.name || `Project #${p.id}`,
                                    sub: p.author?.username ? `${ru ? 'от' : 'by'} ${p.author.username}` : `#${p.id}`,
                                    hint: `#${p.id}`,
                                    url: `${root}#${p.id}`
                                });
                            });
                        }
                    })
                    .catch(() => {}),
                requestDashApi(`/search/studios?q=${encodeURIComponent(rawQ)}&limit=2`)
                    .then(r => (r.ok ? r.json() : null))
                    .then(d => {
                        if (d?.ok && Array.isArray(d.results)) {
                            d.results.forEach(s => {
                                found.push({
                                    group: ru ? 'Студии' : 'Studios',
                                    icon: '📚',
                                    thumb: s.thumbnailId ? `${API_ORIGIN}/studios/thumbnails/${s.thumbnailId}` : '',
                                    title: s.name || `Studio #${s.id}`,
                                    sub: s.owner?.username ? `${ru ? 'владелец' : 'by'} ${s.owner.username}` : `#${s.id}`,
                                    hint: `#${s.id}`,
                                    url: `${root}studio#${s.id}`
                                });
                            });
                        }
                    })
                    .catch(() => {})
            ];

            if (/^[a-zA-Z0-9_-]{2,24}$/.test(rawQ)) {
                tasks.push(
                    requestDashApi(`/users/profiles/${encodeURIComponent(rawQ)}`)
                        .then(r => (r.ok ? r.json() : null))
                        .then(d => {
                            if (d?.ok && d.user) {
                                const u = d.user;
                                found.unshift({
                                    group: ru ? 'Пользователь' : 'User',
                                    icon: '👤',
                                    thumb: u.profile?.avatarId ? `${API_ORIGIN}/users/avatars/${u.profile.avatarId}` : '',
                                    title: u.username,
                                    sub: `${ru ? 'Профиль' : 'Profile'} #${u.id}`,
                                    hint: `@${u.username}`,
                                    url: `${root}user#${u.id}`
                                });
                            }
                        })
                        .catch(() => {})
                );
            }

            await Promise.all(tasks);
            if (mySeq !== searchSeq || !activeClose) return;
            remoteItems = found;
            searching = false;
            selectedIndex = 0;
            renderList();
        }, 250);
    };

    const onKeyDown = e => {
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            cleanup();
            return;
        }
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (visibleItems.length) {
                selectedIndex = (selectedIndex + 1) % visibleItems.length;
                updateSelection();
            }
            return;
        }
        if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (visibleItems.length) {
                selectedIndex = (selectedIndex - 1 + visibleItems.length) % visibleItems.length;
                updateSelection();
            }
            return;
        }
        if (e.key === 'Enter') {
            e.preventDefault();
            runItem(visibleItems[selectedIndex], e.ctrlKey || e.metaKey);
        }
    };

    backdrop.addEventListener('click', e => {
        if (e.target === backdrop) cleanup();
    });
    escBtn.addEventListener('click', cleanup);
    input.addEventListener('input', () => {
        selectedIndex = 0;
        renderList();
        triggerSearch();
    });
    window.addEventListener('keydown', onKeyDown, true);

    renderList();
    input.focus();

    loadSessionOnce().then(s => {
        session = s;
        if (activeClose) renderList();
    });
};

const initQuickJump = () => {
    if (typeof window === 'undefined' || window.__jbQuickJumpReady) return;
    window.__jbQuickJumpReady = true;
    window.openQuickJump = openQuickJump;

    // Disable Ctrl+K hotkey inside embedded iframes to avoid hijacking games
    const path = (window.location.pathname || '').toLowerCase();
    const isEmbed = path.endsWith('/embed') || path.endsWith('/embed.html');
    if (isEmbed) return;

    window.addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K' || e.code === 'KeyK')) {
            e.preventDefault();
            openQuickJump();
        }
    });
};

export {
    initQuickJump,
    openQuickJump,
    closeQuickJump
};
export default initQuickJump;
