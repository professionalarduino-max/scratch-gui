import React from 'react';
import * as styles from './invalid-embed.css';
import {APP_NAME} from '../../lib/brand';

const InvalidEmbed = () => (
    <div className={styles.container}>
        <h1>{`Invalid ${APP_NAME} Embed :(`}</h1>
        <p>
            {'You need to replace the iframe src with the embed page:'}
        </p>
        <p className={styles.code}>
            {'https://professionalarduino-max.github.io/embed#<project ID>'}
        </p>
        <p>
            {"Here's an example of a full iframe to embed a project:"}
        </p>
        <p className={styles.code}>
            {'<iframe src="https://professionalarduino-max.github.io/embed#1" width="482" height="412" allowtransparency="true" frameborder="0" scrolling="no" allowfullscreen></iframe>'}
        </p>
        <p>
            {"If you are seeing this page even though you aren't embedding anything, let us know on "}
            <a
                href="https://github.com/professionalarduino-max/scratch-gui/issues"
                target="_blank"
                rel="noreferrer"
            >
                {'GitHub Issues'}
            </a>
            {'.'}
        </p>
    </div>
);

export default InvalidEmbed;
