import React from 'react';
import render from '../app-target';
import AppStateHOC from '../../lib/app-state-hoc.jsx';
import * as styles from './desktop.css';

import LazyMenuBar from '../../components/menu-bar/lazy-menu-bar.jsx';
import {Footer} from '../render-interface.jsx';

import {APP_NAME} from '../../lib/brand';
import {isRussian} from '../../components/jb-coming-soon/coming-soon.js';
import {applyGuiColors} from '../../lib/themes/guiHelpers';
import {detectTheme} from '../../lib/themes/themePersistance';

/* eslint-disable react/jsx-no-literals */

const theme = detectTheme();
applyGuiColors(theme);

const Desktop = () => {
    const ru = isRussian();
    const root = (typeof process !== 'undefined' && process.env && process.env.ROOT) ? process.env.ROOT : './';
    document.title = `${APP_NAME} Desktop`;

    return (
        <main className={styles.main}>
            <LazyMenuBar />
            <header className={styles.headerContainer}>
                <h1 className={styles.headerText}>
                    {APP_NAME} Desktop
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
                        {ru ? 'В разработке' : 'In development'}
                    </span>
                </div>
                <h2>
                    {ru ?
                        `${APP_NAME} Desktop пока разрабатывается` :
                        `${APP_NAME} Desktop is in development`}
                </h2>
                <p style={{lineHeight: 1.6, opacity: 0.85}}>
                    {ru ?
                        `Отдельное приложение для ПК скоро появится. А пока ты можешь пользоваться ${APP_NAME} прямо в браузере — или установить сайт как приложение (PWA) через меню браузера.` :
                        `The desktop app is not ready yet and will arrive soon. For now, you can use ${APP_NAME} right in your browser or install it as a PWA from your browser menu.`}
                </p>
                <div style={{display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap', marginTop: '24px'}}>
                    <a
                        href={`${root}editor`}
                        style={{
                            padding: '10px 22px',
                            borderRadius: '10px',
                            background: '#357e46',
                            color: '#ffffff',
                            fontWeight: 700,
                            textDecoration: 'none'
                        }}
                    >
                        {ru ? 'Открыть редактор' : 'Open Editor'}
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

const WrappedDesktop = AppStateHOC(Desktop);

render(<WrappedDesktop />);
