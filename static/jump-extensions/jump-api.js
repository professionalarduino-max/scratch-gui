// Name: Jump API
// ID: jumpapi
// Description: Official JumpBlocks community API: users, projects, studios, comments, search, featured content, and JSON helpers.
// By: ABDev <https://professionalarduino-max.github.io/user#1>
// License: MIT

(function (Scratch) {
    'use strict';

    const API_BASE = 'https://yggkbnmgpekpidbvpkfk.supabase.co/functions/v1/api';
    const SITE_BASE = 'https://professionalarduino-max.github.io';
    // Public Supabase anon key (read-only public endpoints; never reads or sends user auth tokens)
    const ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlnZ2tibm1ncGVrcGlkYnZwa2ZrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTczNDA0NTksImV4cCI6MjExMjkxNjQ1OX0.4jwEpVhc0eGj8rdCXRg7gjNN3vPBH-mVY8iWebFWHy4';

    const ICON_SVG = 'data:image/svg+xml,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">' +
        '<circle cx="8" cy="16" r="3.5" fill="#ffffff"/>' +
        '<circle cx="23.5" cy="9" r="3.5" fill="#ffffff"/>' +
        '<circle cx="23.5" cy="23" r="3.5" fill="#ffffff"/>' +
        '<line x1="11" y1="14.6" x2="20.5" y2="10.4" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/>' +
        '<line x1="11" y1="17.4" x2="20.5" y2="21.6" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/>' +
        '</svg>'
    );

    const RU_STRINGS = {
        '_name': 'Jump API',
        '_lbl_platform': 'Платформа и сервер',
        '_lbl_users': 'Пользователи',
        '_lbl_projects': 'Проекты',
        '_lbl_studios': 'Студии',
        '_lbl_discover': 'Поиск и комментарии',
        '_lbl_tools': 'JSON и кеш',

        'isOnline': 'Jump API онлайн?',
        'apiVersion': 'версия Jump API',
        'siteSetting': 'настройка сайта [SETTING]',
        'currentProjectId': 'ID текущего проекта',
        'myUsername': 'мой ник',

        'userExists': 'пользователь [USER] существует?',
        'userField': '[FIELD] пользователя [USER]',
        'userFlag': 'пользователь [USER] [FLAG]?',
        'userList': '[LIST] пользователя [USER] (JSON)',
        'isFollowing': '[FOLLOWER] подписан на [TARGET]?',

        'projectExists': 'проект [ID] существует?',
        'projectField': '[FIELD] проекта [ID]',
        'projectForks': 'форки проекта [ID] (JSON)',
        'latestProjects': 'последние проекты (лимит [LIMIT]) (JSON)',
        'featuredList': 'избранные [KIND] (JSON)',

        'studioExists': 'студия [ID] существует?',
        'studioField': '[FIELD] студии [ID]',
        'studioProjects': 'проекты в студии [ID] (JSON)',

        'search': 'найти [KIND] по [QUERY] (лимит [LIMIT]) (JSON)',
        'comments': 'комментарии [TARGET] [ID] (лимит [LIMIT]) (JSON)',
        'avatarFrames': 'рамки аватара (JSON)',

        'jsonLength': 'длина JSON [JSON]',
        'jsonItem': 'элемент #[INDEX] из JSON [JSON]',
        'jsonField': 'поле [KEY] из JSON [JSON]',
        'setCacheTtl': 'время кеша Jump API [SECONDS] сек',
        'clearCache': 'очистить кеш Jump API',
        'lastError': 'последняя ошибка Jump API',

        'm.announcementText': 'текст объявления',
        'm.announcementLink': 'ссылка объявления',
        'm.announcementType': 'тип объявления',
        'm.commentsEnabled': 'комментарии включены?',
        'm.registrationsEnabled': 'регистрация открыта?',
        'm.maintenanceMode': 'режим обслуживания?',

        'm.u.id': 'ID',
        'm.u.username': 'ник',
        'm.u.role': 'роль',
        'm.u.description': 'описание',
        'm.u.joinedAt': 'дата регистрации',
        'm.u.lastActive': 'последний онлайн',
        'm.u.avatarId': 'ID аватара',
        'm.u.avatarUrl': 'ссылка на аватар',
        'm.u.avatarFrame': 'рамка аватара',
        'm.u.recommendedProjectId': 'ID рекомендованного проекта',
        'm.u.projectsCount': 'количество проектов',
        'm.u.followersCount': 'подписчиков',
        'm.u.followingCount': 'подписок',
        'm.u.studiosCount': 'количество студий',
        'm.u.profileUrl': 'ссылка на профиль',
        'm.u.json': 'полный JSON',

        'm.uf.team': 'в команде JumpBlocks',
        'm.uf.owner': 'владелец',
        'm.uf.banned': 'забанен',

        'm.ul.projects': 'проекты',
        'm.ul.studios': 'студии',
        'm.ul.followers': 'подписчики',
        'm.ul.following': 'подписки',
        'm.ul.links': 'ссылки',
        'm.ul.achievements': 'достижения',

        'm.p.name': 'название',
        'm.p.description': 'описание',
        'm.p.authorName': 'ник автора',
        'm.p.authorId': 'ID автора',
        'm.p.views': 'просмотры',
        'm.p.fires': 'огоньки',
        'm.p.forks': 'форки',
        'm.p.studios': 'студий',
        'm.p.fileSize': 'размер (байт)',
        'm.p.thumbnailUrl': 'ссылка на обложку',
        'm.p.uploadedAt': 'дата загрузки',
        'm.p.updatedAt': 'дата обновления',
        'm.p.parentId': 'ID оригинала',
        'm.p.projectUrl': 'ссылка на проект',
        'm.p.json': 'полный JSON',

        'm.s.name': 'название',
        'm.s.description': 'описание',
        'm.s.ownerName': 'ник владельца',
        'm.s.ownerId': 'ID владельца',
        'm.s.projectsCount': 'количество проектов',
        'm.s.commentsCount': 'количество комментариев',
        'm.s.allowProjects': 'открыта для всех?',
        'm.s.thumbnailUrl': 'ссылка на обложку',
        'm.s.createdAt': 'дата создания',
        'm.s.studioUrl': 'ссылка на студию',
        'm.s.json': 'полный JSON',

        'm.k.projects': 'проекты',
        'm.k.studios': 'студии',
        'm.c.projects': 'проекта',
        'm.c.users': 'пользователя',
        'm.c.studios': 'студии'
    };

    const isRussian = () => {
        try {
            if (Scratch.translate && Scratch.translate.language) {
                return String(Scratch.translate.language).toLowerCase().startsWith('ru');
            }
            if (typeof localStorage !== 'undefined') {
                const saved = localStorage.getItem('tw:language');
                if (saved) return saved.toLowerCase().startsWith('ru');
            }
            if (typeof navigator !== 'undefined' && navigator.language) {
                return navigator.language.toLowerCase().startsWith('ru');
            }
        } catch (_) {
            // ignore in restricted contexts
        }
        return false;
    };

    const t = (key, en) => {
        if (Scratch.translate) {
            try {
                const res = Scratch.translate({id: key, default: en});
                if (res && res !== en) return res;
            } catch (_) {
                // fallback below
            }
        }
        return isRussian() && RU_STRINGS[key] ? RU_STRINGS[key] : en;
    };

    if (Scratch.translate && typeof Scratch.translate.setup === 'function') {
        try {
            Scratch.translate.setup({ru: RU_STRINGS});
        } catch (_) {
            // ignore
        }
    }

    const Cast = Scratch.Cast;
    const doFetch = (url, opts) => {
        if (typeof Scratch.fetch === 'function') {
            return Scratch.fetch(url, opts);
        }
        return fetch(url, opts);
    };

    const toStr = v => (v === null || v === undefined ? '' : String(v));
    const toNum = v => {
        const n = Number(v);
        return Number.isFinite(n) ? n : 0;
    };
    const clampLimit = (v, def = 10, max = 100) => {
        const n = Math.floor(Number(v));
        if (!Number.isFinite(n) || n < 1) return def;
        return Math.min(n, max);
    };
    const parsePositiveInt = v => {
        const s = String(v).trim();
        if (!/^\d+$/.test(s)) return null;
        const n = Number(s);
        return n > 0 ? n : null;
    };

    class JumpAPI {
        constructor () {
            this._cache = new Map();
            this._inflight = new Map();
            this._ttlMs = 30000;
            this._maxCacheEntries = 300;
            this._lastError = '';
        }

        _setCache (key, value) {
            if (this._ttlMs <= 0) return;
            if (this._cache.size >= this._maxCacheEntries) {
                const oldestKey = this._cache.keys().next().value;
                if (oldestKey !== undefined) this._cache.delete(oldestKey);
            }
            this._cache.set(key, {value, expires: Date.now() + this._ttlMs});
        }

        async _get (path, bypassCache = false) {
            const now = Date.now();
            if (!bypassCache && this._ttlMs > 0) {
                const hit = this._cache.get(path);
                if (hit && hit.expires > now) {
                    return hit.value;
                }
                if (hit) this._cache.delete(path);
            }

            if (this._inflight.has(path)) {
                return this._inflight.get(path);
            }

            const promise = (async () => {
                const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
                const timer = controller ? setTimeout(() => controller.abort(), 10000) : null;
                try {
                    const res = await doFetch(API_BASE + path, {
                        method: 'GET',
                        headers: {
                            apikey: ANON_KEY,
                            Accept: 'application/json'
                        },
                        signal: controller ? controller.signal : undefined
                    });
                    let data = null;
                    try {
                        data = await res.json();
                    } catch (_) {
                        data = null;
                    }
                    if (!res.ok) {
                        const msg = (data && (data.error || data.message)) ? (data.error || data.message) : `HTTP ${res.status}`;
                        this._lastError = `${path}: ${msg}`;
                        return null;
                    }
                    this._lastError = '';
                    this._setCache(path, data);
                    return data;
                } catch (err) {
                    this._lastError = `${path}: ${err && err.message ? err.message : String(err)}`;
                    return null;
                } finally {
                    if (timer) clearTimeout(timer);
                    this._inflight.delete(path);
                }
            })();

            this._inflight.set(path, promise);
            return promise;
        }

        async _getUser (userRef) {
            const q = String(userRef).trim();
            if (!q) return null;
            const data = await this._get(`/users/profiles/${encodeURIComponent(q)}`);
            return (data && data.ok && data.user) ? data.user : null;
        }

        async _getProject (idRef) {
            const id = parsePositiveInt(idRef);
            if (!id) return null;
            const data = await this._get(`/projects/${id}`);
            return (data && data.ok && data.project) ? data.project : null;
        }

        async _getStudio (idRef) {
            const id = parsePositiveInt(idRef);
            if (!id) return null;
            const data = await this._get(`/studios/${id}`);
            return (data && data.ok && data.studio) ? data.studio : null;
        }

        getInfo () {
            return {
                id: 'jumpapi',
                name: t('_name', 'Jump API'),
                color1: '#1f7a4c',
                color2: '#17613c',
                color3: '#10472b',
                menuIconURI: ICON_SVG,
                blockIconURI: ICON_SVG,
                blocks: [
                    {blockType: Scratch.BlockType.LABEL, text: t('_lbl_platform', 'Platform & Server')},
                    {
                        opcode: 'isOnline',
                        blockType: Scratch.BlockType.BOOLEAN,
                        text: t('isOnline', 'is Jump API online?')
                    },
                    {
                        opcode: 'apiVersion',
                        blockType: Scratch.BlockType.REPORTER,
                        text: t('apiVersion', 'Jump API version')
                    },
                    {
                        opcode: 'siteSetting',
                        blockType: Scratch.BlockType.REPORTER,
                        text: t('siteSetting', 'site setting [SETTING]'),
                        arguments: {
                            SETTING: {
                                type: Scratch.ArgumentType.STRING,
                                menu: 'siteSettingMenu',
                                defaultValue: 'announcementText'
                            }
                        }
                    },
                    {
                        opcode: 'currentProjectId',
                        blockType: Scratch.BlockType.REPORTER,
                        text: t('currentProjectId', 'current project ID')
                    },
                    {
                        opcode: 'myUsername',
                        blockType: Scratch.BlockType.REPORTER,
                        text: t('myUsername', 'my username')
                    },

                    {blockType: Scratch.BlockType.LABEL, text: t('_lbl_users', 'Users')},
                    {
                        opcode: 'userExists',
                        blockType: Scratch.BlockType.BOOLEAN,
                        text: t('userExists', 'does user [USER] exist?'),
                        arguments: {
                            USER: {type: Scratch.ArgumentType.STRING, defaultValue: 'ABDev'}
                        }
                    },
                    {
                        opcode: 'userField',
                        blockType: Scratch.BlockType.REPORTER,
                        text: t('userField', '[FIELD] of user [USER]'),
                        arguments: {
                            FIELD: {type: Scratch.ArgumentType.STRING, menu: 'userFieldMenu', defaultValue: 'id'},
                            USER: {type: Scratch.ArgumentType.STRING, defaultValue: 'ABDev'}
                        }
                    },
                    {
                        opcode: 'userFlag',
                        blockType: Scratch.BlockType.BOOLEAN,
                        text: t('userFlag', 'is user [USER] [FLAG]?'),
                        arguments: {
                            USER: {type: Scratch.ArgumentType.STRING, defaultValue: 'ABDev'},
                            FLAG: {type: Scratch.ArgumentType.STRING, menu: 'userFlagMenu', defaultValue: 'team'}
                        }
                    },
                    {
                        opcode: 'userList',
                        blockType: Scratch.BlockType.REPORTER,
                        text: t('userList', '[LIST] of user [USER] (JSON)'),
                        arguments: {
                            LIST: {type: Scratch.ArgumentType.STRING, menu: 'userListMenu', defaultValue: 'projects'},
                            USER: {type: Scratch.ArgumentType.STRING, defaultValue: 'ABDev'}
                        }
                    },
                    {
                        opcode: 'isFollowing',
                        blockType: Scratch.BlockType.BOOLEAN,
                        text: t('isFollowing', 'is [FOLLOWER] following [TARGET]?'),
                        arguments: {
                            FOLLOWER: {type: Scratch.ArgumentType.STRING, defaultValue: 'MaksimPRO'},
                            TARGET: {type: Scratch.ArgumentType.STRING, defaultValue: 'ABDev'}
                        }
                    },

                    {blockType: Scratch.BlockType.LABEL, text: t('_lbl_projects', 'Projects')},
                    {
                        opcode: 'projectExists',
                        blockType: Scratch.BlockType.BOOLEAN,
                        text: t('projectExists', 'does project [ID] exist?'),
                        arguments: {
                            ID: {type: Scratch.ArgumentType.STRING, defaultValue: '1'}
                        }
                    },
                    {
                        opcode: 'projectField',
                        blockType: Scratch.BlockType.REPORTER,
                        text: t('projectField', '[FIELD] of project [ID]'),
                        arguments: {
                            FIELD: {type: Scratch.ArgumentType.STRING, menu: 'projectFieldMenu', defaultValue: 'name'},
                            ID: {type: Scratch.ArgumentType.STRING, defaultValue: '1'}
                        }
                    },
                    {
                        opcode: 'projectForks',
                        blockType: Scratch.BlockType.REPORTER,
                        text: t('projectForks', 'forks of project [ID] (JSON)'),
                        arguments: {
                            ID: {type: Scratch.ArgumentType.STRING, defaultValue: '1'}
                        }
                    },
                    {
                        opcode: 'latestProjects',
                        blockType: Scratch.BlockType.REPORTER,
                        text: t('latestProjects', 'latest projects (limit [LIMIT]) (JSON)'),
                        arguments: {
                            LIMIT: {type: Scratch.ArgumentType.NUMBER, defaultValue: 10}
                        }
                    },
                    {
                        opcode: 'featuredList',
                        blockType: Scratch.BlockType.REPORTER,
                        text: t('featuredList', 'featured [KIND] (JSON)'),
                        arguments: {
                            KIND: {type: Scratch.ArgumentType.STRING, menu: 'kindMenu', defaultValue: 'projects'}
                        }
                    },

                    {blockType: Scratch.BlockType.LABEL, text: t('_lbl_studios', 'Studios')},
                    {
                        opcode: 'studioExists',
                        blockType: Scratch.BlockType.BOOLEAN,
                        text: t('studioExists', 'does studio [ID] exist?'),
                        arguments: {
                            ID: {type: Scratch.ArgumentType.STRING, defaultValue: '1'}
                        }
                    },
                    {
                        opcode: 'studioField',
                        blockType: Scratch.BlockType.REPORTER,
                        text: t('studioField', '[FIELD] of studio [ID]'),
                        arguments: {
                            FIELD: {type: Scratch.ArgumentType.STRING, menu: 'studioFieldMenu', defaultValue: 'name'},
                            ID: {type: Scratch.ArgumentType.STRING, defaultValue: '1'}
                        }
                    },
                    {
                        opcode: 'studioProjects',
                        blockType: Scratch.BlockType.REPORTER,
                        text: t('studioProjects', 'projects in studio [ID] (JSON)'),
                        arguments: {
                            ID: {type: Scratch.ArgumentType.STRING, defaultValue: '1'}
                        }
                    },

                    {blockType: Scratch.BlockType.LABEL, text: t('_lbl_discover', 'Search & Comments')},
                    {
                        opcode: 'search',
                        blockType: Scratch.BlockType.REPORTER,
                        text: t('search', 'search [KIND] for [QUERY] (limit [LIMIT]) (JSON)'),
                        arguments: {
                            KIND: {type: Scratch.ArgumentType.STRING, menu: 'kindMenu', defaultValue: 'projects'},
                            QUERY: {type: Scratch.ArgumentType.STRING, defaultValue: 'Jump'},
                            LIMIT: {type: Scratch.ArgumentType.NUMBER, defaultValue: 10}
                        }
                    },
                    {
                        opcode: 'comments',
                        blockType: Scratch.BlockType.REPORTER,
                        text: t('comments', 'comments on [TARGET] [ID] (limit [LIMIT]) (JSON)'),
                        arguments: {
                            TARGET: {type: Scratch.ArgumentType.STRING, menu: 'commentTargetMenu', defaultValue: 'projects'},
                            ID: {type: Scratch.ArgumentType.STRING, defaultValue: '1'},
                            LIMIT: {type: Scratch.ArgumentType.NUMBER, defaultValue: 20}
                        }
                    },
                    {
                        opcode: 'avatarFrames',
                        blockType: Scratch.BlockType.REPORTER,
                        text: t('avatarFrames', 'avatar frames (JSON)')
                    },

                    {blockType: Scratch.BlockType.LABEL, text: t('_lbl_tools', 'JSON & Cache')},
                    {
                        opcode: 'jsonLength',
                        blockType: Scratch.BlockType.REPORTER,
                        text: t('jsonLength', 'length of JSON [JSON]'),
                        arguments: {
                            JSON: {type: Scratch.ArgumentType.STRING, defaultValue: '[]'}
                        }
                    },
                    {
                        opcode: 'jsonItem',
                        blockType: Scratch.BlockType.REPORTER,
                        text: t('jsonItem', 'item #[INDEX] of JSON [JSON]'),
                        arguments: {
                            INDEX: {type: Scratch.ArgumentType.NUMBER, defaultValue: 1},
                            JSON: {type: Scratch.ArgumentType.STRING, defaultValue: '["a","b"]'}
                        }
                    },
                    {
                        opcode: 'jsonField',
                        blockType: Scratch.BlockType.REPORTER,
                        text: t('jsonField', 'field [KEY] of JSON [JSON]'),
                        arguments: {
                            KEY: {type: Scratch.ArgumentType.STRING, defaultValue: 'name'},
                            JSON: {type: Scratch.ArgumentType.STRING, defaultValue: '{"name":"JumpBlocks"}'}
                        }
                    },
                    {
                        opcode: 'setCacheTtl',
                        blockType: Scratch.BlockType.COMMAND,
                        text: t('setCacheTtl', 'set Jump API cache to [SECONDS] sec'),
                        arguments: {
                            SECONDS: {type: Scratch.ArgumentType.NUMBER, defaultValue: 30}
                        }
                    },
                    {
                        opcode: 'clearCache',
                        blockType: Scratch.BlockType.COMMAND,
                        text: t('clearCache', 'clear Jump API cache')
                    },
                    {
                        opcode: 'lastError',
                        blockType: Scratch.BlockType.REPORTER,
                        text: t('lastError', 'last Jump API error')
                    }
                ],
                menus: {
                    siteSettingMenu: {
                        acceptReporters: true,
                        items: [
                            {text: t('m.announcementText', 'announcement text'), value: 'announcementText'},
                            {text: t('m.announcementLink', 'announcement link'), value: 'announcementLink'},
                            {text: t('m.announcementType', 'announcement type'), value: 'announcementType'},
                            {text: t('m.commentsEnabled', 'comments enabled?'), value: 'commentsEnabled'},
                            {text: t('m.registrationsEnabled', 'registrations enabled?'), value: 'registrationsEnabled'},
                            {text: t('m.maintenanceMode', 'maintenance mode?'), value: 'maintenanceMode'}
                        ]
                    },
                    userFieldMenu: {
                        acceptReporters: true,
                        items: [
                            {text: t('m.u.id', 'ID'), value: 'id'},
                            {text: t('m.u.username', 'username'), value: 'username'},
                            {text: t('m.u.role', 'role'), value: 'role'},
                            {text: t('m.u.description', 'description'), value: 'description'},
                            {text: t('m.u.joinedAt', 'joined date'), value: 'joinedAt'},
                            {text: t('m.u.lastActive', 'last active'), value: 'lastActive'},
                            {text: t('m.u.avatarId', 'avatar ID'), value: 'avatarId'},
                            {text: t('m.u.avatarUrl', 'avatar URL'), value: 'avatarUrl'},
                            {text: t('m.u.avatarFrame', 'avatar frame'), value: 'avatarFrame'},
                            {text: t('m.u.recommendedProjectId', 'recommended project ID'), value: 'recommendedProjectId'},
                            {text: t('m.u.projectsCount', 'projects count'), value: 'projectsCount'},
                            {text: t('m.u.followersCount', 'followers count'), value: 'followersCount'},
                            {text: t('m.u.followingCount', 'following count'), value: 'followingCount'},
                            {text: t('m.u.studiosCount', 'studios count'), value: 'studiosCount'},
                            {text: t('m.u.profileUrl', 'profile URL'), value: 'profileUrl'},
                            {text: t('m.u.json', 'full JSON'), value: 'json'}
                        ]
                    },
                    userFlagMenu: {
                        acceptReporters: true,
                        items: [
                            {text: t('m.uf.team', 'on JumpBlocks Team'), value: 'team'},
                            {text: t('m.uf.owner', 'owner'), value: 'owner'},
                            {text: t('m.uf.banned', 'banned'), value: 'banned'}
                        ]
                    },
                    userListMenu: {
                        acceptReporters: true,
                        items: [
                            {text: t('m.ul.projects', 'projects'), value: 'projects'},
                            {text: t('m.ul.studios', 'studios'), value: 'studios'},
                            {text: t('m.ul.followers', 'followers'), value: 'followers'},
                            {text: t('m.ul.following', 'following'), value: 'following'},
                            {text: t('m.ul.links', 'links'), value: 'links'},
                            {text: t('m.ul.achievements', 'achievements'), value: 'achievements'}
                        ]
                    },
                    projectFieldMenu: {
                        acceptReporters: true,
                        items: [
                            {text: t('m.p.name', 'name'), value: 'name'},
                            {text: t('m.p.description', 'description'), value: 'description'},
                            {text: t('m.p.authorName', 'author username'), value: 'authorName'},
                            {text: t('m.p.authorId', 'author ID'), value: 'authorId'},
                            {text: t('m.p.views', 'views'), value: 'views'},
                            {text: t('m.p.fires', 'fires'), value: 'fires'},
                            {text: t('m.p.forks', 'forks'), value: 'forks'},
                            {text: t('m.p.studios', 'studios count'), value: 'studios'},
                            {text: t('m.p.fileSize', 'file size (bytes)'), value: 'fileSize'},
                            {text: t('m.p.thumbnailUrl', 'thumbnail URL'), value: 'thumbnailUrl'},
                            {text: t('m.p.uploadedAt', 'uploaded date'), value: 'uploadedAt'},
                            {text: t('m.p.updatedAt', 'updated date'), value: 'updatedAt'},
                            {text: t('m.p.parentId', 'parent project ID'), value: 'parentId'},
                            {text: t('m.p.projectUrl', 'project URL'), value: 'projectUrl'},
                            {text: t('m.p.json', 'full JSON'), value: 'json'}
                        ]
                    },
                    studioFieldMenu: {
                        acceptReporters: true,
                        items: [
                            {text: t('m.s.name', 'name'), value: 'name'},
                            {text: t('m.s.description', 'description'), value: 'description'},
                            {text: t('m.s.ownerName', 'owner username'), value: 'ownerName'},
                            {text: t('m.s.ownerId', 'owner ID'), value: 'ownerId'},
                            {text: t('m.s.projectsCount', 'projects count'), value: 'projectsCount'},
                            {text: t('m.s.commentsCount', 'comments count'), value: 'commentsCount'},
                            {text: t('m.s.allowProjects', 'open to everyone?'), value: 'allowProjects'},
                            {text: t('m.s.thumbnailUrl', 'thumbnail URL'), value: 'thumbnailUrl'},
                            {text: t('m.s.createdAt', 'created date'), value: 'createdAt'},
                            {text: t('m.s.studioUrl', 'studio URL'), value: 'studioUrl'},
                            {text: t('m.s.json', 'full JSON'), value: 'json'}
                        ]
                    },
                    kindMenu: {
                        acceptReporters: true,
                        items: [
                            {text: t('m.k.projects', 'projects'), value: 'projects'},
                            {text: t('m.k.studios', 'studios'), value: 'studios'}
                        ]
                    },
                    commentTargetMenu: {
                        acceptReporters: true,
                        items: [
                            {text: t('m.c.projects', 'project'), value: 'projects'},
                            {text: t('m.c.users', 'user'), value: 'users'},
                            {text: t('m.c.studios', 'studio'), value: 'studios'}
                        ]
                    }
                }
            };
        }

        // --- Platform ---
        async isOnline () {
            const data = await this._get('/', true);
            return Boolean(data && data.ok);
        }

        async apiVersion () {
            const data = await this._get('/');
            return data && data.version ? String(data.version) : '';
        }

        async siteSetting (args) {
            const key = Cast.toString(args.SETTING);
            const data = await this._get('/site/settings');
            const s = data && data.ok && data.settings ? data.settings : null;
            if (!s || !(key in s)) return '';
            const val = s[key];
            return typeof val === 'boolean' ? val : toStr(val);
        }

        currentProjectId () {
            try {
                if (typeof window === 'undefined' || !window.location) return '';
                const hash = window.location.hash.replace(/^#/, '').trim();
                const path = window.location.pathname || '';
                if (/^\d+$/.test(hash) && !path.includes('/user') && !path.includes('/studio')) {
                    return hash;
                }
                const params = new URLSearchParams(window.location.search);
                const id = params.get('id') || params.get('project_id');
                if (id && /^\d+$/.test(id)) return id;
            } catch (_) {
                // ignore
            }
            return '';
        }

        myUsername (_args, util) {
            try {
                if (util && util.ioQuery) {
                    const name = util.ioQuery('userData', 'getUsername');
                    return toStr(name);
                }
                if (Scratch.vm && Scratch.vm.runtime && Scratch.vm.runtime.ioDevices && Scratch.vm.runtime.ioDevices.userData) {
                    return toStr(Scratch.vm.runtime.ioDevices.userData.getUsername());
                }
            } catch (_) {
                // ignore
            }
            return '';
        }

        // --- Users ---
        async userExists (args) {
            const u = await this._getUser(Cast.toString(args.USER));
            return Boolean(u);
        }

        async userField (args) {
            const field = Cast.toString(args.FIELD);
            const u = await this._getUser(Cast.toString(args.USER));
            if (!u) return '';
            const p = u.profile || {};
            const st = p.stats || {};
            switch (field) {
                case 'id': return toNum(u.id);
                case 'username': return toStr(u.username);
                case 'role': return toStr(u.role);
                case 'description': return toStr(p.description);
                case 'joinedAt': return toStr(u.joinedAt);
                case 'lastActive': return toStr(u.lastActive);
                case 'avatarId': return toNum(p.avatarId);
                case 'avatarUrl': return p.avatarId ? `${API_BASE}/users/avatars/${p.avatarId}` : '';
                case 'avatarFrame': return toStr(p.avatarFrame);
                case 'recommendedProjectId': return p.recommendedProject && p.recommendedProject.id ? toNum(p.recommendedProject.id) : '';
                case 'projectsCount': return toNum(st.projects);
                case 'followersCount': return toNum(st.followers);
                case 'followingCount': return toNum(st.following);
                case 'studiosCount': return toNum(st.studios);
                case 'profileUrl': return `${SITE_BASE}/user#${u.id}`;
                case 'json': return JSON.stringify(u);
                default: return '';
            }
        }

        async userFlag (args) {
            const flag = Cast.toString(args.FLAG);
            const u = await this._getUser(Cast.toString(args.USER));
            if (!u) return false;
            switch (flag) {
                case 'team': return Boolean(u.isOwner || u.role === 'dashteam' || u.role === 'dt-moderator');
                case 'owner': return Boolean(u.isOwner);
                case 'banned': return Boolean(u.banned);
                default: return false;
            }
        }

        async userList (args) {
            const list = Cast.toString(args.LIST);
            const ref = Cast.toString(args.USER).trim();
            if (!ref) return '[]';
            if (list === 'links' || list === 'achievements') {
                const u = await this._getUser(ref);
                return JSON.stringify((u && u.profile && Array.isArray(u.profile[list])) ? u.profile[list] : []);
            }
            if (list === 'projects' || list === 'studios' || list === 'followers' || list === 'following') {
                const data = await this._get(`/users/profiles/${encodeURIComponent(ref)}/${list}?limit=50&offset=0`);
                return JSON.stringify((data && data.ok && Array.isArray(data[list])) ? data[list] : []);
            }
            return '[]';
        }

        async isFollowing (args) {
            const follower = Cast.toString(args.FOLLOWER).trim().toLowerCase();
            const target = Cast.toString(args.TARGET).trim();
            if (!follower || !target) return false;
            const data = await this._get(`/users/profiles/${encodeURIComponent(target)}/followers?limit=200&offset=0`);
            if (!data || !data.ok || !Array.isArray(data.followers)) return false;
            return data.followers.some(u =>
                String(u.username || '').toLowerCase() === follower || String(u.id) === follower
            );
        }

        // --- Projects ---
        async projectExists (args) {
            const p = await this._getProject(args.ID);
            return Boolean(p);
        }

        async projectField (args) {
            const field = Cast.toString(args.FIELD);
            const p = await this._getProject(args.ID);
            if (!p) return '';
            const st = p.stats || {};
            const a = p.author || {};
            switch (field) {
                case 'name': return toStr(p.name);
                case 'description': return toStr(p.description);
                case 'authorName': return toStr(a.username);
                case 'authorId': return a.id ? toNum(a.id) : '';
                case 'views': return toNum(st.views);
                case 'fires': return toNum(st.fires);
                case 'forks': return toNum(st.forks);
                case 'studios': return toNum(st.studios);
                case 'fileSize': return toNum(p.fileSize);
                case 'thumbnailUrl': return p.thumbnailId ? `${API_BASE}/projects/thumbnails/${p.thumbnailId}` : '';
                case 'uploadedAt': return toStr(p.uploadedAt);
                case 'updatedAt': return toStr(p.updatedAt);
                case 'parentId': return p.parentId ? toNum(p.parentId) : '';
                case 'projectUrl': return `${SITE_BASE}/#${p.id}`;
                case 'json': return JSON.stringify(p);
                default: return '';
            }
        }

        async projectForks (args) {
            const id = parsePositiveInt(args.ID);
            if (!id) return '[]';
            const data = await this._get(`/projects/${id}/forks?limit=50`);
            return JSON.stringify((data && data.ok && Array.isArray(data.forks)) ? data.forks : []);
        }

        async latestProjects (args) {
            const limit = clampLimit(args.LIMIT, 10, 50);
            const data = await this._get(`/projects/latest?limit=${limit}`);
            return JSON.stringify((data && data.ok && Array.isArray(data.projects)) ? data.projects : []);
        }

        async featuredList (args) {
            const kind = Cast.toString(args.KIND) === 'studios' ? 'studios' : 'projects';
            const data = await this._get(`/featured/${kind}`);
            return JSON.stringify((data && data.ok && Array.isArray(data[kind])) ? data[kind] : []);
        }

        // --- Studios ---
        async studioExists (args) {
            const s = await this._getStudio(args.ID);
            return Boolean(s);
        }

        async studioField (args) {
            const field = Cast.toString(args.FIELD);
            const s = await this._getStudio(args.ID);
            if (!s) return '';
            const o = s.owner || {};
            switch (field) {
                case 'name': return toStr(s.name);
                case 'description': return toStr(s.description);
                case 'ownerName': return toStr(o.username);
                case 'ownerId': return o.id ? toNum(o.id) : '';
                case 'projectsCount': return toNum(s.projectsCount);
                case 'commentsCount': return toNum(s.commentsCount);
                case 'allowProjects': return Boolean(s.allowProjects);
                case 'thumbnailUrl': return s.thumbnailId ? `${API_BASE}/studios/thumbnails/${s.thumbnailId}` : '';
                case 'createdAt': return toStr(s.createdAt);
                case 'studioUrl': return `${SITE_BASE}/studio#${s.id}`;
                case 'json': return JSON.stringify(s);
                default: return '';
            }
        }

        async studioProjects (args) {
            const id = parsePositiveInt(args.ID);
            if (!id) return '[]';
            const data = await this._get(`/studios/${id}/projects?limit=50`);
            return JSON.stringify((data && data.ok && Array.isArray(data.projects)) ? data.projects : []);
        }

        // --- Search & Comments ---
        async search (args) {
            const kind = Cast.toString(args.KIND) === 'studios' ? 'studios' : 'projects';
            const query = Cast.toString(args.QUERY).trim();
            if (!query) return '[]';
            const limit = clampLimit(args.LIMIT, 10, 50);
            const data = await this._get(`/search/${kind}?q=${encodeURIComponent(query)}&limit=${limit}`);
            return JSON.stringify((data && data.ok && Array.isArray(data.results)) ? data.results : []);
        }

        async comments (args) {
            const rawTarget = Cast.toString(args.TARGET);
            const target = (rawTarget === 'users' || rawTarget === 'studios') ? rawTarget : 'projects';
            const limit = clampLimit(args.LIMIT, 20, 50);
            let numId = parsePositiveInt(args.ID);
            if (!numId && target === 'users') {
                const u = await this._getUser(Cast.toString(args.ID));
                if (u && u.id) numId = u.id;
            }
            if (!numId) return '[]';
            const data = await this._get(`/${target}/${numId}/comments?limit=${limit}`);
            return JSON.stringify((data && data.ok && Array.isArray(data.comments)) ? data.comments : []);
        }

        async avatarFrames () {
            const data = await this._get('/avatar-frames');
            return JSON.stringify((data && data.ok && Array.isArray(data.avatarFrames)) ? data.avatarFrames : []);
        }

        // --- JSON & Cache helpers ---
        jsonLength (args) {
            try {
                const parsed = JSON.parse(Cast.toString(args.JSON));
                if (Array.isArray(parsed)) return parsed.length;
                if (parsed && typeof parsed === 'object') return Object.keys(parsed).length;
            } catch (_) {
                // ignore
            }
            return 0;
        }

        jsonItem (args) {
            try {
                const parsed = JSON.parse(Cast.toString(args.JSON));
                const idx = Math.floor(Number(args.INDEX)) - 1;
                if (Array.isArray(parsed) && idx >= 0 && idx < parsed.length) {
                    const v = parsed[idx];
                    return (v !== null && typeof v === 'object') ? JSON.stringify(v) : toStr(v);
                }
            } catch (_) {
                // ignore
            }
            return '';
        }

        jsonField (args) {
            try {
                const parsed = JSON.parse(Cast.toString(args.JSON));
                const path = Cast.toString(args.KEY).split('.');
                let cur = parsed;
                for (const part of path) {
                    if (cur === null || cur === undefined || typeof cur !== 'object') return '';
                    if (!Object.prototype.hasOwnProperty.call(cur, part)) return '';
                    cur = cur[part];
                }
                if (cur === null || cur === undefined) return '';
                return typeof cur === 'object' ? JSON.stringify(cur) : toStr(cur);
            } catch (_) {
                // ignore
            }
            return '';
        }

        setCacheTtl (args) {
            const sec = Number(args.SECONDS);
            if (!Number.isFinite(sec)) return;
            this._ttlMs = Math.max(0, Math.min(3600, sec)) * 1000;
            if (this._ttlMs === 0) this._cache.clear();
        }

        clearCache () {
            this._cache.clear();
        }

        lastError () {
            return this._lastError;
        }
    }

    Scratch.extensions.register(new JumpAPI());
})(Scratch);
