// JumpBlocks Beta management & console promotion commands.
// Exposes window.jumpBeta and window.acceptBeta() on every page.
// Security: NEVER stores a GitHub PAT in source code, localStorage, or URLs.
// The PAT lives strictly in sessionStorage (cleared when the tab closes or via jumpBeta.logout()).

import getSession from './dash-api.js';

const GH_OWNER = 'professionalarduino-max';
const GUI_REPO = 'scratch-gui';
const SITE_REPO = 'professionalarduino-max.github.io';
const SITE_WORKFLOW = 'deploy.yml';
const BETA_WORKFLOW = 'main.yml';
const BETA_BRANCH = 'beta';
const PROD_BRANCH = 'develop';
const SITE_BRANCH = 'main';
const PROD_ORIGIN = 'https://professionalarduino-max.github.io';
const TOKEN_KEY = 'jb:gh_pat_session';

const isRu = () => {
    try {
        const lang = (localStorage.getItem('tw:language') || document.documentElement.lang || navigator.language || '').toLowerCase();
        return lang.startsWith('ru');
    } catch (e) {
        return false;
    }
};

const isBetaBuild = () => {
    if (process.env.JB_CHANNEL === 'beta') return true;
    const root = process.env.ROOT || '';
    if (root.includes('/scratch-gui')) return true;
    if (typeof window !== 'undefined' && window.location) {
        return window.location.pathname.startsWith('/scratch-gui');
    }
    return false;
};

const getBuildInfo = () => ({
    channel: isBetaBuild() ? 'beta' : 'prod',
    root: process.env.ROOT || '/',
    commit: process.env.JB_COMMIT || 'unknown',
    shortCommit: (process.env.JB_COMMIT || 'unknown').slice(0, 7),
    buildTime: process.env.JB_BUILD_TIME || ''
});

const getToken = () => {
    try {
        return sessionStorage.getItem(TOKEN_KEY) || '';
    } catch (e) {
        return '';
    }
};

const setToken = token => {
    try {
        if (token) sessionStorage.setItem(TOKEN_KEY, token.trim());
        else sessionStorage.removeItem(TOKEN_KEY);
    } catch (e) {
        // ignore
    }
};

const ghFetch = async (path, options = {}, tokenOverride = '') => {
    const token = tokenOverride || getToken();
    const headers = {
        Accept: 'application/vnd.github+json',
        ...(options.headers || {})
    };
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch(`https://api.github.com${path}`, {
        ...options,
        headers
    });
    const text = await res.text();
    let data = null;
    try {
        data = text ? JSON.parse(text) : null;
    } catch (e) {
        data = {message: text};
    }
    return {ok: res.ok, status: res.status, data};
};

const logTitle = msg => console.log(`%c[JumpBlocks Beta]%c ${msg}`, 'background:#357e46;color:#a9de6b;font-weight:700;padding:2px 6px;border-radius:4px;', 'font-weight:700;color:inherit;');
const logOk = msg => console.log(`%c✓ ${msg}`, 'color:#469146;font-weight:700;');
const logWarn = msg => console.warn(`[JumpBlocks Beta] ${msg}`);
const logErr = msg => console.error(`[JumpBlocks Beta] ${msg}`);

const buildSwitchUrl = target => {
    const {pathname, search, hash} = window.location;
    let rel = pathname;
    if (rel.startsWith('/scratch-gui/')) {
        rel = rel.slice('/scratch-gui/'.length);
    } else if (rel === '/scratch-gui') {
        rel = '';
    } else if (rel.startsWith('/')) {
        rel = rel.slice(1);
    }
    if (target === 'beta') {
        return `${PROD_ORIGIN}/scratch-gui/${rel}${search}${hash}`;
    }
    return `${PROD_ORIGIN}/${rel}${search}${hash}`;
};

let watchTimer = null;

const stopWatch = () => {
    if (watchTimer) {
        clearInterval(watchTimer);
        watchTimer = null;
        logTitle(isRu() ? 'Наблюдение за деплоем остановлено.' : 'Deployment watch stopped.');
    }
};

