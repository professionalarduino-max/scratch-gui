import classNames from 'classnames';
import {FormattedDate, FormattedTime, defineMessages, injectIntl, intlShape} from 'react-intl';
import PropTypes from 'prop-types';
import React, {useState, useEffect} from 'react';
import {connect} from 'react-redux';

import Box from '../box/box.jsx';
import Button from '../button/button.jsx';

import getSession, {requestDashApi} from '../../lib/dash-api.js';
import {setSession} from '../../reducers/dash';
import {openReportModal} from '../jb-report/report-modal.js';
import {isRussian} from '../jb-coming-soon/coming-soon.js';

import fireReactionOnIcon from './fire-reaction-on.svg';
import fireReactionOffIcon from './fire-reaction-off.svg';
import viewsIcon from './views.svg';

import * as styles from './stage-footer.css';

const messages = defineMessages({
    fire: {
        defaultMessage: 'Fire Project',
        description: 'Button to trigger fire reaction',
        id: 'dash.project.fire'
    },
    unfire: {
        defaultMessage: 'Unfire Project',
        description: 'Button to trigger unfire reaction',
        id: 'dash.project.unfire'
    },
    viewsCount: {
        defaultMessage: 'Views Count',
        description: 'Count of project\'s views',
        id: 'dash.project.viewsCount'
    }
});

const StageFooter = props => {
    const [projectMetadata, setProjectMetadata] = useState(null);
    const [isFired, setIsFired] = useState(false);
    const [isFiring, setIsFiring] = useState(false);
    const [isDashProject, setIsDashProject] = useState(false);

    /* eslint-disable require-jsdoc, func-style */
    useEffect(() => {
        const numericId = Number(props.projectId);
        if (!props.projectId || !Number.isInteger(numericId) || numericId <= 0) {
            setIsDashProject(false);
            setProjectMetadata(null);
            return;
        }
        let cancelled = false;
        const fetchProjectMetadata = async function () {
            setIsDashProject(false);
            try {
                const res = await requestDashApi(`/projects/${numericId}`);
                if (!res.ok || cancelled) return;
                const data = await res.json();
                if (!data?.ok || !data.project || cancelled) return;
                setIsDashProject(true);
                setProjectMetadata(data.project);

                try {
                    const viewRes = await requestDashApi(`/projects/${numericId}/view`, {
                        method: 'POST',
                        credentials: 'include'
                    });
                    if (viewRes.ok && !cancelled) {
                        const viewData = await viewRes.json();
                        if (typeof viewData?.views === 'number') {
                            setProjectMetadata(prev => (prev ? {
                                ...prev,
                                stats: {
                                    ...prev.stats,
                                    views: viewData.views
                                }
                            } : prev));
                        }
                    }
                } catch (_) {
                    // ignore view counter error
                }
            } catch (_) {
                if (!cancelled) setIsDashProject(false);
            }
        };
        fetchProjectMetadata();
        return () => {
            cancelled = true;
        };
    }, [props.projectId]);

    useEffect(() => {
        const fired = props.session?.firedProjects;
        if (!Array.isArray(fired)) {
            setIsFired(false);
            return;
        }
        setIsFired(fired.includes(Number(props.projectId)));
    }, [props.session?.firedProjects, props.projectId]);

    const handleFireButtonClick = async function () {
        if (isFiring) return;
        if (!props.session || !props.session?.id) {
            window.open('./login', '_blank');
            return;
        }
        setIsFiring(true);
        try {
            const method = isFired ? 'DELETE' : 'POST';
            const res = await requestDashApi(`/projects/${Number(props.projectId)}/fire`, {
                method,
                credentials: 'include'
            });
            if (!res.ok) return;
            const data = await res.json();
            if (data?.ok) {
                setIsFired(!isFired);
                if (typeof data.fires === 'number') {
                    setProjectMetadata(prevMetadata => (prevMetadata ? {
                        ...prevMetadata,
                        stats: {
                            ...prevMetadata.stats,
                            fires: data.fires
                        }
                    } : prevMetadata));
                }
                const updatedSession = await getSession();
                props.onSetSession(updatedSession);
            }
        } catch (_) {
            // ignore transient network error
        } finally {
            setIsFiring(false);
        }
    };

    const handleReportClick = function () {
        if (!props.session || !props.session?.id) {
            window.open('./login', '_blank');
            return;
        }
        openReportModal({
            targetType: 'project',
            targetId: Number(props.projectId),
            targetName: projectMetadata?.name || `#${props.projectId}`
        });
    };
    /* eslint-enable require-jsdoc, func-style */

    if (!isDashProject || !props.projectId) return null;

    const ru = isRussian();
    const isOwnProject = Boolean(
        props.session?.id &&
        projectMetadata?.author?.id &&
        String(props.session.id) === String(projectMetadata.author.id)
    );

    const fireButton = (
        <Button
            className={classNames(styles.fireButton, {
                [styles.fireButtonActive]: isFired
            })}
            disabled={isFiring}
            iconAlt={isFired ? props.intl.formatMessage(messages.unfire) : props.intl.formatMessage(messages.fire)}
            iconClassName={classNames(styles.fireReactionIcon, {
                [styles.fireReactionOffIcon]: !isFired
            })}
            iconSrc={isFired ? fireReactionOnIcon : fireReactionOffIcon}
            // eslint-disable-next-line react/jsx-no-bind
            onClick={handleFireButtonClick}
            title={isFired ? props.intl.formatMessage(messages.unfire) : props.intl.formatMessage(messages.fire)}
        >
            {projectMetadata?.stats?.fires || 0}
        </Button>
    );

    const viewsCount = (
        <div className={styles.viewsCount}>
            <img
                className={styles.viewsIcon}
                src={viewsIcon}
                alt={props.intl.formatMessage(messages.viewsCount)}
                draggable={false}
            />
            <span>
                {projectMetadata?.stats?.views || 0}
            </span>
        </div>
    );

    const uploadDate = projectMetadata?.uploadedAt ? new Date(projectMetadata.uploadedAt) : null;
    const uploadDateNode = uploadDate ? (
        <span className={styles.uploadDate}>
            <FormattedDate value={uploadDate} />
            {', '}
            <FormattedTime value={uploadDate} />
        </span>
    ) : '?';

    return (
        <Box className={styles.stageFooterWrapper}>
            <div className={styles.footerButtonsRow}>
                {fireButton}
                {viewsCount}
            </div>
            <div className={styles.footerButtonsRow}>
                {uploadDateNode}
                {!isOwnProject && (
                    <button
                        type="button"
                        className={styles.reportButton}
                        // eslint-disable-next-line react/jsx-no-bind
                        onClick={handleReportClick}
                        title={ru ? 'Пожаловаться на проект' : 'Report project'}
                    >
                        {ru ? '⚑ Пожаловаться' : '⚑ Report'}
                    </button>
                )}
            </div>
        </Box>
    );
};

const mapStateToProps = state => ({
    projectId: state.scratchGui.projectState.projectId,
    session: state.scratchGui.dash.session
});

const mapDispatchToProps = dispatch => ({
    onSetSession: session => dispatch(setSession(session))
});

StageFooter.propTypes = {
    intl: intlShape,
    onSetSession: PropTypes.func.isRequired,
    projectId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    session: PropTypes.object
};

export default injectIntl(connect(
    mapStateToProps,
    mapDispatchToProps
)(StageFooter));
