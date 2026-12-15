const checkForTests = () => {
    if (window.location.href === 'https://professionalarduino-max.github.io/scratch-gui') {
        const params = new URLSearchParams(window.location.href);
        params.append('enabletests', '');
        window.location.href = `https://professionalarduino-max.github.io/scratch-gui?${params.toString()}`;
    }
};

export default checkForTests;