const watch = async (target = 'prod', intervalMs = 8000) => {
    stopWatch();
    const ru = isRu();
    const isProd = target !== 'beta';
    const repo = isProd ? SITE_REPO : GUI_REPO;
    const wf = isProd ? SITE_WORKFLOW : BETA_WORKFLOW;
    const label = isProd ? 'PROD' : 'BETA';

    logTitle(ru ?
        `Отслеживаю последний деплой ${label} (${repo}/${wf})… Остановить: jumpBeta.stopWatch()` :
        `Watching latest ${label} deploy (${repo}/${wf})… Stop: jumpBeta.stopWatch()`);

    let lastLine = '';
    const tick = async () => {
        try {
            const r = await ghFetch(`/repos/${GH_OWNER}/${repo}/actions/workflows/${wf}/runs?per_page=1`);
            if (!r.ok || !r.data?.workflow_runs?.length) {
                logWarn(ru ? `Не удалось получить статус (HTTP ${r.status})` : `Failed to fetch status (HTTP ${r.status})`);
                return;
            }
            const run = r.data.workflow_runs[0];
            const line = `[${label} #${run.run_number}] status=${run.status} conclusion=${run.conclusion || '-'} · ${run.html_url}`;
            if (line !== lastLine) {
                lastLine = line;
                console.log(line);
            }
            if (run.status === 'completed') {
                clearInterval(watchTimer);
                watchTimer = null;
                if (run.conclusion === 'success') {
                    logOk(ru ?
                        `${label} успешно обновлён! ${isProd ? `${PROD_ORIGIN}/` : `${PROD_ORIGIN}/scratch-gui/`}` :
                        `${label} deployed successfully! ${isProd ? `${PROD_ORIGIN}/` : `${PROD_ORIGIN}/scratch-gui/`}`);
                } else {
                    logErr(ru ?
                        `Сборка ${label} завершилась со статусом: ${run.conclusion}. Логи: ${run.html_url}` :
                        `${label} build finished with: ${run.conclusion}. Logs: ${run.html_url}`);
                }
            }
        } catch (e) {
            logWarn(e.message || String(e));
        }
    };

    await tick();
    if (!watchTimer && lastLine.includes('status=') && !lastLine.includes('status=completed')) {
        watchTimer = setInterval(tick, Math.max(4000, intervalMs));
    }
};

const help = () => {
    const ru = isRu();
    logTitle(ru ? 'Команды управления бета-версией' : 'Beta management commands');
    const rows = ru ? [
        ['acceptBeta()', 'Принять бету: смержить beta → develop и запустить деплой прода'],
        ['acceptBeta({yes: true})', 'То же самое без окна подтверждения'],
        ['acceptBeta({dryRun: true})', 'Показать, что будет сделано, без изменений'],
        ['acceptBeta({token: "ghp_..."})', 'Передать GitHub PAT напрямую'],
        ['jumpBeta.auth("ghp_...")', 'Сохранить GitHub PAT на время этой вкладки (sessionStorage)'],
        ['jumpBeta.logout()', 'Удалить сохранённый GitHub PAT из sessionStorage'],
        ['jumpBeta.status()', 'Показать текущую сборку, коммиты beta/develop и статус деплоев'],
        ['jumpBeta.diff()', 'Показать список коммитов и файлов в beta относительно develop'],
        ['jumpBeta.watch("prod"|"beta")', 'Следить за сборкой GitHub Actions в реальном времени'],
        ['jumpBeta.stopWatch()', 'Остановить наблюдение за сборкой'],
        ['jumpBeta.openPR()', 'Открыть сравнение develop...beta на GitHub'],
        ['jumpBeta.syncFromProd()', 'Влить изменения develop → beta'],
        ['jumpBeta.openProd()', 'Перейти на эту же страницу на проде (/)'],
        ['jumpBeta.openBeta()', 'Перейти на эту же страницу в бете (/scratch-gui/)']
    ] : [
        ['acceptBeta()', 'Accept beta: merge beta → develop and trigger prod deploy'],
        ['acceptBeta({yes: true})', 'Same without confirmation prompt'],
        ['acceptBeta({dryRun: true})', 'Preview changes without modifying anything'],
        ['acceptBeta({token: "ghp_..."})', 'Pass a GitHub PAT directly'],
        ['jumpBeta.auth("ghp_...")', 'Store GitHub PAT for this tab only (sessionStorage)'],
        ['jumpBeta.logout()', 'Remove stored GitHub PAT from sessionStorage'],
        ['jumpBeta.status()', 'Show current build, beta/develop heads & deploy status'],
        ['jumpBeta.diff()', 'List commits and files ahead of develop in beta'],
        ['jumpBeta.watch("prod"|"beta")', 'Watch GitHub Actions build progress live'],
        ['jumpBeta.stopWatch()', 'Stop watching build progress'],
        ['jumpBeta.openPR()', 'Open develop...beta comparison on GitHub'],
        ['jumpBeta.syncFromProd()', 'Merge develop → beta'],
        ['jumpBeta.openProd()', 'Switch this page to production (/)'],
        ['jumpBeta.openBeta()', 'Switch this page to beta (/scratch-gui/)']
    ];
    console.table(rows.map(([command, description]) => ({command, description})));
    return true;
};

