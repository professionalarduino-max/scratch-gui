const API_ORIGIN = 'https://yggkbnmgpekpidbvpkfk.supabase.co/functions/v1/api';
// Supabase public anon key (safe to include in frontend; RLS blocks direct table access)
// eslint-disable-next-line max-len
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlnZ2tibm1ncGVrcGlkYnZwa2ZrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTczNDA0NTksImV4cCI6MjExMjkxNjQ1OX0.4jwEpVhc0eGj8rdCXRg7gjNN3vPBH-mVY8iWebFWHy4';

const ACCESS_KEY = 'jb:access_token';
const REFRESH_KEY = 'jb:refresh_token';

const getAccessToken = () => {
    try {
        return localStorage.getItem(ACCESS_KEY) || '';
    } catch (e) {
        return '';
    }
};

const getRefreshToken = () => {
    try {
        return localStorage.getItem(REFRESH_KEY) || '';
    } catch (e) {
        return '';
    }
};

const saveTokens = (accessToken, refreshToken) => {
    try {
        if (accessToken) localStorage.setItem(ACCESS_KEY, accessToken);
        if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
    } catch (e) {
        // ignore storage errors
    }
};

const clearTokens = () => {
    try {
        localStorage.removeItem(ACCESS_KEY);
        localStorage.removeItem(REFRESH_KEY);
    } catch (e) {
        // ignore storage errors
    }
};

let refreshPromise = null;

const refreshSession = async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return false;
    if (refreshPromise) return refreshPromise;

    refreshPromise = (async () => {
        try {
            const res = await fetch(`${API_ORIGIN}/auth/refresh`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'apikey': SUPABASE_ANON_KEY,
                    'x-refresh-token': refreshToken
                },
                body: JSON.stringify({refresh_token: refreshToken})
            });
            if (!res.ok) {
                clearTokens();
                return false;
            }
            const data = await res.json();
            if (data?.access_token) {
                saveTokens(data.access_token, data.refresh_token || refreshToken);
                return true;
            }
            return false;
        } catch (e) {
            return false;
        }
    })().finally(() => {
        refreshPromise = null;
    });

    return refreshPromise;
};

const buildHeaders = (rawHeaders, isFormData) => {
    const headers = new Headers(rawHeaders || {});
    if (!headers.has('apikey')) {
        headers.set('apikey', SUPABASE_ANON_KEY);
    }
    const token = getAccessToken();
    if (token && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${token}`);
    }
    if (isFormData) {
        headers.delete('Content-Type');
    }
    return headers;
};

const requestDashApi = async (endpoint, options = {}, retryCount = 0) => {
    const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
    const fetchOptions = {
        ...options,
        headers: buildHeaders(options.headers, isFormData)
    };
    delete fetchOptions.credentials;

    if (endpoint === '/auth/logout') {
        clearTokens();
    }

    const res = await fetch(`${API_ORIGIN}${endpoint}`, fetchOptions);

    if (res.ok) {
        return res;
    }

    if (
        res.status === 401 &&
        endpoint !== '/auth/refresh' &&
        endpoint !== '/auth/login' &&
        endpoint !== '/auth/register' &&
        retryCount === 0
    ) {
        const refreshed = await refreshSession();
        if (refreshed) {
            const retryOpts = {...options};
            if (retryOpts.headers) {
                const h = new Headers(retryOpts.headers);
                h.delete('Authorization');
                retryOpts.headers = h;
            }
            return requestDashApi(endpoint, retryOpts, retryCount + 1);
        }
    }

    console.warn(`Request ${API_ORIGIN}${endpoint} failed (${res.status})`);
    return res;
};

const getSession = async (userId, password, verificationCode, captchaToken) => {
    if (userId && password) {
        const res = await requestDashApi('/auth/login', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                userId,
                password,
                ...(verificationCode ? {verificationCode} : {}),
                ...(captchaToken ? {captchaToken} : {})
            })
        });
        let data = null;
        try {
            data = await res.json();
        } catch (e) {
            return {error: `Server error (${res.status})`};
        }

        if (data?.error) {
            return {error: data.error};
        }

        if (data?.access_token) {
            saveTokens(data.access_token, data.refresh_token);
        }

        if (data?.user) {
            return {
                ...data.user,
                ...(verificationCode ? {} : {requiresVerification: data.requiresVerification})
            };
        }

        return {};
    }

    if (!getAccessToken() && !getRefreshToken()) {
        return {};
    }

    try {
        const res = await requestDashApi('/session');
        if (!res.ok) {
            if (res.status === 401) clearTokens();
            return {};
        }
        const data = await res.json();
        return data?.user ?? {};
    } catch (error) {
        console.warn(error?.message || error);
        return {};
    }
};

export {
    API_ORIGIN,
    SUPABASE_ANON_KEY,
    saveTokens,
    clearTokens,
    requestDashApi,
    getSession as default
};
