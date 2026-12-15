import PropTypes from 'prop-types';
import React, {useState, useEffect, useCallback} from 'react';
import {connect} from 'react-redux';
import {injectIntl} from 'react-intl';
import AppStateHOC from '../../lib/app-state-hoc.jsx';
import render from '../app-target';
import * as styles from './admin.css';

import Spinner from '../../components/spinner/spinner.jsx';
import {Footer} from '../render-interface.jsx';
import LazyMenuBar from '../../components/menu-bar/lazy-menu-bar.jsx';
import jumpLogo from '../../components/menu-bar/dash.png';
import {APP_NAME} from '../../lib/brand';
import {applyGuiColors} from '../../lib/themes/guiHelpers';
import {detectTheme} from '../../lib/themes/themePersistance';
import getSession, {API_ORIGIN, requestDashApi} from '../../lib/dash-api';

/* eslint-disable react/jsx-no-literals, no-alert, react/jsx-no-bind */

const theme = detectTheme();
applyGuiColors(theme);

const ROLE_LABELS = {
    'dasher': 'New Jumper',
    'dasher+': 'Jumper',
    'dash-supporter': 'Jump Supporter',
    'dt-moderator': 'Moderator',
    'dashteam': 'Admin / Dev'
};

const TABS = [
    {id: 'overview', label: 'Обзор'},
    {id: 'users', label: 'Пользователи'},
    {id: 'projects', label: 'Проекты'},
    {id: 'studios', label: 'Студии'},
    {id: 'comments', label: 'Комментарии'},
    {id: 'reports', label: 'Жалобы'},
    {id: 'ips', label: 'IP-баны'},
    {id: 'settings', label: 'Настройки и рассылка'},
    {id: 'logs', label: 'Журнал'}
];