const auth = async token => {
    const ru = isRu();
    if (!token || typeof token !== 'string') {
        logErr(ru ? 'Укажи токен: jumpBeta.auth("ghp_...")' : 'Provide a token: jumpBeta.auth("ghp_...")');
        return false;
    }
    const clean = token.trim();
    const me = await ghFetch('/user', {}, clean);
    if (!me.ok) {
        logErr(ru ? `Токен не принят GitHub (HTTP ${me.status}).` : `GitHub rejected token (HTTP ${me.status}).`);
        return false;
    }
    const repo = await ghFetch(`/repos/${GH_OWNER}/${GUI_REPO}`, {}, clean);
    if (!repo.ok || !repo.data?.permissions?.push) {
        logErr(ru ?
            `У аккаунта ${me.data.login} нет прав push в ${GH_OWNER}/${GUI_REPO}.` :
            `Account ${me.data.login} lacks push permissions on ${GH_OWNER}/${GUI_REPO}.`);
        return false;
    }
    setToken(clean);
    logOk(ru ?
        `Авторизован как ${me.data.login} (сохранено только в sessionStorage этой вкладки).` :
        `Authenticated as ${me.data.login} (stored in sessionStorage for this tab only).`);
    return {ok: true, login: me.data.login};
};

const logout = () => {
    setToken('');
    logOk(isRu() ? 'GitHub PAT удалён из sessionStorage.' : 'GitHub PAT cleared from sessionStorage.');
    return true;
};

const status = async () => {
    const ru = isRu();
    const info = getBuildInfo();
    const [session, betaBr, prodBr, cmp, prodRun, betaRun] = await Promise.all([
        getSession().catch(() => ({})),
        ghFetch(`/repos/${GH_OWNER}/${GUI_REPO}/branches/${BETA_BRANCH}`).catch(() => ({ok: false})),
        ghFetch(`/repos/${GH_OWNER}/${GUI_REPO}/branches/${PROD_BRANCH}`).catch(() => ({ok: false})),
        ghFetch(`/repos/${GH_OWNER}/${GUI_REPO}/compare/${PROD_BRANCH}...${BETA_BRANCH}`).catch(() => ({ok: false})),
        ghFetch(`/repos/${GH_OWNER}/${SITE_REPO}/actions/workflows/${SITE_WORKFLOW}/runs?per_page=1`).catch(() => ({ok: false})),
        ghFetch(`/repos/${GH_OWNER}/${GUI_REPO}/actions/workflows/${BETA_WORKFLOW}/runs?per_page=1`).catch(() => ({ok: false}))
    ]);

    const summary = {
        channel: info.channel,
        loadedCommit: info.shortCommit,
        buildTime: info.buildTime || 'n/a',
        jumpUser: session?.username ? `${session.username} (owner=${Boolean(session.isOwner)})` : 'guest',
        ghTokenInSession: Boolean(getToken()),
        betaHead: betaBr.ok ? `${betaBr.data.commit.sha.slice(0, 7)} — ${betaBr.data.commit.commit.message.split('\n')[0]}` : 'n/a',
        prodHead: prodBr.ok ? `${prodBr.data.commit.sha.slice(0, 7)} — ${prodBr.data.commit.commit.message.split('\n')[0]}` : 'n/a',
        aheadBy: cmp.ok ? cmp.data.ahead_by : 'n/a',
        behindBy: cmp.ok ? cmp.data.behind_by : 'n/a',
        compareStatus: cmp.ok ? cmp.data.status : 'n/a',
        lastBetaDeploy: betaRun.ok && betaRun.data.workflow_runs?.[0] ?
            `${betaRun.data.workflow_runs[0].status}/${betaRun.data.workflow_runs[0].conclusion || '-'}` : 'n/a',
        lastProdDeploy: prodRun.ok && prodRun.data.workflow_runs?.[0] ?
            `${prodRun.data.workflow_runs[0].status}/${prodRun.data.workflow_runs[0].conclusion || '-'}` : 'n/a'
    };

    logTitle(ru ? 'Статус JumpBlocks' : 'JumpBlocks status');
    console.table(summary);
    return summary;
};

