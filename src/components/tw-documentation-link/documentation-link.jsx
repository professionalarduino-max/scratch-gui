import React from 'react';
import PropTypes from 'prop-types';
import {openComingSoon, isRussian} from '../jb-coming-soon/coming-soon.js';

const DocumentationLink = ({children}) => (
    <a
        href="#coming-soon"
        // eslint-disable-next-line react/jsx-no-bind
        onClick={e => {
            e.preventDefault();
            openComingSoon(
                isRussian() ? 'Документация JumpBlocks' : 'JumpBlocks Documentation'
            );
        }}
    >
        {children}
    </a>
);
DocumentationLink.propTypes = {
    slug: PropTypes.string,
    children: PropTypes.node
};

export default DocumentationLink;