const fmtDate = iso => {
    if (!iso) return '—';
    try {
        return new Date(iso).toLocaleString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch (e) {
        return String(iso);
    }
};

const apiJson = async (path, options = {}) => {
    const res = await requestDashApi(path, options);
    let data = {};
    try {
        data = await res.json();
    } catch (e) {
        data = {ok: false, error: `HTTP ${res.status}`};
    }
    if (!res.ok || data.ok === false) {
        throw new Error(data.error || `Ошибка запроса (${res.status})`);
    }
    return data;
};

const Admin = props => {
    const [session, setSession] = useState(null);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState('overview');
    const [toast, setToast] = useState(null);

    const [stats, setStats] = useState(null);
    const [settings, setSettings] = useState({
        comments_enabled: true,
        registrations_enabled: true,
        maintenance_mode: false,
        announcement_text: '',
        announcement_link: '',
        announcement_type: 'info'
    });

    const [users, setUsers] = useState([]);
    const [userQ, setUserQ] = useState('');
    const [userRole, setUserRole] = useState('');
    const [userBanned, setUserBanned] = useState('');

    const [projects, setProjects] = useState([]);
    const [projQ, setProjQ] = useState('');
    const [quickProjId, setQuickProjId] = useState('');

    const [studios, setStudios] = useState([]);
    const [studioQ, setStudioQ] = useState('');
    const [quickStudioId, setQuickStudioId] = useState('');

    const [comments, setComments] = useState([]);

    const [reports, setReports] = useState([]);
    const [reportStatus, setReportStatus] = useState('open');

    const [ips, setIps] = useState([]);
    const [newIp, setNewIp] = useState('');
    const [newIpReason, setNewIpReason] = useState('');

    const [logs, setLogs] = useState([]);
    const [broadcastText, setBroadcastText] = useState('');
    const [busy, setBusy] = useState(false);

    const notify = useCallback((msg, type = 'ok') => {
        setToast({msg, type});
        setTimeout(() => {
            setToast(curr => (curr && curr.msg === msg ? null : curr));
        }, 3800);
    }, []);

    const isStaff = Boolean(
        session && (session.isOwner || session.role === 'dashteam' || session.role === 'dt-moderator')
    );
    const isAdmin = Boolean(session && (session.isOwner || session.role === 'dashteam'));

    const loadOverview = useCallback(async () => {
        const d = await apiJson('/admin/overview');
        setStats(d.stats);
        if (d.settings) setSettings(d.settings);
    }, []);

    const loadUsers = useCallback(async () => {
        const qs = new URLSearchParams();
        if (userQ.trim()) qs.set('q', userQ.trim());
        if (userRole) qs.set('role', userRole);
        if (userBanned) qs.set('banned', userBanned);
        const d = await apiJson(`/admin/users?${qs.toString()}`);
        setUsers(d.users || []);
    }, [userQ, userRole, userBanned]);

    const loadProjects = useCallback(async () => {
        const qs = projQ.trim() ? `?q=${encodeURIComponent(projQ.trim())}` : '';
        const d = await apiJson(`/admin/projects${qs}`);
        setProjects(d.projects || []);
    }, [projQ]);

    const loadStudios = useCallback(async () => {
        const qs = studioQ.trim() ? `?q=${encodeURIComponent(studioQ.trim())}` : '';
        const d = await apiJson(`/admin/studios${qs}`);
        setStudios(d.studios || []);
    }, [studioQ]);

    const loadComments = useCallback(async () => {
        const d = await apiJson('/admin/comments');
        setComments(d.comments || []);
    }, []);

    const loadReports = useCallback(async () => {
        const qs = reportStatus ? `?status=${encodeURIComponent(reportStatus)}` : '';
        const d = await apiJson(`/admin/reports${qs}`);
        setReports(d.reports || []);
    }, [reportStatus]);

    const loadIps = useCallback(async () => {
        const d = await apiJson('/admin/banned-ips');
        setIps(d.ips || []);
    }, []);

    const loadLogs = useCallback(async () => {
        const d = await apiJson('/admin/logs');
        setLogs(d.logs || []);
    }, []);

    useEffect(() => {
        document.title = `Админ-панель — ${APP_NAME}`;
        (async () => {
            try {
                const s = await getSession();
                setSession(s || {});
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    useEffect(() => {
        if (!isStaff) return;
        loadOverview().catch(e => notify(e.message, 'err'));
    }, [isStaff, loadOverview, notify]);

    useEffect(() => {
        if (!isStaff) return;
        const map = {
            overview: loadOverview,
            users: loadUsers,
            projects: loadProjects,
            studios: loadStudios,
            comments: loadComments,
            reports: loadReports,
            ips: loadIps,
            settings: loadOverview,
            logs: loadLogs
        };
        if (map[tab]) map[tab]().catch(e => notify(e.message, 'err'));
    }, [tab, isStaff, loadOverview, loadUsers, loadProjects, loadStudios, loadComments, loadReports, loadIps, loadLogs, notify]);

    const run = async (fn, okMsg, reload) => {
        setBusy(true);
        try {
            await fn();
            if (okMsg) notify(okMsg, 'ok');
            if (reload) await reload();
        } catch (e) {
            notify(e.message, 'err');
        } finally {
            setBusy(false);
        }
    };

    const manageUser = (username, payload, okMsg) =>
        run(
            () => apiJson('/admin/manage-user', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({targetUsername: username, ...payload})
            }),
            okMsg,
            async () => {
                await Promise.all([loadUsers(), loadOverview()]);
            }
        );

    const handleBanUser = u => {
        const reason = window.prompt(`Причина бана для ${u.username}:`, 'Нарушение правил JumpBlocks');
        if (reason === null) return;
        const daysStr = window.prompt('На сколько дней? (оставьте пустым для перманентного бана):', '');
        if (daysStr === null) return;
        let banUntil = null;
        if (daysStr.trim()) {
            const days = Number(daysStr.trim());
            if (!Number.isFinite(days) || days <= 0) {
                notify('Неверное число дней', 'err');
                return;
            }
            banUntil = new Date(Date.now() + (days * 86400 * 1000)).toISOString();
        }
        manageUser(u.username, {action: 'ban-user', reason, banUntil}, `${u.username} забанен`);
    };

    const handleEditUser = u => {
        const newUsername = window.prompt(`Новый ник для ${u.username} (пусто — не менять):`, '');
        if (newUsername === null) return;
        const newEmail = window.prompt(`Новый email для ${u.username} (пусто — не менять):`, '');
        if (newEmail === null) return;
        const newPassword = window.prompt(`Новый пароль для ${u.username} (мин. 8 симв., пусто — не менять):`, '');
        if (newPassword === null) return;
        if (!newUsername.trim() && !newEmail.trim() && !newPassword.trim()) return;
        manageUser(
            u.username,
            {
                action: 'update-account',
                newUsername: newUsername.trim() || undefined,
                newEmail: newEmail.trim() || undefined,
                newPassword: newPassword.trim() || undefined
            },
            `Данные ${u.username} обновлены`
        );
    };

    const handleMessageUser = u => {
        const message = window.prompt(`Отправить личное сообщение для ${u.username}:`);
        if (!message || !message.trim()) return;
        manageUser(u.username, {action: 'send-message', message: message.trim()}, `Сообщение отправлено ${u.username}`);
    };

    const handleDeleteUser = u => {
        if (!window.confirm(`Удалить аккаунт ${u.username} и все его проекты безвозвратно?`)) return;
        run(
            () => apiJson('/admin/delete-account', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({username: u.username})
            }),
            `Аккаунт ${u.username} удалён`,
            async () => {
                await Promise.all([loadUsers(), loadOverview()]);
            }
        );
    };

    const toggleFeatureProject = (pid, isFeatured) =>
        run(
            () => apiJson(`/featured/projects/${pid}`, {method: isFeatured ? 'DELETE' : 'POST'}),
            isFeatured ? `Проект #${pid} убран из избранного` : `Проект #${pid} добавлен в избранное`,
            async () => {
                await Promise.all([loadProjects(), loadOverview()]);
            }
        );

    const toggleHideProject = pid =>
        run(
            () => apiJson(`/admin/projects/${pid}/toggle-hide`, {method: 'POST'}),
            `Видимость проекта #${pid} изменена`,
            async () => {
                await Promise.all([loadProjects(), loadOverview()]);
            }
        );

    const deleteProject = (pid, name) => {
        if (!window.confirm(`Удалить проект #${pid} (${name}) навсегда?`)) return;
        run(
            () => apiJson(`/projects/${pid}`, {method: 'DELETE'}),
            `Проект #${pid} удалён`,
            async () => {
                await Promise.all([loadProjects(), loadOverview()]);
            }
        );
    };

    const toggleFeatureStudio = (sid, isFeatured) =>
        run(
            () => apiJson(`/featured/studios/${sid}`, {method: isFeatured ? 'DELETE' : 'POST'}),
            isFeatured ? `Студия #${sid} убрана из избранного` : `Студия #${sid} добавлена в избранное`,
            async () => {
                await Promise.all([loadStudios(), loadOverview()]);
            }
        );

    const deleteStudio = (sid, name) => {
        if (!window.confirm(`Удалить студию #${sid} (${name}) навсегда?`)) return;
        run(
            () => apiJson(`/studios/${sid}`, {method: 'DELETE'}),
            `Студия #${sid} удалена`,
            async () => {
                await Promise.all([loadStudios(), loadOverview()]);
            }
        );
    };

    const deleteComment = cid => {
        if (!window.confirm(`Удалить комментарий #${cid}?`)) return;
        run(
            () => apiJson(`/admin/comments/${cid}`, {method: 'DELETE'}),
            `Комментарий #${cid} удалён`,
            async () => {
                await Promise.all([loadComments(), loadOverview()]);
            }
        );
    };

    const updateReport = (rid, status) => {
        const note = window.prompt('Комментарий модератора (необязательно):', '');
        if (note === null) return;
        run(
            () => apiJson(`/admin/reports/${rid}`, {
                method: 'PATCH',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({status, resolutionNote: note})
            }),
            `Жалоба #${rid}: ${status}`,
            async () => {
                await Promise.all([loadReports(), loadOverview()]);
            }
        );
    };

    const saveSettings = patch =>
        run(
            () => apiJson('/admin/settings', {
                method: 'PATCH',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(patch)
            }),
            'Настройки сохранены',
            loadOverview
        );

    const sendBroadcast = () => {
        if (!broadcastText.trim()) return;
        if (!window.confirm('Отправить это уведомление ВСЕМ пользователям JumpBlocks?')) return;
        run(
            async () => {
                const d = await apiJson('/admin/broadcast', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({message: broadcastText.trim()})
                });
                setBroadcastText('');
                notify(`Рассылка отправлена (${d.sent || 0} чел.)`, 'ok');
            },
            null,
            loadLogs
        );
    };

    if (loading) {
        return (
            <>
                <LazyMenuBar />
                <div className={styles.page}>
                    <div className={styles.centerBox}>
                        <Spinner />
                        <p>Загрузка админ-панели...</p>
                    </div>
                </div>
                <Footer />
            </>
        );
    }

    if (!session || !session.username) {
        return (
            <>
                <LazyMenuBar />
                <div className={styles.page}>
                    <div className={styles.centerBox}>
                        <h2>Вход в админ-панель</h2>
                        <p>Войдите в аккаунт администратора {APP_NAME}, чтобы продолжить.</p>
                        <a href="./login">
                            <button className={styles.btn}>Войти</button>
                        </a>
                    </div>
                </div>
                <Footer />
            </>
        );
    }

    if (!isStaff) {
        return (
            <>
                <LazyMenuBar />
                <div className={styles.page}>
                    <div className={styles.centerBox}>
                        <h2>Нет доступа</h2>
                        <p>Эта страница доступна только команде модерации {APP_NAME}.</p>
                        <a href="./">
                            <button className={styles.btn}>На главную</button>
                        </a>
                    </div>
                </div>
                <Footer />
            </>
        );
    }

    return (
        <>
            <LazyMenuBar />
            <div
                className={styles.page}
                dir={props.isRtl ? 'rtl' : 'ltr'}
            >
                <div className={styles.wrapper}>
                    <div className={styles.header}>
                        <div className={styles.headerLeft}>
                            <img
                                src={jumpLogo}
                                alt={APP_NAME}
                                className={styles.headerLogo}
                                draggable={false}
                            />
                            <div>
                                <h1 className={styles.headerTitle}>
                                    Панель администратора {APP_NAME}
                                    {session.isOwner && <span className={styles.ownerPill}>OWNER</span>}
                                </h1>
                                <p className={styles.headerSub}>
                                    Вы вошли как <b>{session.username}</b> ({ROLE_LABELS[session.role] || session.role})
                                </p>
                            </div>
                        </div>
                        <button
                            className={`${styles.btn} ${styles.btnLime}`}
                            disabled={busy}
                            onClick={() => run(loadOverview, 'Данные обновлены')}
                        >
                            Обновить
                        </button>
                    </div>

                    <div className={styles.tabs}>
                        {TABS.map(t => (
                            <button
                                key={t.id}
                                className={`${styles.tab} ${tab === t.id ? styles.tabActive : ''}`}
                                onClick={() => setTab(t.id)}
                            >
                                {t.label}
                                {t.id === 'reports' && stats && stats.openReports > 0 && (
                                    <span className={styles.tabBadge}>{stats.openReports}</span>
                                )}
                            </button>
                        ))}
                    </div>

                    {tab === 'overview' && (
                        <>
                            <div className={styles.statsGrid}>
                                <div className={styles.statBox}>
                                    <div className={styles.statVal}>{stats?.users ?? 0}</div>
                                    <div className={styles.statLabel}>Пользователей</div>
                                </div>
                                <div className={styles.statBox}>
                                    <div className={styles.statVal}>{stats?.projects ?? 0}</div>
                                    <div className={styles.statLabel}>Проектов ({stats?.hiddenProjects ?? 0} скрыто)</div>
                                </div>
                                <div className={styles.statBox}>
                                    <div className={styles.statVal}>{stats?.featuredProjects ?? 0}</div>
                                    <div className={styles.statLabel}>Избранных проектов</div>
                                </div>
                                <div className={styles.statBox}>
                                    <div className={styles.statVal}>{stats?.studios ?? 0}</div>
                                    <div className={styles.statLabel}>Студий ({stats?.featuredStudios ?? 0} избр.)</div>
                                </div>
                                <div className={styles.statBox}>
                                    <div className={styles.statVal}>{stats?.comments ?? 0}</div>
                                    <div className={styles.statLabel}>Комментариев</div>
                                </div>
                                <div className={styles.statBox}>
                                    <div className={styles.statVal}>{stats?.totalViews ?? 0}</div>
                                    <div className={styles.statLabel}>Просмотров / {stats?.totalFires ?? 0} огней</div>
                                </div>
                                <div className={`${styles.statBox} ${(stats?.openReports ?? 0) > 0 ? styles.statBoxWarn : ''}`}>
                                    <div className={styles.statVal}>{stats?.openReports ?? 0}</div>
                                    <div className={styles.statLabel}>Открытых жалоб</div>
                                </div>
                                <div className={`${styles.statBox} ${(stats?.bannedUsers ?? 0) > 0 ? styles.statBoxDanger : ''}`}>
                                    <div className={styles.statVal}>{stats?.bannedUsers ?? 0}</div>
                                    <div className={styles.statLabel}>Банов ({stats?.bannedIps ?? 0} IP)</div>
                                </div>
                            </div>

                            <div className={styles.grid2}>
                                <div className={styles.card}>
                                    <h3 className={styles.cardTitle}>Быстрое управление избранным</h3>
                                    <div className={styles.toolbar}>
                                        <input
                                            className={styles.input}
                                            placeholder="ID проекта"
                                            value={quickProjId}
                                            onChange={e => setQuickProjId(e.target.value)}
                                        />
                                        <button
                                            className={styles.btn}
                                            disabled={!quickProjId.trim() || busy}
                                            onClick={() => toggleFeatureProject(quickProjId.trim(), false)}
                                        >
                                            В избранное
                                        </button>
                                        <button
                                            className={`${styles.btn} ${styles.btnSecondary}`}
                                            disabled={!quickProjId.trim() || busy}
                                            onClick={() => toggleFeatureProject(quickProjId.trim(), true)}
                                        >
                                            Убрать
                                        </button>
                                    </div>
                                    <div className={styles.toolbar}>
                                        <input
                                            className={styles.input}
                                            placeholder="ID студии"
                                            value={quickStudioId}
                                            onChange={e => setQuickStudioId(e.target.value)}
                                        />
                                        <button
                                            className={styles.btn}
                                            disabled={!quickStudioId.trim() || busy}
                                            onClick={() => toggleFeatureStudio(quickStudioId.trim(), false)}
                                        >
                                            В избранное
                                        </button>
                                        <button
                                            className={`${styles.btn} ${styles.btnSecondary}`}
                                            disabled={!quickStudioId.trim() || busy}
                                            onClick={() => toggleFeatureStudio(quickStudioId.trim(), true)}
                                        >
                                            Убрать
                                        </button>
                                    </div>
                                </div>

                                <div className={styles.card}>
                                    <h3 className={styles.cardTitle}>Быстрые переключатели</h3>
                                    <div className={styles.switchRow}>
                                        <div>
                                            <b>Комментарии на сайте</b>
                                            <div className={styles.mutedText}>Разрешить пользователям писать комментарии</div>
                                        </div>
                                        <button
                                            className={`${styles.btn} ${settings.comments_enabled ? '' : styles.btnDanger}`}
                                            disabled={busy}
                                            onClick={() => saveSettings({comments_enabled: !settings.comments_enabled})}
                                        >
                                            {settings.comments_enabled ? 'Включены' : 'Отключены'}
                                        </button>
                                    </div>
                                    <div className={styles.switchRow}>
                                        <div>
                                            <b>Регистрация аккаунтов</b>
                                            <div className={styles.mutedText}>Открыта ли регистрация новых пользователей</div>
                                        </div>
                                        <button
                                            className={`${styles.btn} ${settings.registrations_enabled ? '' : styles.btnDanger}`}
                                            disabled={busy}
                                            onClick={() => saveSettings({registrations_enabled: !settings.registrations_enabled})}
                                        >
                                            {settings.registrations_enabled ? 'Открыта' : 'Закрыта'}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}

                    {tab === 'users' && (
                        <div className={styles.card}>
                            <h3 className={styles.cardTitle}>Пользователи ({users.length})</h3>
                            <div className={styles.toolbar}>
                                <input
                                    className={styles.input}
                                    placeholder="Поиск по нику или email..."
                                    value={userQ}
                                    onChange={e => setUserQ(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && loadUsers()}
                                />
                                <select
                                    className={styles.select}
                                    value={userRole}
                                    onChange={e => setUserRole(e.target.value)}
                                >
                                    <option value="">Все роли</option>
                                    {Object.entries(ROLE_LABELS).map(([k, v]) => (
                                        <option key={k} value={k}>{v}</option>
                                    ))}
                                </select>
                                <select
                                    className={styles.select}
                                    value={userBanned}
                                    onChange={e => setUserBanned(e.target.value)}
                                >
                                    <option value="">Любой статус</option>
                                    <option value="false">Активные</option>
                                    <option value="true">Забаненные</option>
                                </select>
                                <button className={styles.btn} onClick={() => loadUsers()}>Найти</button>
                            </div>
                            <div className={styles.tableWrap}>
                                <table className={styles.table}>
                                    <thead>
                                        <tr>
                                            <th>ID</th>
                                            <th>Пользователь</th>
                                            <th>Роль</th>
                                            <th>Статус</th>
                                            {isAdmin && <th>Email / IP</th>}
                                            <th>Создан</th>
                                            <th>Действия</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {users.map(u => {
                                            const locked = u.isOwner || (!session.isOwner && u.username === session.username);
                                            return (
                                                <tr key={u.id}>
                                                    <td>#{u.id}</td>
                                                    <td>
                                                        <div className={styles.userCell}>
                                                            <img
                                                                src={`${API_ORIGIN}/users/avatars/${u.id}`}
                                                                alt=""
                                                                className={styles.avatar}
                                                            />
                                                            <a className={styles.link} href={`./user#${u.username}`} target="_blank" rel="noreferrer">
                                                                {u.username}
                                                            </a>
                                                            {u.isOwner && <span className={`${styles.pill} ${styles.pillLime}`} style={{marginLeft: 6}}>OWNER</span>}
                                                        </div>
                                                    </td>
                                                    <td>
                                                        {locked ? (
                                                            <span className={`${styles.pill} ${styles.pillGreen}`}>
                                                                {ROLE_LABELS[u.role] || u.role}
                                                            </span>
                                                        ) : (
                                                            <select
                                                                className={styles.select}
                                                                value={u.role}
                                                                disabled={busy}
                                                                onChange={e => manageUser(u.username, {action: 'promote', role: e.target.value}, `Роль ${u.username} изменена`)}
                                                            >
                                                                {Object.entries(ROLE_LABELS).map(([k, v]) => (
                                                                    <option key={k} value={k}>{v}</option>
                                                                ))}
                                                            </select>
                                                        )}
                                                    </td>
                                                    <td>
                                                        {u.banned ? (
                                                            <span className={`${styles.pill} ${styles.pillRed}`} title={u.banReason}>Бан</span>
                                                        ) : u.muted ? (
                                                            <span className={`${styles.pill} ${styles.pillAmber}`}>Мут</span>
                                                        ) : (
                                                            <span className={`${styles.pill} ${styles.pillGreen}`}>Активен</span>
                                                        )}
                                                    </td>
                                                    {isAdmin && (
                                                        <td>
                                                            <div>{u.email || '—'}</div>
                                                            <div className={styles.mutedText}>{u.lastIp || '—'}</div>
                                                        </td>
                                                    )}
                                                    <td className={styles.mutedText}>{fmtDate(u.joinedAt)}</td>
                                                    <td>
                                                        <div className={styles.actions}>
                                                            <button className={`${styles.btn} ${styles.btnSm} ${styles.btnSecondary}`} onClick={() => handleMessageUser(u)}>
                                                                ЛС
                                                            </button>
                                                            {!locked && (
                                                                <>
                                                                    {u.banned ? (
                                                                        <button className={`${styles.btn} ${styles.btnSm}`} onClick={() => manageUser(u.username, {action: 'unban-user'}, `${u.username} разбанен`)}>
                                                                            Разбан
                                                                        </button>
                                                                    ) : (
                                                                        <button className={`${styles.btn} ${styles.btnSm} ${styles.btnDanger}`} onClick={() => handleBanUser(u)}>
                                                                            Бан
                                                                        </button>
                                                                    )}
                                                                    <button
                                                                        className={`${styles.btn} ${styles.btnSm} ${styles.btnWarn}`}
                                                                        onClick={() => manageUser(u.username, {action: u.muted ? 'unmute-user' : 'mute-user'}, u.muted ? `${u.username} размучен` : `${u.username} замучен`)}
                                                                    >
                                                                        {u.muted ? 'Размут' : 'Мут'}
                                                                    </button>
                                                                    {isAdmin && (
                                                                        <>
                                                                            <button className={`${styles.btn} ${styles.btnSm} ${styles.btnSecondary}`} onClick={() => handleEditUser(u)}>
                                                                                Править
                                                                            </button>
                                                                            {u.lastIp && u.lastIp !== 'unknown' && (
                                                                                <button className={`${styles.btn} ${styles.btnSm} ${styles.btnSecondary}`} onClick={() => manageUser(u.username, {action: 'ban-ip'}, `IP ${u.username} забанен`)}>
                                                                                    Бан IP
                                                                                </button>
                                                                            )}
                                                                        </>
                                                                    )}
                                                                    <button className={`${styles.btn} ${styles.btnSm} ${styles.btnSecondary}`} onClick={() => manageUser(u.username, {action: 'reset-avatar'}, `Аватар ${u.username} сброшен`)}>
                                                                        Сброс авы
                                                                    </button>
                                                                    <button className={`${styles.btn} ${styles.btnSm} ${styles.btnDanger}`} onClick={() => handleDeleteUser(u)}>
                                                                        Удалить
                                                                    </button>
                                                                </>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        {users.length === 0 && (
                                            <tr><td colSpan={7} className={styles.empty}>Пользователи не найдены</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {tab === 'projects' && (
                        <div className={styles.card}>
                            <h3 className={styles.cardTitle}>Проекты ({projects.length})</h3>
                            <div className={styles.toolbar}>
                                <input
                                    className={styles.input}
                                    placeholder="Поиск по названию..."
                                    value={projQ}
                                    onChange={e => setProjQ(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && loadProjects()}
                                />
                                <button className={styles.btn} onClick={() => loadProjects()}>Найти</button>
                            </div>
                            <div className={styles.tableWrap}>
                                <table className={styles.table}>
                                    <thead>
                                        <tr>
                                            <th>ID</th>
                                            <th>Превью</th>
                                            <th>Название</th>
                                            <th>Автор</th>
                                            <th>Статистика</th>
                                            <th>Статус</th>
                                            <th>Действия</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {projects.map(p => (
                                            <tr key={p.id}>
                                                <td>#{p.id}</td>
                                                <td><img src={`${API_ORIGIN}/projects/thumbnails/${p.id}`} alt="" className={styles.thumb} /></td>
                                                <td>
                                                    <a className={styles.link} href={`./#${p.id}`} target="_blank" rel="noreferrer">{p.name}</a>
                                                </td>
                                                <td>{p.author?.username || '—'}</td>
                                                <td className={styles.mutedText}>👁 {p.stats?.views ?? 0} · 🔥 {p.stats?.fires ?? 0}</td>
                                                <td>
                                                    {p.isFeatured && <span className={`${styles.pill} ${styles.pillLime}`} style={{marginRight: 4}}>Избранное</span>}
                                                    {p.isHidden ? (
                                                        <span className={`${styles.pill} ${styles.pillRed}`}>Скрыт</span>
                                                    ) : (
                                                        <span className={`${styles.pill} ${styles.pillGreen}`}>Виден</span>
                                                    )}
                                                </td>
                                                <td>
                                                    <div className={styles.actions}>
                                                        <button
                                                            className={`${styles.btn} ${styles.btnSm} ${p.isFeatured ? styles.btnSecondary : ''}`}
                                                            onClick={() => toggleFeatureProject(p.id, p.isFeatured)}
                                                        >
                                                            {p.isFeatured ? 'Убрать из избр.' : 'В избранное'}
                                                        </button>
                                                        <button
                                                            className={`${styles.btn} ${styles.btnSm} ${styles.btnWarn}`}
                                                            onClick={() => toggleHideProject(p.id)}
                                                        >
                                                            {p.isHidden ? 'Показать' : 'Скрыть'}
                                                        </button>
                                                        <button
                                                            className={`${styles.btn} ${styles.btnSm} ${styles.btnDanger}`}
                                                            onClick={() => deleteProject(p.id, p.name)}
                                                        >
                                                            Удалить
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                        {projects.length === 0 && (
                                            <tr><td colSpan={7} className={styles.empty}>Проектов пока нет</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {tab === 'studios' && (
                        <div className={styles.card}>
                            <h3 className={styles.cardTitle}>Студии ({studios.length})</h3>
                            <div className={styles.toolbar}>
                                <input
                                    className={styles.input}
                                    placeholder="Поиск по названию..."
                                    value={studioQ}
                                    onChange={e => setStudioQ(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && loadStudios()}
                                />
                                <button className={styles.btn} onClick={() => loadStudios()}>Найти</button>
                            </div>
                            <div className={styles.tableWrap}>
                                <table className={styles.table}>
                                    <thead>
                                        <tr>
                                            <th>ID</th>
                                            <th>Обложка</th>
                                            <th>Название</th>
                                            <th>Владелец</th>
                                            <th>Проектов</th>
                                            <th>Статус</th>
                                            <th>Действия</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {studios.map(s => (
                                            <tr key={s.id}>
                                                <td>#{s.id}</td>
                                                <td><img src={`${API_ORIGIN}/studios/thumbnails/${s.id}`} alt="" className={styles.thumb} /></td>
                                                <td><a className={styles.link} href={`./studio#${s.id}`} target="_blank" rel="noreferrer">{s.name}</a></td>
                                                <td>{s.owner?.username || '—'}</td>
                                                <td>{s.projectsCount ?? 0}</td>
                                                <td>
                                                    {s.isFeatured ? <span className={`${styles.pill} ${styles.pillLime}`}>Избранная</span> : <span className={`${styles.pill} ${styles.pillGray}`}>Обычная</span>}
                                                </td>
                                                <td>
                                                    <div className={styles.actions}>
                                                        <button className={`${styles.btn} ${styles.btnSm} ${s.isFeatured ? styles.btnSecondary : ''}`} onClick={() => toggleFeatureStudio(s.id, s.isFeatured)}>
                                                            {s.isFeatured ? 'Убрать из избр.' : 'В избранное'}
                                                        </button>
                                                        <button className={`${styles.btn} ${styles.btnSm} ${styles.btnDanger}`} onClick={() => deleteStudio(s.id, s.name)}>
                                                            Удалить
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                        {studios.length === 0 && (
                                            <tr><td colSpan={7} className={styles.empty}>Студий пока нет</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {tab === 'comments' && (
                        <div className={styles.card}>
                            <div className={styles.cardTitle}>
                                <span>Последние комментарии ({comments.length})</span>
                                <button
                                    className={`${styles.btn} ${styles.btnSm} ${settings.comments_enabled ? styles.btnWarn : ''}`}
                                    onClick={() => saveSettings({comments_enabled: !settings.comments_enabled})}
                                >
                                    {settings.comments_enabled ? 'Отключить комментарии' : 'Включить комментарии'}
                                </button>
                            </div>
                            <div className={styles.tableWrap}>
                                <table className={styles.table}>
                                    <thead>
                                        <tr>
                                            <th>ID</th>
                                            <th>Автор</th>
                                            <th>Раздел</th>
                                            <th>Текст</th>
                                            <th>Дата</th>
                                            <th>Действие</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {comments.map(c => (
                                            <tr key={c.id}>
                                                <td>#{c.id}</td>
                                                <td>{c.authorUsername}</td>
                                                <td className={styles.mutedText}>{c.scope} #{c.targetId}</td>
                                                <td style={{maxWidth: 420, wordBreak: 'break-word'}}>{c.content}</td>
                                                <td className={styles.mutedText}>{fmtDate(c.createdAt)}</td>
                                                <td>
                                                    <button className={`${styles.btn} ${styles.btnSm} ${styles.btnDanger}`} onClick={() => deleteComment(c.id)}>
                                                        Удалить
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                        {comments.length === 0 && (
                                            <tr><td colSpan={6} className={styles.empty}>Комментариев пока нет</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {tab === 'reports' && (
                        <div className={styles.card}>
                            <div className={styles.cardTitle}>
                                <span>Жалобы ({reports.length})</span>
                                <select className={styles.select} value={reportStatus} onChange={e => setReportStatus(e.target.value)}>
                                    <option value="open">Открытые</option>
                                    <option value="resolved">Решённые</option>
                                    <option value="dismissed">Отклонённые</option>
                                    <option value="">Все</option>
                                </select>
                            </div>
                            <div className={styles.tableWrap}>
                                <table className={styles.table}>
                                    <thead>
                                        <tr>
                                            <th>ID</th>
                                            <th>От кого</th>
                                            <th>Цель</th>
                                            <th>Причина</th>
                                            <th>Статус</th>
                                            <th>Дата</th>
                                            <th>Действия</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {reports.map(r => (
                                            <tr key={r.id}>
                                                <td>#{r.id}</td>
                                                <td>{r.reporterUsername}</td>
                                                <td>{r.targetType} #{r.targetId}</td>
                                                <td style={{maxWidth: 320, wordBreak: 'break-word'}}>{r.reason}</td>
                                                <td>
                                                    <span className={`${styles.pill} ${r.status === 'open' ? styles.pillAmber : r.status === 'resolved' ? styles.pillGreen : styles.pillGray}`}>
                                                        {r.status}
                                                    </span>
                                                </td>
                                                <td className={styles.mutedText}>{fmtDate(r.createdAt)}</td>
                                                <td>
                                                    <div className={styles.actions}>
                                                        {r.status === 'open' && (
                                                            <>
                                                                <button className={`${styles.btn} ${styles.btnSm}`} onClick={() => updateReport(r.id, 'resolved')}>Решено</button>
                                                                <button className={`${styles.btn} ${styles.btnSm} ${styles.btnSecondary}`} onClick={() => updateReport(r.id, 'dismissed')}>Отклонить</button>
                                                            </>
                                                        )}
                                                        <button className={`${styles.btn} ${styles.btnSm} ${styles.btnDanger}`} onClick={() => run(() => apiJson(`/admin/reports/${r.id}`, {method: 'DELETE'}), 'Жалоба удалена', async () => {
                                                            await Promise.all([loadReports(), loadOverview()]);
                                                        })}>Удалить</button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                        {reports.length === 0 && (
                                            <tr><td colSpan={7} className={styles.empty}>Жалоб нет</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {tab === 'ips' && (
                        <div className={styles.card}>
                            <h3 className={styles.cardTitle}>Заблокированные IP ({ips.length})</h3>
                            <div className={styles.toolbar}>
                                <input className={styles.input} placeholder="IP адрес" value={newIp} onChange={e => setNewIp(e.target.value)} />
                                <input className={styles.input} placeholder="Причина" value={newIpReason} onChange={e => setNewIpReason(e.target.value)} />
                                <button
                                    className={`${styles.btn} ${styles.btnDanger}`}
                                    disabled={!newIp.trim() || busy}
                                    onClick={() => run(async () => {
                                        await apiJson('/admin/banned-ips', {
                                            method: 'POST',
                                            headers: {'Content-Type': 'application/json'},
                                            body: JSON.stringify({ip: newIp.trim(), reason: newIpReason.trim()})
                                        });
                                        setNewIp('');
                                        setNewIpReason('');
                                    }, 'IP забанен', async () => {
                                        await Promise.all([loadIps(), loadOverview()]);
                                    })}
                                >
                                    Забанить IP
                                </button>
                            </div>
                            <div className={styles.tableWrap}>
                                <table className={styles.table}>
                                    <thead>
                                        <tr>
                                            <th>IP</th>
                                            <th>Причина</th>
                                            <th>Дата</th>
                                            <th>Действие</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {ips.map(row => (
                                            <tr key={row.ip}>
                                                <td><code>{row.ip}</code></td>
                                                <td>{row.reason || '—'}</td>
                                                <td className={styles.mutedText}>{fmtDate(row.created_at)}</td>
                                                <td>
                                                    <button
                                                        className={`${styles.btn} ${styles.btnSm} ${styles.btnSecondary}`}
                                                        onClick={() => run(() => apiJson(`/admin/banned-ips/${encodeURIComponent(row.ip)}`, {method: 'DELETE'}), `IP ${row.ip} разбанен`, async () => {
                                                            await Promise.all([loadIps(), loadOverview()]);
                                                        })}
                                                    >
                                                        Разбанить
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                        {ips.length === 0 && (
                                            <tr><td colSpan={4} className={styles.empty}>Список пуст</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {tab === 'settings' && (
                        <div className={styles.grid2}>
                            <div className={styles.card}>
                                <h3 className={styles.cardTitle}>Объявление (баннер на сайте)</h3>
                                <div className={styles.field}>
                                    <label>Текст объявления (пусто — скрыть баннер)</label>
                                    <textarea
                                        className={styles.textarea}
                                        value={settings.announcement_text || ''}
                                        onChange={e => setSettings({...settings, announcement_text: e.target.value})}
                                        placeholder="Например: Добро пожаловать в JumpBlocks!"
                                    />
                                </div>
                                <div className={styles.field}>
                                    <label>Ссылка (необязательно)</label>
                                    <input
                                        className={styles.input}
                                        style={{width: '100%', boxSizing: 'border-box'}}
                                        value={settings.announcement_link || ''}
                                        onChange={e => setSettings({...settings, announcement_link: e.target.value})}
                                        placeholder="https://..."
                                    />
                                </div>
                                <div className={styles.field}>
                                    <label>Цвет баннера</label>
                                    <select
                                        className={styles.select}
                                        value={settings.announcement_type || 'info'}
                                        onChange={e => setSettings({...settings, announcement_type: e.target.value})}
                                    >
                                        <option value="info">Зелёный (инфо)</option>
                                        <option value="success">Ярко-зелёный (успех)</option>
                                        <option value="warning">Оранжевый (внимание)</option>
                                        <option value="danger">Красный (важно)</option>
                                    </select>
                                </div>
                                <div className={styles.actions}>
                                    <button
                                        className={styles.btn}
                                        disabled={busy}
                                        onClick={() => saveSettings({
                                            announcement_text: settings.announcement_text || '',
                                            announcement_link: settings.announcement_link || '',
                                            announcement_type: settings.announcement_type || 'info'
                                        })}
                                    >
                                        Сохранить баннер
                                    </button>
                                    <button
                                        className={`${styles.btn} ${styles.btnSecondary}`}
                                        disabled={busy}
                                        onClick={() => saveSettings({announcement_text: '', announcement_link: ''})}
                                    >
                                        Очистить
                                    </button>
                                </div>
                            </div>

                            <div className={styles.card}>
                                <h3 className={styles.cardTitle}>Массовая рассылка в сообщения</h3>
                                <div className={styles.field}>
                                    <label>Текст уведомления для всех пользователей</label>
                                    <textarea
                                        className={styles.textarea}
                                        value={broadcastText}
                                        onChange={e => setBroadcastText(e.target.value)}
                                        placeholder="Введите сообщение..."
                                        disabled={!isAdmin}
                                    />
                                </div>
                                <button
                                    className={styles.btn}
                                    disabled={!isAdmin || !broadcastText.trim() || busy}
                                    onClick={sendBroadcast}
                                >
                                    {isAdmin ? 'Отправить всем' : 'Только для Admin / Owner'}
                                </button>

                                <hr style={{margin: '1.25rem 0', opacity: 0.2}} />
                                <div className={styles.switchRow}>
                                    <div><b>Комментарии</b></div>
                                    <button className={`${styles.btn} ${styles.btnSm} ${settings.comments_enabled ? '' : styles.btnDanger}`} onClick={() => saveSettings({comments_enabled: !settings.comments_enabled})}>
                                        {settings.comments_enabled ? 'Вкл' : 'Выкл'}
                                    </button>
                                </div>
                                <div className={styles.switchRow}>
                                    <div><b>Регистрация</b></div>
                                    <button className={`${styles.btn} ${styles.btnSm} ${settings.registrations_enabled ? '' : styles.btnDanger}`} onClick={() => saveSettings({registrations_enabled: !settings.registrations_enabled})}>
                                        {settings.registrations_enabled ? 'Вкл' : 'Выкл'}
                                    </button>
                                </div>
                                <div className={styles.switchRow}>
                                    <div><b>Режим техработ (флаг)</b></div>
                                    <button className={`${styles.btn} ${styles.btnSm} ${settings.maintenance_mode ? styles.btnDanger : styles.btnSecondary}`} onClick={() => saveSettings({maintenance_mode: !settings.maintenance_mode})}>
                                        {settings.maintenance_mode ? 'Вкл' : 'Выкл'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {tab === 'logs' && (
                        <div className={styles.card}>
                            <h3 className={styles.cardTitle}>Журнал действий администрации ({logs.length})</h3>
                            <div className={styles.tableWrap}>
                                <table className={styles.table}>
                                    <thead>
                                        <tr>
                                            <th>Дата</th>
                                            <th>Админ</th>
                                            <th>Действие</th>
                                            <th>Цель</th>
                                            <th>Детали</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {logs.map(l => (
                                            <tr key={l.id}>
                                                <td className={styles.mutedText}>{fmtDate(l.created_at)}</td>
                                                <td><b>{l.admin_username || 'system'}</b></td>
                                                <td><span className={`${styles.pill} ${styles.pillGray}`}>{l.action}</span></td>
                                                <td>{l.target_type ? `${l.target_type} ${l.target_id || ''} ${l.target_name ? `(${l.target_name})` : ''}` : '—'}</td>
                                                <td className={styles.mutedText} style={{maxWidth: 320, wordBreak: 'break-word'}}>
                                                    {l.details && Object.keys(l.details).length ? JSON.stringify(l.details) : '—'}
                                                </td>
                                            </tr>
                                        ))}
                                        {logs.length === 0 && (
                                            <tr><td colSpan={5} className={styles.empty}>Записей пока нет</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            </div>
            {toast && (
                <div className={`${styles.toast} ${toast.type === 'err' ? styles.toastErr : styles.toastOk}`}>
                    {toast.msg}
                </div>
            )}
            <Footer />
        </>
    );
};

Admin.propTypes = {
    isRtl: PropTypes.bool
};

const mapStateToProps = state => ({
    isRtl: state.locales.isRtl
});

const ConnectedAdmin = injectIntl(connect(mapStateToProps)(Admin));
const WrappedAdmin = AppStateHOC(ConnectedAdmin);

render(<WrappedAdmin />);