const diff = async () => {
    const ru = isRu();
    const cmp = await ghFetch(`/repos/${GH_OWNER}/${GUI_REPO}/compare/${PROD_BRANCH}...${BETA_BRANCH}`);
    if (!cmp.ok) {
        logErr(ru ? `Не удалось сравнить ветки (HTTP ${cmp.status}).` : `Failed to compare branches (HTTP ${cmp.status}).`);
        return null;
    }
    const {ahead_by: ahead, behind_by: behind, commits = [], files = [], html_url: htmlUrl} = cmp.data;
    logTitle(ru ?
        `beta относительно develop: +${ahead} коммитов, -${behind} позади, файлов: ${files.length}` :
        `beta vs develop: +${ahead} commits ahead, -${behind} behind, ${files.length} files`);
    if (commits.length) {
        console.table(commits.map(c => ({
            sha: c.sha.slice(0, 7),
            date: (c.commit.author?.date || '').slice(0, 16).replace('T', ' '),
            message: c.commit.message.split('\n')[0].slice(0, 90)
        })));
    }
    if (files.length) {
        console.log(files.map(f => `${f.status[0].toUpperCase()} ${f.filename} (+${f.additions}/-${f.deletions})`).join('\n'));
    }
    console.log(htmlUrl);
    return {ahead, behind, commitsCount: commits.length, filesCount: files.length, htmlUrl};
};

const ensureToken = async tokenArg => {
    const ru = isRu();
    if (tokenArg && typeof tokenArg === 'string') {
        setToken(tokenArg);
        return tokenArg.trim();
    }
    const existing = getToken();
    if (existing) return existing;
    if (typeof window !== 'undefined' && typeof window.prompt === 'function') {
        // eslint-disable-next-line no-alert
        const entered = window.prompt(
            ru ?
                'Введи GitHub PAT (с правами repo + workflow) для принятия беты.\nТокен сохранится только в sessionStorage этой вкладки:' :
                'Enter your GitHub PAT (repo + workflow scope) to accept beta.\nIt is stored in sessionStorage for this tab only:'
        );
        if (entered && entered.trim()) {
            setToken(entered.trim());
            return entered.trim();
        }
    }
    logErr(ru ?
        'Нужен GitHub PAT. Выполни jumpBeta.auth("ghp_...") или acceptBeta({token: "ghp_..."}).' :
        'GitHub PAT required. Run jumpBeta.auth("ghp_...") or acceptBeta({token: "ghp_..."}).');
    return '';
};

