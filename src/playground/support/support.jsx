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
    const root = (typeof process !== 'undefined' && process.env && process.env.ROOT) ? process.env.ROOT : './';
    document.title = ru ? `Поддержать — ${APP_NAME}` : `Support — ${APP_NAME}`;

    return (
        <main className={styles.main}>
            <LazyMenuBar />
            <header className={styles.headerContainer}>
                <h1 className={styles.headerText}>
                    {ru ? `Поддержать ${APP_NAME}` : `Support ${APP_NAME}`}
                </h1>
            </header>
            <section style={{textAlign: 'center', maxWidth: '560px', margin: '40px auto', padding: '0 16px'}}>
                <img
                    src={`${root}images/emojis/jump.png`}
                    alt={APP_NAME}
                    draggable={false}
                    style={{width: '92px', height: '92px', objectFit: 'contain', marginBottom: '16px'}}
                />
                <div style={{marginBottom: '12px'}}>
                    <span style={{
                        display: 'inline-block',
                        padding: '5px 14px',
                        borderRadius: '999px',
                        background: '#e9f6dc',
                        color: '#265c34',
                        border: '1.5px solid #a9de6b',
                        fontSize: '13px',
                        fontWeight: 700
                    }}>
                        {ru ? 'Скоро' : 'Coming soon'}
                    </span>
                </div>
                <h2>
                    {ru ?
                        'Страница поддержки пока разрабатывается' :
                        'The support page is still in development'}
                </h2>
                <p style={{lineHeight: 1.6, opacity: 0.85}}>
                    {ru ?
                        `${APP_NAME} сейчас полностью бесплатен. Платёжные планы и бонусы появятся позже. Лучшая поддержка сейчас — делать проекты, делиться ими и сообщать о багах на GitHub!` :
                        `${APP_NAME} is completely free right now. Paid perks and donation links are not set up yet. The best way to support us is by sharing projects and reporting bugs on GitHub!`}
                </p>
                <div style={{display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap', marginTop: '24px'}}>
                    <a
                        href="https://github.com/professionalarduino-max/scratch-gui/issues"
                        target="_blank"
                        rel="noreferrer"
                        style={{
                            padding: '10px 22px',
                            borderRadius: '10px',
                            background: '#357e46',
                            color: '#ffffff',
                            fontWeight: 700,
                            textDecoration: 'none'
                        }}
                    >
                        {ru ? 'Сообщить о баге' : 'Report a bug'}
                    </a>
                    <a
                        href={root}
                        style={{
                            padding: '10px 22px',
                            borderRadius: '10px',
                            border: '2px solid #357e46',
                            color: '#357e46',
                            fontWeight: 700,
                            textDecoration: 'none'
                        }}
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
