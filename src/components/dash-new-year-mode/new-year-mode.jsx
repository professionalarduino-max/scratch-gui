import React, {useState, useEffect} from 'react';
import * as styles from './new-year-mode.css';

const isNewYearMode = () => {
    try {
        const stored = localStorage.getItem('dash-new-year-mode');
        if (stored === 'false') return false;
        if (stored === 'true') return true;
        const now = new Date();
        if (
            (now.getMonth() === 11 && now.getDate() >= 1) ||
            (now.getMonth() === 0 && now.getDate() <= 10)
        ) {
            localStorage.setItem('dash-new-year-mode', 'true');
            return true;
        }
        return false;
    } catch (e) {
        return false;
    }
};

const NewYearMode = () => {
    const [numLights, setNumLights] = useState(0);

    useEffect(() => {
        const updateLights = () => {
            const lightWidth = 12 + 40; // width + margin
            const windowWidth = window.innerWidth;
            const count = Math.ceil(windowWidth / lightWidth) + 2;
            setNumLights(count);
        };

        updateLights();
        window.addEventListener('resize', updateLights);

        return () => window.removeEventListener('resize', updateLights);
    }, []);

    return (
        <div>
            <ul className={styles.lightrope}>
                {Array.from({length: numLights}, (_, i) => (
                    <li key={i} />
                ))}
            </ul>
        </div>
    );
};

export {NewYearMode, isNewYearMode};
