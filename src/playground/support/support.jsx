import React from 'react';
import render from '../app-target';
import AppStateHOC from '../../lib/app-state-hoc.jsx';
import * as styles from '../desktop/desktop.css';

import LazyMenuBar from '../../components/menu-bar/lazy-menu-bar.jsx';
import {Footer} from '../render-interface.jsx';

import {APP_NAME} from '../../lib/brand';
import {isRussian} from '../../components/jb-coming-soon/coming-soon.js';
import {applyGuiColors} from '../../lib/themes/guiHelpers';
import {detectTheme} from '../../lib/themes/themePersistance';

/* eslint-disable react/jsx-no-literals */

const theme = detectTheme();
applyGuiColors(theme);

const Support = () => {
    const ru = isRussian();
    const root = process.env.ROOT || './';
    document.title = ru ? `Поддержать — ${APP_NAME}` : `Support — ${APP_NAME}`;

    return (
        <main className={styles.main}>
            <LazyMenuBar />
            <header className={styles.headerContainer}>
                <h1 className={styles.headerText}>
                    {ru ? `Поддержать ${APP_NAME}` : `Support ${APP_NAME}`}
                </h1>
            </header>
            <section style={{textAlign: 'center', maxWidth: '600px', margin: '40px auto'}}>
                <img
                    src={`${root}images/emojis/jump.png`}
                    alt={APP_NAME}
                    draggable={false}
                    style={{width: '88px', height: '88px', objectFit: 'contain', marginBottom: '14px'}}
                />
                <div style={{marginBottom: '12px'}}>
                    <span className={styles.statusBadge}>
                        {ru ? 'Полностью бесплатно' : 'Completely free'}
                    </span>
                </div>
                <h2>
                    {ru ?
                        `${APP_NAME} открыт и бесплатен для всех` :
                        `${APP_NAME} is free and open for everyone`}
                </h2>
                <p style={{lineHeight: 1.6, opacity: 0.88}}>
                    {ru ?
                        `Платные подписки и донаты пока не подключены. Лучшая помощь проекту прямо сейчас — создавай крутые проекты, делись ими с друзьями, тестируй бету и сообщай о багах на GitHub!` :
                        `Paid perks and donation links are not enabled yet. The best way to support the project right now is by making projects, sharing them with friends, testing the beta, and reporting bugs on GitHub!`}
                </p>
                <div style={{display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap', marginTop: '24px'}}>
                    <a
                        href="https://github.com/professionalarduino-max/scratch-gui/issues"
                        target="_blank"
                        rel="noreferrer"
                        className={styles.primaryButton}
                    >
                        {ru ? 'Сообщить о баге' : 'Report a bug'}
                    </a>
                    <a
                        href="https://github.com/professionalarduino-max/scratch-gui"
                        target="_blank"
                        rel="noreferrer"
                        className={styles.secondaryButton}
                    >
                        {ru ? '★ Поставить звезду на GitHub' : '★ Star on GitHub'}
                    </a>
                    <a
                        href={root}
                        className={styles.secondaryButton}
                    >
                        {ru ? 'На главную' : 'Back to Home'}
                    </a>
                </div>
            </section>
            <Footer />
        </main>
    );
};

const WrappedSupport = AppStateHOC(Support);

render(<WrappedSupport />);
