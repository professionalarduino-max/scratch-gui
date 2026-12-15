import React from 'react';
import PropTypes from 'prop-types';
import bindAll from 'lodash.bindall';
import {APP_NAME} from '../../lib/brand';
import {isScratchDesktop} from '../../lib/isScratchDesktop';
import CloseButton from '../close-button/close-button.jsx';
import * as styles from './tw-news.css';
import {isNewYearMode} from '../dash-new-year-mode/new-year-mode.jsx';
import {requestDashApi} from '../../lib/dash-api.js';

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

let cachedAnnouncementPromise = null;
const fetchAnnouncement = () => {
    if (!cachedAnnouncementPromise) {
        cachedAnnouncementPromise = requestDashApi('/site/settings')
            .then(r => (r.ok ? r.json() : null))
            .then(d => d?.settings || null)
            .catch(() => null);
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
        this.state = {
            closed: getIsClosedInLocalStorage(props.item, props.id),
            announcement: null,
            announcementClosed: false
        };
    }
    componentDidMount () {
        if (this.props.id === 'site-announcement' && !isScratchDesktop()) {
            fetchAnnouncement().then(settings => {
                if (settings && settings.announcementText) {
                    const closed = getIsClosedInLocalStorage('jb:announcement-closed', settings.announcementText);
                    this.setState({announcement: settings, announcementClosed: closed});
                }
            });
        }
    }
    handleToggleNewYearMode () {
        if (isNewYearMode()) {
            localStorage.setItem('dash-new-year-mode', false);
        } else {
            localStorage.setItem('dash-new-year-mode', true);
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
        if (this.props.id === 'site-announcement') {
            const {announcement, announcementClosed} = this.state;
            if (!announcement || !announcement.announcementText || announcementClosed) {
                return null;
            }
            const bg = BANNER_COLORS[announcement.announcementType] || BANNER_COLORS.info;
            return (
                <div
                    className={styles.news}
                    style={{background: bg}}
                >
                    <div className={styles.content}>
                        <div className={styles.text}>
                            {announcement.announcementText}
                            {announcement.announcementLink && (
                                <>
                                    {' '}
                                    <a
                                        href={announcement.announcementLink}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        {'Подробнее →'}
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
        return (
            <>
                {this.props.id === 'dev-version' && (<div className={styles.news}>
                    <div className={styles.content}>
                        <div className={styles.text}>
                            {`This is a dev preview of ${APP_NAME}. `}
                            <a
                                href="https://professionalarduino-max.github.io/"
                                rel="noreferrer"
                            >
                                {'Main site.'}
                            </a>
                        </div>
                    </div>
                    <CloseButton
                        className={styles.close}
                        onClick={this.handleClose}
                    />
                </div>)}
                {this.props.id === 'new-year' && (<div className={styles.news}>
                    <div className={styles.content}>
                        <div className={styles.text}>
                            {`Happy New Year from ${APP_NAME}! Enjoy the festive theme. `}
                            <button
                                onClick={this.handleToggleNewYearMode}
                                className={styles.linkStyle}
                            >
                                {isNewYearMode() ? 'Switch to normal mode.' : 'Switch to new year mode.'}
                            </button>
                        </div>
                    </div>
                    <CloseButton
                        className={styles.close}
                        onClick={this.handleClose}
                    />
                </div>)}
            </>
        );
    }
}

TWNews.propTypes = {
    id: PropTypes.string.isRequired,
    item: PropTypes.string.isRequired
};

export default TWNews;
