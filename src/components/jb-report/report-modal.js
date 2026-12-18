// Standalone report modal wired to JumpBlocks Supabase API (POST /reports).
// Submitted reports appear immediately in /admin -> Reports.

import {requestDashApi} from '../../lib/dash-api.js';
import {isRussian} from '../jb-coming-soon/coming-soon.js';

const STYLE_ID = 'jb-report-styles';
const BACKDROP_ID = 'jb-report-backdrop';

const ensureStyles = () => {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
#${BACKDROP_ID} {
    position: fixed;
    inset: 0;
    z-index: 100001;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    background: rgba(8, 37, 21, 0.56);
    font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
}
.jb-rep-card {
    width: 100%;
    max-width: 440px;
    border-radius: 14px;
    overflow: hidden;
    background: var(--ui-modal-background, #ffffff);
    color: var(--ui-modal-foreground, #1c241e);
    border: 2px solid var(--ui-black-transparent, rgba(0, 0, 0, 0.16));
    box-shadow: 0 20px 52px rgba(8, 37, 21, 0.36);
}
.jb-rep-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    background: #357e46;
    color: #ffffff;
    font-weight: 700;
    font-size: 15px;
    border-bottom: 3px solid #a9de6b;
}
.jb-rep-close {
    width: 28px;
    height: 28px;
    border: none;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.2);
    color: #ffffff;
    font-size: 18px;
    cursor: pointer;
}
.jb-rep-close:hover { background: rgba(255, 255, 255, 0.34); }
.jb-rep-body {
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 12px;
}
.jb-rep-label {
    font-size: 13px;
    font-weight: 700;
    margin-bottom: 4px;
    display: block;
}
.jb-rep-select,
.jb-rep-textarea {
    width: 100%;
    box-sizing: border-box;
    border-radius: 8px;
    border: 1.5px solid var(--ui-black-transparent, rgba(0, 0, 0, 0.18));
    background: var(--input-background, #ffffff);
    color: var(--text-primary, #1c241e);
    padding: 9px 10px;
    font-family: inherit;
    font-size: 14px;
    outline: none;
}
.jb-rep-select:focus,
.jb-rep-textarea:focus {
    border-color: #469146;
}
.jb-rep-textarea {
    min-height: 92px;
    resize: vertical;
}
.jb-rep-status {
    font-size: 13px;
    font-weight: 600;
    min-height: 18px;
}
.jb-rep-status-err { color: #d92d20; }
.jb-rep-status-ok { color: #469146; }
.jb-rep-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 4px;
}
.jb-rep-btn {
    padding: 9px 16px;
    border-radius: 8px;
    border: 1.5px solid var(--ui-black-transparent, rgba(0, 0, 0, 0.18));
    background: var(--ui-secondary, #f1f5f1);
    color: var(--text-primary, #1c241e);
    font-family: inherit;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
}
.jb-rep-btn-primary {
    background: #357e46;
    border-color: #357e46;
    color: #ffffff;
}
.jb-rep-btn-primary:hover:not(:disabled) { background: #2e703f; }
.jb-rep-btn:disabled { opacity: 0.6; cursor: not-allowed; }
`;
    document.head.appendChild(style);
};

let activeCleanup = null;

const closeReportModal = () => {
    if (activeCleanup) activeCleanup();
};

const openReportModal = ({targetType, targetId, targetName}) => {
    if (typeof document === 'undefined') return;
    ensureStyles();
    closeReportModal();

    const ru = isRussian();
    const prevFocus = document.activeElement;
    const backdrop = document.createElement('div');
    backdrop.id = BACKDROP_ID;
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    const card = document.createElement('div');
    card.className = 'jb-rep-card';

    const head = document.createElement('div');
    head.className = 'jb-rep-head';
    const title = document.createElement('span');
    title.textContent = ru ? 'Пожаловаться' : 'Report content';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'jb-rep-close';
    closeBtn.textContent = '×';
    closeBtn.setAttribute('aria-label', ru ? 'Закрыть' : 'Close');
    head.appendChild(title);
    head.appendChild(closeBtn);

    const form = document.createElement('form');
    form.className = 'jb-rep-body';

    if (targetName) {
        const sub = document.createElement('div');
        sub.style.fontSize = '13px';
        sub.style.opacity = '0.8';
        sub.textContent = `${ru ? 'Объект:' : 'Target:'} ${targetName} (#${targetId})`;
        form.appendChild(sub);
    }

    const catWrap = document.createElement('div');
    const catLabel = document.createElement('label');
    catLabel.className = 'jb-rep-label';
    catLabel.textContent = ru ? 'Причина' : 'Reason';
    const select = document.createElement('select');
    select.className = 'jb-rep-select';
    const reasons = ru ? [
        'Спам или реклама',
        'Оскорбления или травля',
        'Неприемлемый контент',
        'Плагиат без указания автора',
        'Другое'
    ] : [
        'Spam or advertising',
        'Harassment or hate speech',
        'Inappropriate content',
        'Copied without credit',
        'Other'
    ];
    reasons.forEach(r => {
        const opt = document.createElement('option');
        opt.value = r;
        opt.textContent = r;
        select.appendChild(opt);
    });
    catWrap.appendChild(catLabel);
    catWrap.appendChild(select);
    form.appendChild(catWrap);

    const detailWrap = document.createElement('div');
    const detailLabel = document.createElement('label');
    detailLabel.className = 'jb-rep-label';
    detailLabel.textContent = ru ? 'Комментарий (необязательно)' : 'Details (optional)';
    const textarea = document.createElement('textarea');
    textarea.className = 'jb-rep-textarea';
    textarea.maxLength = 420;
    textarea.placeholder = ru ? 'Опиши нарушение подробнее…' : 'Describe what is wrong…';
    detailWrap.appendChild(detailLabel);
    detailWrap.appendChild(textarea);
    form.appendChild(detailWrap);

    const statusEl = document.createElement('div');
    statusEl.className = 'jb-rep-status';
    form.appendChild(statusEl);

    const actions = document.createElement('div');
    actions.className = 'jb-rep-actions';
    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'jb-rep-btn';
    cancelBtn.textContent = ru ? 'Отмена' : 'Cancel';
    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className = 'jb-rep-btn jb-rep-btn-primary';
    submitBtn.textContent = ru ? 'Отправить жалобу' : 'Submit report';
    actions.appendChild(cancelBtn);
    actions.appendChild(submitBtn);
    form.appendChild(actions);

    card.appendChild(head);
    card.appendChild(form);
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
    cancelBtn.addEventListener('click', cleanup);
    window.addEventListener('keydown', onKeyDown);

    form.addEventListener('submit', async e => {
        e.preventDefault();
        const details = textarea.value.trim();
        const reason = details ? `${select.value}: ${details}`.slice(0, 500) : select.value;
        submitBtn.disabled = true;
        statusEl.className = 'jb-rep-status';
        statusEl.textContent = ru ? 'Отправка…' : 'Sending…';
        try {
            const res = await requestDashApi('/reports', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({
                    targetType,
                    targetId: Number(targetId),
                    reason
                })
            });
            let data = null;
            try { data = await res.json(); } catch (_) {}
            if (res.status === 401) {
                statusEl.className = 'jb-rep-status jb-rep-status-err';
                statusEl.textContent = ru ? 'Войди в аккаунт, чтобы отправить жалобу.' : 'Please log in to submit a report.';
                submitBtn.disabled = false;
                return;
            }
            if (!res.ok || !data?.ok) {
                throw new Error(data?.error || `HTTP ${res.status}`);
            }
            statusEl.className = 'jb-rep-status jb-rep-status-ok';
            statusEl.textContent = ru ? '✓ Жалоба отправлена модераторам. Спасибо!' : '✓ Report sent to moderators. Thank you!';
            setTimeout(cleanup, 1200);
        } catch (err) {
            statusEl.className = 'jb-rep-status jb-rep-status-err';
            statusEl.textContent = `${ru ? 'Ошибка:' : 'Error:'} ${err.message || err}`;
            submitBtn.disabled = false;
        }
    });

    document.body.appendChild(backdrop);
    select.focus();
};

export {
    openReportModal,
    closeReportModal
};
export default openReportModal;