const accept = async (options = {}) => {
    const ru = isRu();
    const {
        token: tokenArg = '',
        yes = false,
        force = false,
        dryRun = false,
        message = '',
        watchDeploy = true
    } = options || {};

    logTitle(ru ? 'Запуск принятия бета-версии (beta → develop → prod)…' : 'Accepting beta (beta → develop → prod)…');

    // Soft check of JumpBlocks session
    const session = await getSession().catch(() => ({}));
    if (!session?.isOwner) {
        logWarn(ru ?
            'Ты не вошёл в JumpBlocks как владелец (isOwner). Авторизация будет проверена по твоему GitHub PAT.' :
            'Not logged in as JumpBlocks owner (isOwner). Authorization will be verified via your GitHub PAT.');
    }

    const token = await ensureToken(tokenArg);
    if (!token) return {ok: false, error: 'missing_token'};

    // Compare branches
    const cmp = await ghFetch(`/repos/${GH_OWNER}/${GUI_REPO}/compare/${PROD_BRANCH}...${BETA_BRANCH}`, {}, token);
    if (!cmp.ok) {
        logErr(ru ?
            `Ошибка сравнения веток (HTTP ${cmp.status}): ${cmp.data?.message || ''}` :
            `Branch comparison failed (HTTP ${cmp.status}): ${cmp.data?.message || ''}`);
        return {ok: false, status: cmp.status, error: cmp.data?.message};
    }

    const ahead = cmp.data.ahead_by || 0;
    const filesCount = (cmp.data.files || []).length;
    const betaSha = cmp.data.merge_base_commit ? (cmp.data.commits?.[cmp.data.commits.length - 1]?.sha || '').slice(0, 7) : '';

    if (ahead === 0 && !force) {
        logOk(ru ?
            'Ветка beta уже полностью совпадает с develop! Чтобы просто перезапустить деплой прода: acceptBeta({force: true, yes: true}).' :
            'beta is already up to date with develop! To re-trigger prod deploy: acceptBeta({force: true, yes: true}).');
        return {ok: true, alreadyUpToDate: true};
    }

    if (dryRun) {
        logTitle(ru ?
            `[DRY RUN] Будет влито ${ahead} коммитов (${filesCount} файлов) из beta в develop и запущен ${SITE_REPO}/${SITE_WORKFLOW}.` :
            `[DRY RUN] Would merge ${ahead} commits (${filesCount} files) from beta into develop and dispatch ${SITE_REPO}/${SITE_WORKFLOW}.`);
        return {ok: true, dryRun: true, ahead, filesCount};
    }

    if (!yes && typeof window !== 'undefined' && typeof window.confirm === 'function') {
        // eslint-disable-next-line no-alert
        const confirmed = window.confirm(
            ru ?
                `Принять бета-версию JumpBlocks в ПРОДАКШН?\n\nКоммитов: ${ahead}\nФайлов: ${filesCount}\nВетки: ${BETA_BRANCH} → ${PROD_BRANCH}\nСайт: ${PROD_ORIGIN}/` :
                `Promote JumpBlocks beta to PRODUCTION?\n\nCommits: ${ahead}\nFiles: ${filesCount}\nBranches: ${BETA_BRANCH} → ${PROD_BRANCH}\nSite: ${PROD_ORIGIN}/`
        );
        if (!confirmed) {
            logWarn(ru ? 'Отменено пользователем.' : 'Cancelled by user.');
            return {ok: false, cancelled: true};
        }
    }

    let mergeSha = null;
    if (ahead > 0) {
        const commitMsg = message || `Accept beta into develop (${ahead} commit${ahead === 1 ? '' : 's'}${betaSha ? `, up to ${betaSha}` : ''})`;
        const mergeRes = await ghFetch(`/repos/${GH_OWNER}/${GUI_REPO}/merges`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                base: PROD_BRANCH,
                head: BETA_BRANCH,
                commit_message: commitMsg
            })
        }, token);

        if (mergeRes.status === 409) {
            logErr(ru ?
                'Обнаружен конфликт слияния между beta и develop! Открой PR: jumpBeta.openPR()' :
                'Merge conflict between beta and develop! Open a PR with: jumpBeta.openPR()');
            return {ok: false, conflict: true, error: mergeRes.data?.message};
        }
        if (!mergeRes.ok && mergeRes.status !== 204) {
            logErr(ru ?
                `Ошибка слияния (HTTP ${mergeRes.status}): ${mergeRes.data?.message || ''}` :
                `Merge failed (HTTP ${mergeRes.status}): ${mergeRes.data?.message || ''}`);
            return {ok: false, status: mergeRes.status, error: mergeRes.data?.message};
        }
        mergeSha = mergeRes.data?.sha ? mergeRes.data.sha.slice(0, 7) : 'merged';
        logOk(ru ? `Ветки объединены: beta → develop (${mergeSha}).` : `Merged beta → develop (${mergeSha}).`);
    }

    // Dispatch prod deploy workflow
    const dispRes = await ghFetch(`/repos/${GH_OWNER}/${SITE_REPO}/actions/workflows/${SITE_WORKFLOW}/dispatches`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ref: SITE_BRANCH})
    }, token);

    if (!dispRes.ok && dispRes.status !== 204) {
        logErr(ru ?
            `Слияние прошло, но не удалось запустить deploy.yml (HTTP ${dispRes.status}). Убедись, что у PAT есть право workflow!` :
            `Merged, but failed to dispatch deploy.yml (HTTP ${dispRes.status}). Make sure your PAT has the workflow scope!`);
        console.log(`https://github.com/${GH_OWNER}/${SITE_REPO}/actions`);
        return {ok: false, merged: true, mergeSha, dispatchStatus: dispRes.status};
    }

    logOk(ru ?
        `Деплой продакшна запущен! Actions: https://github.com/${GH_OWNER}/${SITE_REPO}/actions` :
        `Production deploy triggered! Actions: https://github.com/${GH_OWNER}/${SITE_REPO}/actions`);

    if (watchDeploy) {
        setTimeout(() => watch('prod', 10000), 3500);
    }

    return {
        ok: true,
        ahead,
        filesCount,
        mergeSha,
        actionsUrl: `https://github.com/${GH_OWNER}/${SITE_REPO}/actions`
    };
};

