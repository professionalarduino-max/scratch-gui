import React, {useState, useEffect} from 'react';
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
    const root = process.env.ROOT || './';
    const [installPrompt, setInstallPrompt] = useState(null);
    const [installed, setInstalled] = useState(() => (
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(display-mode: standalone)').matches
    ));

    useEffect(() => {
        document.title = `${APP_NAME} Desktop`;
        const onBeforeInstall = e => {
            e.preventDefault();
            setInstallPrompt(e);
        };
        const onInstalled = () => {
            setInstalled(true);
            setInstallPrompt(null);
        };
        window.addEventListener('beforeinstallprompt', onBeforeInstall);
        window.addEventListener('appinstalled', onInstalled);
        return () => {
            window.removeEventListener('beforeinstallprompt', onBeforeInstall);
            window.removeEventListener('appinstalled', onInstalled);
        };
    }, []);

    const handleInstallPwa = async () => {
        if (!installPrompt) return;
        installPrompt.prompt();
        try {
            const choice = await installPrompt.userChoice;
            if (choice?.outcome === 'accepted') setInstalled(true);
        } catch (_) {
            // ignore
        }
        setInstallPrompt(null);
    };

    return (
        <main className={styles.main}>
            <LazyMenuBar />
            <header className={styles.headerContainer}>
                <h1 className={styles.headerText}>
                    {APP_NAME} Desktop &amp; PWA
                </h1>
            </header>
            <section style={{textAlign: 'center', maxWidth: '640px', margin: '36px auto'}}>
                <img
                    src={`${root}images/emojis/jump.png`}
                    alt={APP_NAME}
                    draggable={false}
                    style={{width: '88px', height: '88px', objectFit: 'contain', marginBottom: '14px'}}
                />
                <div style={{marginBottom: '12px'}}>
                    <span className={styles.statusBadge}>
                        {installed ?
                            (ru ? '✓ Уже установлено' : '✓ Already installed') :
                            (ru ? 'PWA доступно сейчас · Electron в разработке' : 'PWA ready now · Electron coming soon')}
                    </span>
                </div>
                <h2>
                    {ru ?
                        `Установи ${APP_NAME} на компьютер или телефон` :
                        `Install ${APP_NAME} on desktop or mobile`}
                </h2>
                <p style={{lineHeight: 1.6, opacity: 0.88}}>
                    {ru ?
                        `Ты можешь установить ${APP_NAME} как отдельное приложение прямо сейчас (PWA — работает в своём окне без панели браузера и всегда автоматически обновляется). Отдельный установщик Electron (.exe / .AppImage) готовится в репозитории GitHub.` :
                        `You can install ${APP_NAME} as a standalone app right now (PWA — opens in its own window and stays automatically up to date). Native Electron installers (.exe / .AppImage) are being prepared in our GitHub repository.`}
                </p>

                <div style={{display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap', marginTop: '22px'}}>
                    {installPrompt && !installed && (
                        <button
                            type="button"
                            className={styles.primaryButton}
                            onClick={handleInstallPwa}
                        >
                            {ru ? '⬇ Установить приложение (PWA)' : '⬇ Install App (PWA)'}
                        </button>
                    )}
                    <a
                        href={`${root}editor`}
                        className={styles.primaryButton}
                    >
                        {ru ? 'Открыть редактор' : 'Open Editor'}
                    </a>
                    <a
                        href="https://github.com/professionalarduino-max/dash-desktop"
                        target="_blank"
                        rel="noreferrer"
                        className={styles.secondaryButton}
                    >
                        {ru ? 'Репозиторий Desktop (GitHub)' : 'Desktop Repo (GitHub)'}
                    </a>
                    <a
                        href={root}
                        className={styles.secondaryButton}
                    >
                        {ru ? 'На главную' : 'Back to Home'}
                    </a>
                </div>

                <div className={styles.infoCard}>
                    <h3>{ru ? 'Как установить PWA вручную:' : 'How to install manually:'}</h3>
                    <ul>
                        <li>
                            <b>Chrome / Edge / Yandex (ПК):</b>{' '}
                            {ru ?
                                'открой главную страницу JumpBlocks и нажми значок «Установить» в правой части адресной строки (или Меню → Сохранить и поделиться → Установить JumpBlocks).' :
                                'open the main JumpBlocks page and click the Install icon on the right side of the address bar (or Menu → Install JumpBlocks).'}
                        </li>
                        <li>
                            <b>Android (Chrome):</b>{' '}
                            {ru ?
                                'нажми меню ⋮ → «Добавить на главный экран» → «Установить».' :
                                'tap menu ⋮ → "Add to Home screen" → "Install".'}
                        </li>
                        <li>
                            <b>iPhone / iPad (Safari):</b>{' '}
                            {ru ?
                                'нажми кнопку «Поделиться» → «На экран „Домой“».' :
                                'tap the Share button → "Add to Home Screen".'}
                        </li>
                    </ul>
                </div>

                <div className={styles.infoCard}>
                    <h3>{ru ? 'Нужно упаковать проект в .exe / .html?' : 'Want to package a project into .exe / .html?'}</h3>
                    <p style={{margin: '0 0 12px', lineHeight: 1.55}}>
                        {ru ?
                            'Используй JumpBlocks Packager — он конвертирует проекты JumpBlocks, Dash и Scratch в автономный HTML, ZIP или приложение Electron.' :
                            'Use JumpBlocks Packager to convert JumpBlocks, Dash, and Scratch projects into standalone HTML, ZIP, or Electron apps.'}
                    </p>
                    <a
                        href="https://professionalarduino-max.github.io/packager/"
                        target="_blank"
                        rel="noreferrer"
                        className={styles.secondaryButton}
                    >
                        {ru ? 'Открыть JumpBlocks Packager →' : 'Open JumpBlocks Packager →'}
                    </a>
                </div>
            </section>
            <Footer />
        </main>
    );
};

const WrappedDesktop = AppStateHOC(Desktop);

render(<WrappedDesktop />);
