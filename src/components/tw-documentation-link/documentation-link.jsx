import React from 'react';
import PropTypes from 'prop-types';

const DOCS_BASE = 'https://professionalarduino-max.github.io/docs';

const DocumentationLink = ({slug, children}) => {
    const cleanSlug = (slug || '').replace(/^\/+/, '');
    const href = cleanSlug ? `${DOCS_BASE}/${cleanSlug}` : `${DOCS_BASE}/`;
    return (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
        >
            {children}
        </a>
    );
};
DocumentationLink.propTypes = {
    slug: PropTypes.string,
    children: PropTypes.node
};

export default DocumentationLink;