const syncFromProd = async (options = {}) => {
    const ru = isRu();
    const token = await ensureToken(options?.token || '');
    if (!token) return {ok: false, error: 'missing_token'};
    const res = await ghFetch(`/repos/${GH_OWNER}/${GUI_REPO}/merges`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
            base: BETA_BRANCH,
            head: PROD_BRANCH,
            commit_message: 'Sync develop into beta'
        })
    }, token);
    if (res.status === 204) {
        logOk(ru ? 'beta уже содержит все изменения develop.' : 'beta already contains all commits from develop.');
        return {ok: true, alreadyUpToDate: true};
    }
    if (!res.ok) {
        logErr(ru ? `Ошибка синхронизации (HTTP ${res.status}): ${res.data?.message || ''}` : `Sync failed (HTTP ${res.status}): ${res.data?.message || ''}`);
        return {ok: false, status: res.status};
    }
    logOk(ru ? 'develop влит в beta! Новая бета-сборка запустится автоматически.' : 'Merged develop into beta! Beta rebuild will start automatically.');
    return {ok: true, sha: res.data?.sha};
};

const openPR = () => {
    const url = `https://github.com/${GH_OWNER}/${GUI_REPO}/compare/${PROD_BRANCH}...${BETA_BRANCH}`;
    window.open(url, '_blank', 'noreferrer');
    return url;
};

const openProd = () => {
    const url = buildSwitchUrl('prod');
    window.location.href = url;
    return url;
};

const openBeta = () => {
    const url = buildSwitchUrl('beta');
    window.location.href = url;
    return url;
};

const reject = () => {
    const ru = isRu();
    logTitle(ru ?
        'Чтобы откатить бету, не используй автоматический сброс — проверь diff и исправь в ветке beta:' :
        'To reject beta changes safely, inspect the diff or reset beta via git:');
    console.log('  git checkout beta && git reset --hard origin/develop && git push --force-with-lease');
    console.log(`  https://github.com/${GH_OWNER}/${GUI_REPO}/compare/${PROD_BRANCH}...${BETA_BRANCH}`);
};

const initBetaConsole = () => {
    if (typeof window === 'undefined' || window.__jbBetaConsoleReady) return;
    window.__jbBetaConsoleReady = true;

    const api = {
        help,
        status,
        diff,
        auth,
        logout,
        accept,
        watch,
        stopWatch,
        openPR,
        openProd,
        openBeta,
        syncFromProd,
        reject,
        info: getBuildInfo
    };

    window.jumpBeta = api;
    window.acceptBeta = accept;

    if (isBetaBuild()) {
        const info = getBuildInfo();
        const ru = isRu();
        console.log(
            `%c JumpBlocks BETA %c ${info.shortCommit}${info.buildTime ? ` · ${info.buildTime}` : ''}\n%c${
                ru ?
                    'Команды: acceptBeta() · jumpBeta.status() · jumpBeta.diff() · jumpBeta.help()' :
                    'Commands: acceptBeta() · jumpBeta.status() · jumpBeta.diff() · jumpBeta.help()'
            }`,
            'background:#357e46;color:#a9de6b;font-weight:800;padding:2px 6px;border-radius:4px;',
            'color:#5aa846;font-weight:700;',
            'color:gray;'
        );
    }
};

export {
    initBetaConsole,
    isBetaBuild,
    getBuildInfo,
    buildSwitchUrl
};
export default initBetaConsole;
