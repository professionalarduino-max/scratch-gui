// Lightweight standalone "In Development" modal for JumpBlocks.
// Works on every page (editor, home, login, admin, etc.) without extra Redux wiring.

const STYLE_ID = 'jb-coming-soon-styles';
const BACKDROP_ID = 'jb-coming-soon-backdrop';

const isRussian = () => {
    try {
        const stored = localStorage.getItem('tw:language') || '';
        const lang = (stored || document.documentElement.lang || navigator.language || '').toLowerCase();
        return lang.startsWith('ru');
    } catch (e) {
        return false;
    }
};

const ensureStyles = () => {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
#${BACKDROP_ID} {
    position: fixed;
    inset: 0;
    z-index: 99999;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    background: rgba(8, 37, 21, 0.55);
    font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
    animation: jbCsFade 0.14s ease-out;
}
.jb-cs-card {
    width: 100%;
    max-width: 420px;
    border-radius: 16px;
    overflow: hidden;
    background: var(--ui-modal-background, #ffffff);
    color: var(--ui-modal-foreground, #2b3440);
    border: 2px solid var(--ui-black-transparent, rgba(255, 255, 255, 0.25));
    box-shadow: 0 18px 48px rgba(8, 37, 21, 0.35);
    animation: jbCsPop 0.16s ease-out;
}
.jb-cs-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    background: #357e46;
    border-bottom: 3px solid #a9de6b;
    color: #ffffff;
    font-weight: 700;
    font-size: 15px;
}
.jb-cs-header-left {
    display: flex;
    align-items: center;
    gap: 8px;
}
.jb-cs-header-left img {
    width: 24px;
    height: 24px;
    object-fit: contain;
}
.jb-cs-close {
    width: 28px;
    height: 28px;
    border: none;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.2);
    color: #ffffff;
    font-size: 18px;
    line-height: 1;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
}
.jb-cs-close:hover {
    background: rgba(255, 255, 255, 0.35);
}
.jb-cs-body {
    padding: 24px 22px 22px;
    text-align: center;
}
.jb-cs-badge {
    display: inline-block;
    padding: 4px 12px;
    border-radius: 999px;
    background: #e9f6dc;
    color: #1f4d28;
    border: 1.5px solid #a9de6b;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.2px;
    margin-bottom: 12px;
}
.jb-cs-title {
    margin: 0 0 8px;
    font-size: 20px;
    font-weight: 700;
    color: inherit;
}
.jb-cs-desc {
    margin: 0 0 20px;
    font-size: 14px;
    line-height: 1.5;
    opacity: 0.85;
    white-space: pre-line;
}
.jb-cs-ok {
    padding: 10px 28px;
    border: none;
    border-radius: 10px;
    background: #357e46;
    color: #ffffff;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    box-shadow: 0 3px 0 #265c34;
    transition: background 0.12s ease, transform 0.08s ease;
}
.jb-cs-ok:hover {
    background: #2e703f;
}
.jb-cs-ok:active {
    transform: translateY(1px);
    box-shadow: 0 2px 0 #265c34;
}
@keyframes jbCsFade {
    from { opacity: 0; }
    to { opacity: 1; }
}
@keyframes jbCsPop {
    from { opacity: 0; transform: scale(0.95); }
    to { opacity: 1; transform: scale(1); }
}
`;
    document.head.appendChild(style);
};

let activeCleanup = null;

const closeComingSoon = () => {
    if (activeCleanup) {
        activeCleanup();
        return;
    }
    const existing = document.getElementById(BACKDROP_ID);
    if (existing) existing.remove();
};

const openComingSoon = (title, description, badgeText) => {
    if (typeof document === 'undefined') return;
    ensureStyles();
    closeComingSoon();

    const ru = isRussian();
    const prevFocus = document.activeElement;
    const resolvedTitle = title || (ru ? 'Раздел в разработке' : 'Coming Soon');
    const resolvedDesc = description || (
        ru ?
            'Этот раздел пока разрабатывается и скоро появится в JumpBlocks!' :
            'This feature is currently in development and will be available in JumpBlocks soon!'
    );

    const backdrop = document.createElement('div');
    backdrop.id = BACKDROP_ID;
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    const card = document.createElement('div');
    card.className = 'jb-cs-card';

    const header = document.createElement('div');
    header.className = 'jb-cs-header';

    const headerLeft = document.createElement('div');
    headerLeft.className = 'jb-cs-header-left';

    const icon = document.createElement('img');
    const root = process.env.ROOT || './';
    icon.src = `${root}images/emojis/jump.png`;
    icon.alt = 'JumpBlocks';
    icon.draggable = false;
    icon.onerror = () => {
        icon.style.display = 'none';
    };

    const brandText = document.createElement('span');
    brandText.textContent = 'JumpBlocks';

    headerLeft.appendChild(icon);
    headerLeft.appendChild(brandText);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'jb-cs-close';
    closeBtn.setAttribute('aria-label', ru ? 'Закрыть' : 'Close');
    closeBtn.textContent = '×';

    header.appendChild(headerLeft);
    header.appendChild(closeBtn);

    const body = document.createElement('div');
    body.className = 'jb-cs-body';

    const badge = document.createElement('div');
    badge.className = 'jb-cs-badge';
    badge.textContent = badgeText || (ru ? 'В разработке' : 'In development');

    const h2 = document.createElement('h2');
    h2.className = 'jb-cs-title';
    h2.textContent = resolvedTitle;

    const p = document.createElement('p');
    p.className = 'jb-cs-desc';
    p.textContent = resolvedDesc;

    const okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = 'jb-cs-ok';
    okBtn.textContent = ru ? 'Понятно' : 'OK';

    body.appendChild(badge);
    body.appendChild(h2);
    body.appendChild(p);
    body.appendChild(okBtn);

    card.appendChild(header);
    card.appendChild(body);
    backdrop.appendChild(card);

    const onKeyDown = e => {
        if (e.key === 'Escape') cleanup();
    };
    const cleanup = () => {
        window.removeEventListener('keydown', onKeyDown);
        if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
        activeCleanup = null;
        if (prevFocus && typeof prevFocus.focus === 'function') {
            try { prevFocus.focus(); } catch (e) {}
        }
    };
    activeCleanup = cleanup;

    backdrop.addEventListener('click', e => {
        if (e.target === backdrop) cleanup();
    });
    closeBtn.addEventListener('click', cleanup);
    okBtn.addEventListener('click', cleanup);
    window.addEventListener('keydown', onKeyDown);

    document.body.appendChild(backdrop);
    okBtn.focus();
};

const comingSoonHandler = (title, description) => e => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    openComingSoon(title, description);
};

export {
    openComingSoon,
    closeComingSoon,
    comingSoonHandler,
    isRussian
};
export default openComingSoon;
