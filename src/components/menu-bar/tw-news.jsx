import React from 'react';
import PropTypes from 'prop-types';
import bindAll from 'lodash.bindall';
import {APP_NAME} from '../../lib/brand';
import {isScratchDesktop} from '../../lib/isScratchDesktop';
import CloseButton from '../close-button/close-button.jsx';
import * as styles from './tw-news.css';
import {isNewYearMode} from '../dash-new-year-mode/new-year-mode.jsx';
import {requestDashApi} from '../../lib/dash-api.js';
import {isRussian} from '../jb-coming-soon/coming-soon.js';
import {buildSwitchUrl} from '../../lib/jb-beta-console.js';

const getIsClosedInLocalStorage = (key, id) => {
    try {
        return localStorage.getItem(key) === id;
    } catch (e) {
        return false;
    }
};

const markAsClosedInLocalStorage = (key, id) => {
    try {
        localStorage.setItem(key, id);
    } catch (e) {
        // ignore
    }
};

const isSafeHref = url => {
    if (!url || typeof url !== 'string') return false;
    const trimmed = url.trim();
    return /^https?:\/\//i.test(trimmed) || trimmed.startsWith('/') || trimmed.startsWith('./');
};

const isNewYearSeason = () => {
    const now = new Date();
    return (now.getMonth() === 11 && now.getDate() >= 1) || (now.getMonth() === 0 && now.getDate() <= 10);
};

let cachedAnnouncementPromise = null;
const fetchAnnouncement = () => {
    if (!cachedAnnouncementPromise) {
        cachedAnnouncementPromise = requestDashApi('/site/settings')
            .then(r => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
            .then(d => d?.settings || null)
            .catch(() => {
                // Reset cache on failure so later pages can retry
                cachedAnnouncementPromise = null;
                return null;
            });
    }
    return cachedAnnouncementPromise;
};

const BANNER_COLORS = {
    info: '#2e703f',
    success: '#357e46',
    warning: '#b4690e',
    danger: '#b42318'
};

class TWNews extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handleToggleNewYearMode',
            'handleClose',
            'handleCloseAnnouncement'
        ]);
        this._mounted = false;
        this.state = {
            closed: getIsClosedInLocalStorage(props.item, props.id),
            announcement: null,
            announcementClosed: false
        };
    }
    componentDidMount () {
        this._mounted = true;
        if (this.props.id === 'site-announcement' && !isScratchDesktop()) {
            fetchAnnouncement().then(settings => {
                if (!this._mounted) return;
                if (settings && settings.announcementText) {
                    const closed = getIsClosedInLocalStorage('jb:announcement-closed', settings.announcementText);
                    this.setState({announcement: settings, announcementClosed: closed});
                }
            });
        }
    }
    componentWillUnmount () {
        this._mounted = false;
    }
    handleToggleNewYearMode () {
        try {
            localStorage.setItem('dash-new-year-mode', isNewYearMode() ? 'false' : 'true');
        } catch (e) {
            // ignore
        }
        window.location.reload();
    }
    handleClose () {
        markAsClosedInLocalStorage(this.props.item, this.props.id);
        this.setState({
            closed: true
        }, () => {
            window.dispatchEvent(new Event('resize'));
        });
    }
    handleCloseAnnouncement () {
        const text = this.state.announcement?.announcementText || '';
        if (text) markAsClosedInLocalStorage('jb:announcement-closed', text);
        this.setState({announcementClosed: true}, () => {
            window.dispatchEvent(new Event('resize'));
        });
    }
    render () {
        if (isScratchDesktop()) {
            return null;
        }
        const ru = isRussian();
        if (this.props.id === 'site-announcement') {
            const {announcement, announcementClosed} = this.state;
            if (!announcement || !announcement.announcementText || announcementClosed) {
                return null;
            }
            const bg = BANNER_COLORS[announcement.announcementType] || BANNER_COLORS.info;
            const safeLink = isSafeHref(announcement.announcementLink) ? announcement.announcementLink.trim() : '';
            return (
                <div
                    className={styles.news}
                    style={{background: bg}}
                >
                    <div className={styles.content}>
                        <div className={styles.text}>
                            {announcement.announcementText}
                            {safeLink && (
                                <>
                                    {' '}
                                    <a
                                        href={safeLink}
                                        target={/^https?:\/\//i.test(safeLink) ? '_blank' : undefined}
                                        rel={/^https?:\/\//i.test(safeLink) ? 'noreferrer' : undefined}
                                    >
                                        {ru ? 'Подробнее →' : 'Learn more →'}
                                    </a>
                                </>
                            )}
                        </div>
                    </div>
                    <CloseButton
                        className={styles.close}
                        onClick={this.handleCloseAnnouncement}
                    />
                </div>
            );
        }
        if (this.state.closed) {
            return null;
        }
        if (this.props.id === 'dev-version') {
            const prodUrl = buildSwitchUrl('prod');
            return (
                <div
                    className={styles.news}
                    style={{background: '#1f4d28', borderBottom: '2px solid #a9de6b'}}
                >
                    <div className={styles.content}>
                        <div className={styles.text}>
                            {ru ?
                                `Бета-версия ${APP_NAME}. Принять в прод: acceptBeta() в консоли (F12). ` :
                                `This is the beta preview of ${APP_NAME}. Promote to prod: run acceptBeta() in console (F12). `}
                            <a href={prodUrl}>
                                {ru ? 'Основной сайт →' : 'Main site →'}
                            </a>
                        </div>
                    </div>
                    <CloseButton
                        className={styles.close}
                        onClick={this.handleClose}
                    />
                </div>
            );
        }
        if (this.props.id === 'new-year' && isNewYearSeason()) {
            const nyOn = isNewYearMode();
            return (
                <div className={styles.news}>
                    <div className={styles.content}>
                        <div className={styles.text}>
                            {ru ?
                                `С Новым годом от ${APP_NAME}! ` :
                                `Happy New Year from ${APP_NAME}! `}
                            <button
                                onClick={this.handleToggleNewYearMode}
                                className={styles.linkStyle}
                            >
                                {ru ?
                                    (nyOn ? 'Выключить гирлянду.' : 'Включить новогодний режим.') :
                                    (nyOn ? 'Switch to normal mode.' : 'Switch to new year mode.')}
                            </button>
                        </div>
                    </div>
                    <CloseButton
                        className={styles.close}
                        onClick={this.handleClose}
                    />
                </div>
            );
        }
        return null;
    }
}

TWNews.propTypes = {
    id: PropTypes.string.isRequired,
    item: PropTypes.string.isRequired
};

export default TWNews;
