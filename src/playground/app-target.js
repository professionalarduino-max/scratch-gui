import ReactDOM from 'react-dom';
import {setAppElement} from 'react-modal';
import initBetaConsole from '../lib/jb-beta-console.js';
import initQuickJump from '../lib/jb-quick-jump.js';

const appTarget = document.getElementById('app');

// Remove everything from the target to fix macOS Safari "Save Page As",
while (appTarget.firstChild) {
    appTarget.removeChild(appTarget.firstChild);
}

setAppElement(appTarget);

try {
    initBetaConsole();
    initQuickJump();
} catch (e) {
    // non-fatal
}

const render = children => {
    ReactDOM.render(children, appTarget);

    if (window.SplashEnd) {
        window.SplashEnd();
    }
};

export default render;
