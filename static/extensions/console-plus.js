/*
 * Console++++ for DashBlocks.
 * Author: AbdMaster2013
 * v3: full version (input, menus, progress, tables, markup, gradients, charts...).
 *
 * Requires an UNSANDBOXED custom extension and Dash's stage Console mode.
 */
(function (Scratch) {
    'use strict';
    if (!Scratch.extensions.unsandboxed) {
        throw new Error('Console++++ must be loaded as an unsandboxed extension.');
    }
    const fgCodes = {
        'чёрный': 30, 'красный': 31, 'зелёный': 32, 'жёлтый': 33,
        'синий': 34, 'пурпурный': 35, 'бирюзовый': 36, 'светло-серый': 37,
        'серый': 90, 'ярко-красный': 91, 'ярко-зелёный': 92,
        'ярко-жёлтый': 93, 'ярко-синий': 94, 'ярко-пурпурный': 95,
        'ярко-бирюзовый': 96, 'белый': 97
    };
    const bgCodes = {
        'чёрный': 40, 'красный': 41, 'зелёный': 42, 'жёлтый': 43,
        'синий': 44, 'пурпурный': 45, 'бирюзовый': 46, 'светло-серый': 47,
        'серый': 100, 'ярко-красный': 101, 'ярко-зелёный': 102,
        'ярко-жёлтый': 103, 'ярко-синий': 104, 'ярко-пурпурный': 105,
        'ярко-бирюзовый': 106, 'белый': 107
    };
    const styleCodes = {
        'обычный': 0, 'жирный': 1, 'курсив': 3, 'подчёркнутый': 4,
        'зачёркнутый': 9, 'скрытый': 8
    };
    const logStyles = {
        'информация': {tag: 'INFO', color: 96},
        'успех': {tag: 'OK', color: 92},
        'предупреждение': {tag: 'WARN', color: 93},
        'ошибка': {tag: 'ERROR', color: 91},
        'отладка': {tag: 'DEBUG', color: 90}
    };
    const MAX_INPUT_LENGTH = 500;
    const MAX_HISTORY = 100;
    const BLINK_INTERVAL = 530;
    const ANSWER_PREFIX = '> ';
    // Невидимые маркеры, по которым расширение находит свои «живые» строки.
    const INPUT_MARKER = '\u200B';
    const PROGRESS_MARKER = '\u2060';
    const COUNT_MARKER = '\u2061';
    const TYPE_MARKER = '\u2062';
    const MENU_MARKER = '\u2063';
    const SPIN_MARKER = '\u2064';
    // Пустая строка во flex-консоли Dash схлопывается, поэтому NBSP.
    const BLANK_LINE = '\u00A0';
    const NBSP = '\u00A0';
    const BOX_STYLES = {
        'одинарная': ['┌', '─', '┐', '│', '└', '┘'],
        'двойная': ['╔', '═', '╗', '║', '╚', '╝'],
        'скруглённая': ['╭', '─', '╮', '│', '╰', '╯'],
        'жирная': ['┏', '━', '┓', '┃', '┗', '┛']
    };
    const SPINNER_FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
    const ESC = params => `\x1b[${params}m`;
    const RESET = ESC(0);
    const ANSI_RE = /\x1b\[[0-9;]*[A-Za-z]/g;
    const MARKER_RE = /^[\u200B\u2060-\u2064]/;
    const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
    const toInt = (value, fallback) => {
        const number = Math.floor(Number(value));
        return Number.isFinite(number) ? number : fallback;
    };
    const toNum = (value, fallback) => {
        const number = Number(value);
        return Number.isFinite(number) ? number : fallback;
    };
    const toChars = value => Array.from(String(value));
    const stripAnsi = value => String(value).replace(ANSI_RE, '');
    const stripMarker = value => String(value).replace(MARKER_RE, '');
    const cleanText = value => {
        const text = stripMarker(stripAnsi(value));
        return text === BLANK_LINE ? '' : text;
    };
    const two = n => String(n).padStart(2, '0');
    const nowTime = () => {
        const date = new Date();
        return `${two(date.getHours())}:${two(date.getMinutes())}:${two(date.getSeconds())}`;
    };
    const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
    const parseHex = (value, fallback) => {
        const match = /^#?([0-9a-f]{6})$/i.exec(String(value).trim());
        const n = match ? parseInt(match[1], 16) : fallback;
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    };
    const hsvToRgb = (h, s, v) => {
        const c = v * s;
        const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
        const m = v - c;
        let r = 0;
        let g = 0;
        let b = 0;
        if (h < 60) { r = c; g = x; }
        else if (h < 120) { r = x; g = c; }
        else if (h < 180) { g = c; b = x; }
        else if (h < 240) { g = x; b = c; }
        else if (h < 300) { r = x; b = c; }
        else { r = c; b = x; }
        return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
    };
    const splitItems = (value, limit) => String(value)
        .replace(/\r\n?/g, '\n')
        .split(/[|\n]/)
        .map(item => item.trim())
        .filter(item => item !== '')
        .slice(0, limit);
    /** Перенос по словам; слишком длинные слова режутся. */
    const wrapText = (text, width) => {
        const out = [];
        for (const paragraph of String(text).replace(/\r\n?/g, '\n').split('\n')) {
            const words = paragraph.split(/\s+/).filter(word => word !== '');
            if (!words.length) {
                out.push('');
                continue;
            }
            let line = '';
            let lineLength = 0;
            for (const word of words) {
                let chars = toChars(word);
                while (chars.length > width) {
                    if (lineLength > 0) {
                        out.push(line);
                        line = '';
                        lineLength = 0;
                    }
                    out.push(chars.slice(0, width).join(''));
                    chars = chars.slice(width);
                }
                const piece = chars.join('');
                if (lineLength === 0) {
                    line = piece;
                    lineLength = chars.length;
                } else if (lineLength + 1 + chars.length <= width) {
                    line += ' ' + piece;
                    lineLength += 1 + chars.length;
                } else {
                    out.push(line);
                    line = piece;
                    lineLength = chars.length;
                }
            }
            if (lineLength > 0) out.push(line);
        }
        return out;
    };
    class ConsolePlusPlus {
        constructor () {
            /** @type {string|null} ANSI parameters for the foreground color */
            this.foreground = null;
            /** @type {string|null} ANSI parameters for the background color */
            this.background = null;
            /** @type {Set<string>} active text styles */
            this.styles = new Set();
            this.lastInput = '';
            this.lastInputCancelled = false;
            this._pendingAsks = 0;
            this._askGeneration = 0;
            this._askChain = Promise.resolve();
            this._activeAsk = null;
            this._history = [];
            this._warned = false;
            this.lastKey = '';
            this.lastChoice = 0;
            this.lastInputTimedOut = false;
            this.lastConfirm = false;
            this._hookRuntime();
        }
        /* ------------------------------------------------------------------ */
        /* Extension description                                               */
        /* ------------------------------------------------------------------ */
        getInfo () {
            return {
                id: 'dashconsoleplusplus',
                name: 'Console+',
                author: 'AbdMaster2013',
                color1: '#1769aa', color2: '#12558a', color3: '#0d416b',
                blocks: [
                    {
                        opcode: 'clear',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'очистить консоль'
                    },
                    {
                        opcode: 'stage_mode',
                        // opcode остаётся stage_mode, чтобы уже поставленный в проекте блок
                        // не «потерялся»; метод расширения называется set_stage_mode.
                        func: 'set_stage_mode',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'переключить сцену на [MODE]',
                        arguments: {
                            MODE: {type: Scratch.ArgumentType.STRING, menu: 'stageModes'}
                        }
                    },
                    {
                        opcode: 'print_line',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'вывести строку [TEXT]',
                        arguments: {
                            TEXT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Привет!'}
                        }
                    },
                    {
                        opcode: 'print_line_move',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'вывести строку [TEXT] и перейти на следующую',
                        arguments: {
                            TEXT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Привет!'}
                        }
                    },
                    {
                        opcode: 'print_line_end',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'вывести строку [TEXT] в конец консоли',
                        arguments: {
                            TEXT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Привет!'}
                        }
                    },
                    {
                        opcode: 'write',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'вписать [TEXT] у курсора',
                        arguments: {
                            TEXT: {type: Scratch.ArgumentType.STRING, defaultValue: 'текст'}
                        }
                    },
                    {
                        opcode: 'reply',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'вывести ответ [TEXT]',
                        arguments: {
                            TEXT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Готово'}
                        }
                    },
                    {
                        opcode: 'ask',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'спросить [PROMPT] и ждать ввод',
                        arguments: {
                            PROMPT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Как тебя зовут?'}
                        }
                    },
                    {
                        opcode: 'last_input',
                        blockType: Scratch.BlockType.REPORTER,
                        text: 'последний ввод'
                    },
                    {
                        opcode: 'is_input_pending',
                        blockType: Scratch.BlockType.BOOLEAN,
                        text: 'ждём ввод?'
                    },
                    {
                        opcode: 'print_colored',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'вывести [TEXT] цветом [COLOR]',
                        arguments: {
                            TEXT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Сообщение'},
                            COLOR: {type: Scratch.ArgumentType.STRING, menu: 'colors'}
                        }
                    },
                    {
                        opcode: 'set_foreground',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'установить цвет текста [COLOR]',
                        arguments: {
                            COLOR: {type: Scratch.ArgumentType.STRING, menu: 'colors'}
                        }
                    },
                    {
                        opcode: 'set_background',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'установить фон текста [COLOR]',
                        arguments: {
                            COLOR: {type: Scratch.ArgumentType.STRING, menu: 'colors'}
                        }
                    },
                    {
                        opcode: 'set_style',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'установить стиль текста [STYLE]',
                        arguments: {
                            STYLE: {type: Scratch.ArgumentType.STRING, menu: 'styles'}
                        }
                    },
                    {
                        opcode: 'reset_style',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'сбросить цвет и стиль'
                    },
                    {
                        opcode: 'log',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'сообщение [KIND]: [TEXT]',
                        arguments: {
                            KIND: {type: Scratch.ArgumentType.STRING, menu: 'logKinds'},
                            TEXT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Сообщение'}
                        }
                    },
                    {
                        opcode: 'timestamp',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'вывести время и [TEXT]',
                        arguments: {
                            TEXT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Событие'}
                        }
                    },
                    {
                        opcode: 'separator',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'разделитель [CHAR] длиной [COUNT]',
                        arguments: {
                            CHAR: {type: Scratch.ArgumentType.STRING, defaultValue: '-'},
                            COUNT: {type: Scratch.ArgumentType.NUMBER, defaultValue: 30}
                        }
                    },
                    {
                        opcode: 'replace_line',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'заменить текущую строку на [TEXT]',
                        arguments: {
                            TEXT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Новая строка'}
                        }
                    },
                    {
                        opcode: 'replace_symbol',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'заменить символ у курсора на [TEXT]',
                        arguments: {
                            TEXT: {type: Scratch.ArgumentType.STRING, defaultValue: 'А'}
                        }
                    },
                    {
                        opcode: 'move_cursor',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'переместить курсор: строка [ROW], символ [COLUMN]',
                        arguments: {
                            ROW: {type: Scratch.ArgumentType.NUMBER, defaultValue: 1},
                            COLUMN: {type: Scratch.ArgumentType.NUMBER, defaultValue: 1}
                        }
                    },
                    {
                        opcode: 'get_contents',
                        blockType: Scratch.BlockType.REPORTER,
                        text: 'текст консоли'
                    },
                    {
                        opcode: 'get_line',
                        blockType: Scratch.BlockType.REPORTER,
                        text: 'строка [ROW] консоли',
                        arguments: {
                            ROW: {type: Scratch.ArgumentType.NUMBER, defaultValue: 1}
                        }
                    },
                    {
                        opcode: 'get_max_lines',
                        blockType: Scratch.BlockType.REPORTER,
                        text: 'максимум строк консоли'
                    },
                    {
                        opcode: 'get_current_line_count',
                        blockType: Scratch.BlockType.REPORTER,
                        text: 'сколько строк в консоли'
                    },
                    {
                        opcode: 'blank_line',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'пустая строка'
                    },
                    {
                        opcode: 'add_style',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'добавить стиль текста [STYLE]',
                        arguments: {
                            STYLE: {type: Scratch.ArgumentType.STRING, menu: 'styles'}
                        }
                    },
                    {
                        opcode: 'print_rgb',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'вывести [TEXT] цветом RGB [R] [G] [B]',
                        arguments: {
                            TEXT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Сообщение'},
                            R: {type: Scratch.ArgumentType.NUMBER, defaultValue: 255},
                            G: {type: Scratch.ArgumentType.NUMBER, defaultValue: 128},
                            B: {type: Scratch.ArgumentType.NUMBER, defaultValue: 0}
                        }
                    },
                    {
                        opcode: 'set_foreground_256',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'установить цвет текста из палитры № [INDEX] (0–255)',
                        arguments: {
                            INDEX: {type: Scratch.ArgumentType.NUMBER, defaultValue: 208}
                        }
                    },
                    {
                        opcode: 'get_contents_raw',
                        blockType: Scratch.BlockType.REPORTER,
                        text: 'текст консоли с ANSI-кодами'
                    },
                    {
                        opcode: 'get_line_raw',
                        blockType: Scratch.BlockType.REPORTER,
                        text: 'строка [ROW] с ANSI-кодами',
                        arguments: {
                            ROW: {type: Scratch.ArgumentType.NUMBER, defaultValue: 1}
                        }
                    },
                    {
                        opcode: 'cursor_row',
                        blockType: Scratch.BlockType.REPORTER,
                        text: 'строка курсора'
                    },
                    {
                        opcode: 'cursor_column',
                        blockType: Scratch.BlockType.REPORTER,
                        text: 'символ курсора'
                    },
                    {
                        opcode: 'shown_lines',
                        blockType: Scratch.BlockType.REPORTER,
                        text: 'видимых строк в консоли'
                    },
                    {
                        opcode: 'cancel_ask',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'отменить ввод'
                    },
                    {
                        opcode: 'input_cancelled',
                        blockType: Scratch.BlockType.BOOLEAN,
                        text: 'последний ввод отменён?'
                    },
                    {
                        opcode: 'console_mode',
                        blockType: Scratch.BlockType.BOOLEAN,
                        text: 'консоль включена?'
                    },
                    /* ----------------------- ввод ----------------------- */
                    {
                        opcode: 'ask_number',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'спросить число [PROMPT] от [MIN] до [MAX]',
                        arguments: {
                            PROMPT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Сколько тебе лет?'},
                            MIN: {type: Scratch.ArgumentType.NUMBER, defaultValue: 0},
                            MAX: {type: Scratch.ArgumentType.NUMBER, defaultValue: 100}
                        }
                    },
                    {
                        opcode: 'ask_password',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'спросить пароль [PROMPT]',
                        arguments: {
                            PROMPT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Пароль:'}
                        }
                    },
                    {
                        opcode: 'ask_default',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'спросить [PROMPT] с текстом по умолчанию [DEFAULT]',
                        arguments: {
                            PROMPT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Как тебя зовут?'},
                            DEFAULT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Игрок'}
                        }
                    },
                    {
                        opcode: 'ask_timed',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'спросить [PROMPT] и ждать ввод [SECONDS] с',
                        arguments: {
                            PROMPT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Быстрее!'},
                            SECONDS: {type: Scratch.ArgumentType.NUMBER, defaultValue: 10}
                        }
                    },
                    {
                        opcode: 'input_timed_out',
                        blockType: Scratch.BlockType.BOOLEAN,
                        text: 'время ввода вышло?'
                    },
                    {
                        opcode: 'wait_key',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'ждать любую клавишу, подсказка [TEXT]',
                        arguments: {
                            TEXT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Нажмите любую клавишу...'}
                        }
                    },
                    {
                        opcode: 'last_key',
                        blockType: Scratch.BlockType.REPORTER,
                        text: 'последняя клавиша'
                    },
                    {
                        opcode: 'choose_menu',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'меню [TITLE] пункты [ITEMS] (через |)',
                        arguments: {
                            TITLE: {type: Scratch.ArgumentType.STRING, defaultValue: 'Выберите:'},
                            ITEMS: {type: Scratch.ArgumentType.STRING, defaultValue: 'Играть|Настройки|Выход'}
                        }
                    },
                    {
                        opcode: 'last_choice',
                        blockType: Scratch.BlockType.REPORTER,
                        text: 'номер выбранного пункта'
                    },
                    {
                        opcode: 'when_input_done',
                        blockType: Scratch.BlockType.HAT,
                        isEdgeActivated: false,
                        text: 'когда введён ответ'
                    },
                    /* ----------------------- вывод ----------------------- */
                    {
                        opcode: 'progress',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'прогресс-бар [VALUE] из [MAX] длина [LENGTH] цвет [COLOR] [MODE]',
                        arguments: {
                            VALUE: {type: Scratch.ArgumentType.NUMBER, defaultValue: 60},
                            MAX: {type: Scratch.ArgumentType.NUMBER, defaultValue: 100},
                            LENGTH: {type: Scratch.ArgumentType.NUMBER, defaultValue: 20},
                            COLOR: {type: Scratch.ArgumentType.STRING, menu: 'colors', defaultValue: 'ярко-зелёный'},
                            MODE: {type: Scratch.ArgumentType.STRING, menu: 'progressModes', defaultValue: 'new'}
                        }
                    },
                    {
                        opcode: 'type_text',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'печатать [TEXT] скорость [CPS] симв/с',
                        arguments: {
                            TEXT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Привет, мир!'},
                            CPS: {type: Scratch.ArgumentType.NUMBER, defaultValue: 20}
                        }
                    },
                    {
                        opcode: 'print_box',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'рамка [STYLE] вокруг [TEXT]',
                        arguments: {
                            STYLE: {type: Scratch.ArgumentType.STRING, menu: 'boxStyles', defaultValue: 'одинарная'},
                            TEXT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Привет!'}
                        }
                    },
                    {
                        opcode: 'print_table',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'таблица [DATA] [HEADER]',
                        arguments: {
                            DATA: {type: Scratch.ArgumentType.STRING, defaultValue: 'Имя|Очки\nАня|120\nБоря|95'},
                            HEADER: {type: Scratch.ArgumentType.STRING, menu: 'tableHeader', defaultValue: 'yes'}
                        }
                    },
                    {
                        opcode: 'print_markup',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'вывести с разметкой [TEXT]',
                        arguments: {
                            TEXT: {
                                type: Scratch.ArgumentType.STRING,
                                defaultValue: '[красный]Ошибка[/] и [зелёный]ОК[/], [жирный]важно[/]'
                            }
                        }
                    },
                    /* ----------------------- управление ----------------------- */
                    {
                        opcode: 'delete_line',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'удалить строку [ROW]',
                        arguments: {
                            ROW: {type: Scratch.ArgumentType.NUMBER, defaultValue: 1}
                        }
                    },
                    {
                        opcode: 'insert_line',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'вставить строку [TEXT] перед строкой [ROW]',
                        arguments: {
                            TEXT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Новая строка'},
                            ROW: {type: Scratch.ArgumentType.NUMBER, defaultValue: 1}
                        }
                    },
                    {
                        opcode: 'copy_console',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'скопировать текст консоли в буфер'
                    },
                    {
                        opcode: 'save_console',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'сохранить консоль в файл [NAME]',
                        arguments: {
                            NAME: {type: Scratch.ArgumentType.STRING, defaultValue: 'console.txt'}
                        }
                    },
                    /* ----------------------- НОВОЕ в v3 ----------------------- */
                    {
                        opcode: 'spinner',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'анимация загрузки [TEXT] [SECONDS] с',
                        arguments: {
                            TEXT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Загрузка'},
                            SECONDS: {type: Scratch.ArgumentType.NUMBER, defaultValue: 3}
                        }
                    },
                    {
                        opcode: 'countdown',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'обратный отсчёт с [FROM], в конце [FINAL]',
                        arguments: {
                            FROM: {type: Scratch.ArgumentType.NUMBER, defaultValue: 3},
                            FINAL: {type: Scratch.ArgumentType.STRING, defaultValue: 'Старт!'}
                        }
                    },
                    {
                        opcode: 'ask_yes_no',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'спросить да/нет [PROMPT]',
                        arguments: {
                            PROMPT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Продолжить?'}
                        }
                    },
                    {
                        opcode: 'confirmed',
                        blockType: Scratch.BlockType.BOOLEAN,
                        text: 'ответ «да»?'
                    },
                    {
                        opcode: 'print_aligned',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'вывести [TEXT] выравнивание [ALIGN] ширина [WIDTH]',
                        arguments: {
                            TEXT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Заголовок'},
                            ALIGN: {type: Scratch.ArgumentType.STRING, menu: 'alignModes', defaultValue: 'center'},
                            WIDTH: {type: Scratch.ArgumentType.NUMBER, defaultValue: 40}
                        }
                    },
                    {
                        opcode: 'print_wrapped',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'вывести с переносом [TEXT] по [WIDTH] символов',
                        arguments: {
                            TEXT: {
                                type: Scratch.ArgumentType.STRING,
                                defaultValue: 'Длинный текст сам разбивается на строки по словам.'
                            },
                            WIDTH: {type: Scratch.ArgumentType.NUMBER, defaultValue: 24}
                        }
                    },
                    {
                        opcode: 'print_chart',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'гистограмма [DATA] ширина [WIDTH] цвет [COLOR]',
                        arguments: {
                            DATA: {type: Scratch.ArgumentType.STRING, defaultValue: 'Аня|120\nБоря|95\nВика|60'},
                            WIDTH: {type: Scratch.ArgumentType.NUMBER, defaultValue: 30},
                            COLOR: {type: Scratch.ArgumentType.STRING, menu: 'colors', defaultValue: 'ярко-бирюзовый'}
                        }
                    },
                    {
                        opcode: 'print_rainbow',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'радужный текст [TEXT]',
                        arguments: {
                            TEXT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Радуга в консоли!'}
                        }
                    },
                    {
                        opcode: 'print_gradient',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'градиент [TEXT] от [FROM] до [TO]',
                        arguments: {
                            TEXT: {type: Scratch.ArgumentType.STRING, defaultValue: 'Плавный переход цвета'},
                            FROM: {type: Scratch.ArgumentType.COLOR, defaultValue: '#ff0055'},
                            TO: {type: Scratch.ArgumentType.COLOR, defaultValue: '#00c8ff'}
                        }
                    },
                    {
                        opcode: 'print_list',
                        blockType: Scratch.BlockType.COMMAND,
                        text: 'вывести список [ITEMS] (через |) вид [KIND]',
                        arguments: {
                            ITEMS: {type: Scratch.ArgumentType.STRING, defaultValue: 'Молоко|Хлеб|Сыр'},
                            KIND: {type: Scratch.ArgumentType.STRING, menu: 'listKinds', defaultValue: 'bullets'}
                        }
                    },
                    {
                        opcode: 'find_line',
                        blockType: Scratch.BlockType.REPORTER,
                        text: 'номер строки с текстом [TEXT]',
                        arguments: {
                            TEXT: {type: Scratch.ArgumentType.STRING, defaultValue: 'ошибка'}
                        }
                    },
                    {
                        opcode: 'count_lines',
                        blockType: Scratch.BlockType.REPORTER,
                        text: 'сколько строк с текстом [TEXT]',
                        arguments: {
                            TEXT: {type: Scratch.ArgumentType.STRING, defaultValue: 'ошибка'}
                        }
                    }
                ],
                menus: {
                    colors: {acceptReporters: false, items: Object.keys(fgCodes)},
                    styles: {acceptReporters: false, items: Object.keys(styleCodes)},
                    logKinds: {acceptReporters: false, items: Object.keys(logStyles)},
                    stageModes: {
                        acceptReporters: true,
                        items: [
                            {text: 'консоль', value: 'console'},
                            {text: 'обычную сцену', value: '2d'}
                        ]
                    },
                    boxStyles: {acceptReporters: false, items: Object.keys(BOX_STYLES)},
                    tableHeader: {
                        acceptReporters: false,
                        items: [
                            {text: 'с заголовком', value: 'yes'},
                            {text: 'без заголовка', value: 'no'}
                        ]
                    },
                    progressModes: {
                        acceptReporters: false,
                        items: [
                            {text: 'новая строка', value: 'new'},
                            {text: 'обновить последнюю', value: 'update'}
                        ]
                    },
                    alignModes: {
                        acceptReporters: false,
                        items: [
                            {text: 'по левому краю', value: 'left'},
                            {text: 'по центру', value: 'center'},
                            {text: 'по правому краю', value: 'right'}
                        ]
                    },
                    listKinds: {
                        acceptReporters: false,
                        items: [
                            {text: 'маркеры •', value: 'bullets'},
                            {text: 'номера 1. 2.', value: 'numbers'},
                            {text: 'буквы a. b.', value: 'letters'},
                            {text: 'чекбоксы ☐', value: 'todo'},
                            {text: 'выполнено ☑', value: 'done'}
                        ]
                    }
                }
            };
        }
        /* ------------------------------------------------------------------ */
        /* Runtime helpers                                                     */
        /* ------------------------------------------------------------------ */
        _hookRuntime () {
            const runtime = Scratch.vm && Scratch.vm.runtime;
            if (!runtime || typeof runtime.on !== 'function') return;
            runtime.on('PROJECT_STOP_ALL', () => this.cancelAsk());
            runtime.on('STAGE_MODE_CHANGED', mode => {
                if (mode !== 'console') this.cancelAsk();
            });
        }
        /** The component installed by Dash as runtime.console (or undefined). */
        _consoleComponent () {
            const runtime = Scratch.vm && Scratch.vm.runtime;
            return runtime && runtime.console;
        }
        /** Same as _consoleComponent(), but only when its API is usable. */
        _api () {
            const component = this._consoleComponent();
            if (
                !component ||
                !component.props ||
                !Array.isArray(component.props.lines) ||
                typeof component.props.setConsoleLines !== 'function' ||
                typeof component.props.setConsoleCursor !== 'function'
            ) {
                return null;
            }
            return component;
        }
        _warnUnavailable () {
            if (this._warned) return;
            this._warned = true;
            if (typeof console !== 'undefined' && console.warn) {
                console.warn(
                    '[Console+] Включите режим консоли на сцене (stage → Console mode). ' +
                    'Без него блоки Console+ ничего не делают.'
                );
            }
        }
        _lines (component) {
            return component.props.lines.slice();
        }
        _maxLines (component) {
            const capacity = Number(component.state && component.state.linesCount);
            return Math.max(1, (Number.isFinite(capacity) && capacity > 0 ? Math.floor(capacity) : 200) - 1);
        }
        /**
         * Replace console lines and place the cursor, trimming from the top exactly
         * like Dash's own addLine(). `row` is relative to the untrimmed array.
         */
        _setLines (component, lines, row, symbol) {
            const maxLines = this._maxLines(component);
            const extra = Math.max(0, lines.length - maxLines);
            const kept = extra > 0 ? lines.slice(extra) : lines;
            component.props.setConsoleLines(kept);
            const safeRow = clamp(toInt(row, kept.length - 1) - extra, 0, kept.length);
            component.props.setConsoleCursor(safeRow, Math.max(0, toInt(symbol, 0)));
        }
        /* ------------------------------------------------------------------ */
        /* Styling                                                             */
        /* ------------------------------------------------------------------ */
        _styleCode (name) {
            const code = styleCodes[String(name)];
            return typeof code === 'number' ? code : null;
        }
        _payload (map, name) {
            const code = map[String(name)];
            return typeof code === 'number' ? String(code) : null;
        }
        /**
         * Wrap text in ANSI codes. Dash's pseudo-console parses only the first
         * parameter of each escape sequence, so every code gets its own sequence.
         */
        styledText (value, overrides) {
            const options = overrides || {};
            const styles = options.styles !== undefined ? options.styles : this.styles;
            const foreground = options.foreground !== undefined ? options.foreground : this.foreground;
            const background = options.background !== undefined ? options.background : this.background;
            let prefix = '';
            for (const code of styles) prefix += ESC(code);
            if (foreground) prefix += ESC(foreground);
            if (background) prefix += ESC(background);
            const text = String(value);
            return prefix ? `${prefix}${text}${RESET}` : text;
        }
        /**
         * Dash renders every array element as an independent line with its own
         * style state, so multi-line text must be styled line by line.
         */
        styledLines (value, overrides) {
            return String(value)
                .replace(/\r\n?/g, '\n')
                .split('\n')
                .map(line => this.styledText(line === '' ? BLANK_LINE : line, overrides))
                .join('\n');
        }
        /* ------------------------------------------------------------------ */
        /* Output                                                              */
        /* ------------------------------------------------------------------ */
        set_stage_mode (args) {
            const raw = String(args.MODE === undefined || args.MODE === null ? '' : args.MODE)
                .trim()
                .toLowerCase();
            const mode = ['console', 'консоль', '1', 'true', 'да'].includes(raw) ? 'console' : '2d';
            const runtime = Scratch.vm && Scratch.vm.runtime;
            if (!runtime) return;
            if (mode === '2d') this.cancelAsk();
            try {
                const vm = Scratch.vm;
                if (vm && typeof vm.setStageMode === 'function') {
                    vm.setStageMode(mode);
                } else if (typeof runtime.setStageMode === 'function') {
                    runtime.setStageMode(mode);
                } else if (runtime.stageMode !== mode) {
                    runtime.stageMode = mode;
                    if (typeof runtime.emit === 'function') {
                        runtime.emit('STAGE_MODE_CHANGED', mode);
                    }
                }
            } catch (error) {
                if (typeof console !== 'undefined' && console.warn) {
                    console.warn('[Console+] setStageMode:', error);
                }
            }
            if (mode === 'console') return this._waitForConsole(1500);
        }
        _waitForConsole (timeout) {
            if (this._api()) return Promise.resolve();
            return new Promise(resolve => {
                const started = Date.now();
                const check = () => {
                    if (this._api() || Date.now() - started >= timeout) return resolve();
                    setTimeout(check, 30);
                };
                setTimeout(check, 0);
            });
        }
        clear () {
            this.cancelAsk();
            const component = this._consoleComponent();
            if (component && typeof component.clear === 'function') {
                component.clear();
            } else {
                this._warnUnavailable();
            }
        }
        print_line (args) {
            this._printLine(args, false);
        }
        print_line_move (args) {
            this._printLine(args, true);
        }
        _printLine (args, moveCursor) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            if (String(args.TEXT) === '') {
                this.blank_line();
                return;
            }
            component.addLine(this.styledLines(args.TEXT), moveCursor);
        }
        print_line_end (args) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            const text = String(args.TEXT);
            const lines = this._lines(component);
            if (text === '') {
                lines.push(BLANK_LINE);
            } else {
                lines.push(...this.styledLines(text).split('\n'));
            }
            this._setLines(component, lines, lines.length, 0);
        }
        blank_line () {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            const lines = this._lines(component);
            const cursor = component.props.cursor || {row: 0, symbol: 0};
            const row = clamp(toInt(cursor.row, 0), 0, lines.length);
            lines.splice(row, 0, BLANK_LINE);
            this._setLines(component, lines, row + 1, 0);
        }
        write (args) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            const raw = String(args.TEXT).replace(/[\r\n]+/g, ' ');
            if (raw === '') return;
            component.print(this.styledText(raw));
        }
        reply (args) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            component.addLine(this.styledLines(`Ответ: ${args.TEXT}`), true);
        }
        print_colored (args) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            if (String(args.TEXT) === '') return this.blank_line();
            const foreground = this._payload(fgCodes, args.COLOR) || String(fgCodes['белый']);
            component.addLine(this.styledLines(args.TEXT, {foreground}), true);
        }
        print_rgb (args) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            if (String(args.TEXT) === '') return this.blank_line();
            const r = clamp(toInt(args.R, 255), 0, 255);
            const g = clamp(toInt(args.G, 128), 0, 255);
            const b = clamp(toInt(args.B, 0), 0, 255);
            component.addLine(
                this.styledLines(args.TEXT, {foreground: `38;2;${r};${g};${b}`}),
                true
            );
        }
        set_foreground (args) {
            this.foreground = this._payload(fgCodes, args.COLOR);
        }
        set_background (args) {
            this.background = this._payload(bgCodes, args.COLOR);
        }
        set_foreground_256 (args) {
            const index = clamp(toInt(args.INDEX, 0), 0, 255);
            this.foreground = `38;5;${index}`;
        }
        set_style (args) {
            const code = this._styleCode(args.STYLE);
            this.styles.clear();
            if (code) this.styles.add(String(code));
        }
        add_style (args) {
            const code = this._styleCode(args.STYLE);
            if (code) this.styles.add(String(code));
        }
        reset_style () {
            this.styles.clear();
            this.foreground = null;
            this.background = null;
        }
        log (args) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            const kind = logStyles[String(args.KIND)] || logStyles['информация'];
            const tag = this.styledText(`[${kind.tag}]`, {
                foreground: String(kind.color),
                styles: new Set(['1'])
            });
            const line = `${ESC('90')}[${nowTime()}]${RESET} ${tag} ${this.styledLines(args.TEXT)}`;
            component.addLine(line, true);
        }
        timestamp (args) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            component.addLine(this.styledLines(`[${nowTime()}] ${args.TEXT}`), true);
        }
        separator (args) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            const raw = toChars(args.CHAR === undefined || args.CHAR === null ? '-' : args.CHAR);
            const glyph = raw[0] || '-';
            const count = clamp(toInt(args.COUNT, 1), 1, 200);
            component.addLine(this.styledText(glyph.repeat(count)), true);
        }
        replace_line (args) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            if (String(args.TEXT) === '') {
                const lines = this._lines(component);
                const cursor = component.props.cursor || {row: 0, symbol: 0};
                const row = clamp(toInt(cursor.row, 0), 0, Math.max(0, lines.length - 1));
                if (!lines.length) {
                    lines.push(BLANK_LINE);
                }
                lines[row] = BLANK_LINE;
                this._setLines(component, lines, row, 0);
                return;
            }
            component.editLine(this.styledLines(args.TEXT));
        }
        replace_symbol (args) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            const chars = toChars(args.TEXT);
            if (!chars.length) return;
            const lines = this._lines(component);
            if (!lines.length) return;
            const cursor = component.props.cursor || {row: 0, symbol: 0};
            const row = clamp(toInt(cursor.row, 0), 0, lines.length - 1);
            const line = lines[row] || '';
            const offset = clamp(toInt(cursor.symbol, 0), 0, line.length);
            let start = 0;
            let end = 0;
            for (const char of Array.from(line)) {
                end = start + char.length;
                if (offset < end) break;
                start = end;
            }
            const after = end > start ? end : start;
            lines[row] = line.slice(0, start) + chars[0] + line.slice(after);
            this._setLines(component, lines, row, offset);
        }
        move_cursor (args) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            const lines = this._lines(component);
            if (!lines.length) return;
            const row = clamp(toInt(args.ROW, 1), 1, lines.length);
            const line = lines[row - 1] || '';
            const column = clamp(toInt(args.COLUMN, 1), 1, Math.max(1, line.length));
            component.props.setConsoleCursor(row - 1, column - 1);
        }
        /* ------------------------------------------------------------------ */
        /* Reading                                                             */
        /* ------------------------------------------------------------------ */
        get_contents () {
            const component = this._api();
            if (!component) return '';
            return this._lines(component).map(cleanText).join('\n');
        }
        get_contents_raw () {
            const component = this._api();
            if (!component) return '';
            return this._lines(component)
                .map(line => {
                    const text = stripMarker(line);
                    return text === BLANK_LINE ? '' : text;
                })
                .join('\n');
        }
        get_line (args) {
            const component = this._api();
            if (!component) return '';
            const lines = this._lines(component);
            const row = clamp(toInt(args.ROW, 1), 1, Math.max(1, lines.length));
            return cleanText(lines[row - 1] || '');
        }
        get_line_raw (args) {
            const component = this._api();
            if (!component) return '';
            const lines = this._lines(component);
            const row = clamp(toInt(args.ROW, 1), 1, Math.max(1, lines.length));
            const text = stripMarker(lines[row - 1] || '');
            return text === BLANK_LINE ? '' : text;
        }
        get_max_lines () {
            const component = this._api();
            return component && component.state ? component.state.linesCount : 0;
        }
        get_current_line_count () {
            const component = this._api();
            return component ? component.props.lines.length : 0;
        }
        shown_lines () {
            const component = this._api();
            return component && component.state ? component.state.shownLinesCount : 0;
        }
        cursor_row () {
            const component = this._api();
            const cursor = component && component.props.cursor;
            return cursor ? toInt(cursor.row, 0) + 1 : 0;
        }
        cursor_column () {
            const component = this._api();
            const cursor = component && component.props.cursor;
            return cursor ? toInt(cursor.symbol, 0) + 1 : 0;
        }
        /* ------------------------------------------------------------------ */
        /* Input state                                                         */
        /* ------------------------------------------------------------------ */
        last_input () {
            return this.lastInput;
        }
        is_input_pending () {
            return this._pendingAsks > 0;
        }
        input_cancelled () {
            return this.lastInputCancelled;
        }
        console_mode () {
            const runtime = Scratch.vm && Scratch.vm.runtime;
            const mode = runtime && runtime.stageMode;
            if (mode) return mode === 'console';
            return Boolean(this._api());
        }
        cancelAsk () {
            this._askGeneration++;
            if (this._activeAsk) {
                this._activeAsk.cancel();
            }
        }
        cancel_ask () {
            this.cancelAsk();
        }
        /**
         * Общая очередь для ask / меню / ожидания клавиши: параллельные вызовы
         * идут по одному, cancelAsk() отменяет и активный, и ждущие.
         */
        _queue (task) {
            const generation = this._askGeneration;
            this._pendingAsks++;
            const run = () => {
                if (generation !== this._askGeneration) return Promise.resolve();
                return task(generation);
            };
            const result = this._askChain.then(run, run);
            this._askChain = result.then(() => undefined, () => undefined);
            return result.finally(() => {
                this._pendingAsks = Math.max(0, this._pendingAsks - 1);
            });
        }
        ask (args) {
            return this._queue(g => this._runAsk({prompt: args.PROMPT}, g));
        }
        ask_password (args) {
            return this._queue(g => this._runAsk({prompt: args.PROMPT, mask: true}, g));
        }
        ask_default (args) {
            return this._queue(g => this._runAsk({prompt: args.PROMPT, initial: args.DEFAULT}, g));
        }
        ask_timed (args) {
            return this._queue(g => this._runAsk({prompt: args.PROMPT, timeout: Number(args.SECONDS)}, g));
        }
        ask_number (args) {
            let min = Number(args.MIN);
            let max = Number(args.MAX);
            if (!Number.isFinite(min)) min = -Infinity;
            if (!Number.isFinite(max)) max = Infinity;
            if (min > max) [min, max] = [max, min];
            let hint = 'Введите число.';
            if (Number.isFinite(min) && Number.isFinite(max)) hint = `Введите число от ${min} до ${max}.`;
            else if (Number.isFinite(min)) hint = `Введите число не меньше ${min}.`;
            else if (Number.isFinite(max)) hint = `Введите число не больше ${max}.`;
            return this._queue(async generation => {
                for (;;) {
                    if (generation !== this._askGeneration) return;
                    await this._runAsk({prompt: args.PROMPT, silent: true}, generation);
                    if (this.lastInputCancelled || generation !== this._askGeneration) return;
                    const text = this.lastInput.trim().replace(',', '.');
                    const number = text === '' ? NaN : Number(text);
                    if (Number.isFinite(number) && number >= min && number <= max) {
                        this.lastInput = String(number);
                        this._emitInputDone();
                        return;
                    }
                    this._appendLine(this.styledText(hint, {foreground: '91'}));
                }
            });
        }
        wait_key (args) {
            return this._queue(g => this._runKeyWait(String(args.TEXT), g));
        }
        choose_menu (args) {
            const items = splitItems(args.ITEMS, 50);
            const title = String(args.TITLE === undefined || args.TITLE === null ? '' : args.TITLE);
            if (!items.length) {
                this.lastInput = '';
                this.lastChoice = 0;
                this.lastInputCancelled = true;
                return;
            }
            return this._queue(g => this._runMenu(title, items, g));
        }
        ask_yes_no (args) {
            this.lastConfirm = false;
            const title = String(args.PROMPT === undefined || args.PROMPT === null ? '' : args.PROMPT);
            return this._queue(async g => {
                this.lastConfirm = false;
                await this._runMenu(title, ['Да', 'Нет'], g);
                this.lastConfirm = !this.lastInputCancelled && this.lastChoice === 1;
            });
        }
        confirmed () {
            return this.lastConfirm;
        }
        last_key () {
            return this.lastKey;
        }
        last_choice () {
            return this.lastChoice;
        }
        input_timed_out () {
            return this.lastInputTimedOut;
        }
        when_input_done () {
            // Хэт без «края»: его запускает _emitInputDone(), здесь просто пропускаем поток.
            return true;
        }
        _emitInputDone () {
            const runtime = Scratch.vm && Scratch.vm.runtime;
            if (runtime && typeof runtime.startHats === 'function') {
                runtime.startHats('dashconsoleplusplus_when_input_done');
            }
        }
        _isEditable (target) {
            if (!target) return false;
            if (target.isContentEditable) return true;
            if (/^(INPUT|TEXTAREA|SELECT)$/i.test(target.tagName || '')) return true;
            return typeof target.closest === 'function' &&
                Boolean(target.closest('[contenteditable="true"], [role="textbox"]'));
        }
        _questionLines (prompt) {
            const raw = String(prompt === undefined || prompt === null ? '' : prompt)
                .replace(/\r\n?/g, '\n')
                .split('\n');
            if (raw.length === 1 && raw[0] === '') return [];
            return raw.map((line, index) => (index === 0 ? `> ${line}` : `  ${line}`));
        }
        /** Добавить строку в самый низ консоли (с пустой строкой под ней). */
        _appendLine (text) {
            const api = this._api();
            if (!api) return;
            const lines = this._lines(api);
            while (lines.length && lines[lines.length - 1] === '') lines.pop();
            lines.push(...String(text).split('\n'));
            lines.push('');
            this._setLines(api, lines, lines.length - 1, 0);
        }
        /**
         * Найти последнюю строку с невидимым маркером и заменить её (replaceLast),
         * иначе добавить новую строку внизу.
         */
        _putLine (marker, line, replaceLast) {
            const api = this._api();
            if (!api) return false;
            const lines = this._lines(api);
            let index = -1;
            if (replaceLast) {
                for (let i = lines.length - 1; i >= 0; i--) {
                    if (typeof lines[i] === 'string' && lines[i].startsWith(marker)) {
                        index = i;
                        break;
                    }
                }
            }
            let row;
            if (index === -1) {
                while (lines.length && lines[lines.length - 1] === '') lines.pop();
                lines.push(line);
                lines.push('');
                row = lines.length - 1;
            } else {
                lines[index] = line;
                const cursor = api.props.cursor || {row: lines.length - 1, symbol: 0};
                row = toInt(cursor.row, lines.length - 1);
            }
            this._setLines(api, lines, row, 0);
            return true;
        }
        _runAsk (opts, generation) {
            const component = this._api();
            this.lastInput = '';
            this.lastInputCancelled = false;
            this.lastInputTimedOut = false;
            if (!component || typeof document === 'undefined') {
                this._warnUnavailable();
                this.lastInputCancelled = true;
                return Promise.resolve();
            }
            const runtime = Scratch.vm && Scratch.vm.runtime;
            if (runtime && runtime.stageMode && runtime.stageMode !== 'console') {
                this._warnUnavailable();
                this.lastInputCancelled = true;
                return Promise.resolve();
            }
            return new Promise(resolve => {
                const questionLines = this._questionLines(opts.prompt);
                const mask = Boolean(opts.mask);
                const shown = char => (mask ? '•' : char);
                const chars = [];
                let caret = 0;
                let caretVisible = true;
                let done = false;
                let timer = null;
                let timeoutTimer = null;
                let historyIndex = this._history.length;
                let draft = '';
                const marker = INPUT_MARKER;
                const markerLength = marker.length;
                const answerText = () => chars.join('');
                const shownBefore = () => chars.slice(0, caret).map(shown).join('');
                const caretColumn = () => markerLength + ANSWER_PREFIX.length + shownBefore().length;
                const renderAnswer = visible => {
                    const before = shownBefore();
                    const after = chars.slice(caret + 1).map(shown).join('');
                    const under = caret < chars.length ? shown(chars[caret]) : ' ';
                    if (!visible) {
                        return ANSWER_PREFIX + before + under + after;
                    }
                    return `${ANSWER_PREFIX}${before}${ESC('47')}${ESC('30')}${under}${RESET}${after}`;
                };
                const findMarker = lines => {
                    for (let index = lines.length - 1; index >= 0; index--) {
                        if (typeof lines[index] === 'string' && lines[index].startsWith(marker)) {
                            return index;
                        }
                    }
                    return -1;
                };
                if (opts.initial !== undefined && opts.initial !== null) {
                    const initial = String(opts.initial)
                        .replace(/[\r\n\t]+/g, ' ')
                        .replace(/[\x00-\x1f\x7f]/g, '');
                    chars.push(...toChars(initial).slice(0, MAX_INPUT_LENGTH));
                    caret = chars.length;
                }
                const startLines = this._lines(component);
                while (startLines.length && startLines[startLines.length - 1] === '') startLines.pop();
                startLines.push(...questionLines, marker + renderAnswer(true));
                this._setLines(component, startLines, startLines.length - 1, caretColumn());
                const render = () => {
                    if (done) return;
                    const api = this._api();
                    if (!api) return;
                    const lines = this._lines(api);
                    const display = marker + renderAnswer(caretVisible);
                    let index = findMarker(lines);
                    if (index === -1) {
                        while (lines.length && lines[lines.length - 1] === '') lines.pop();
                        lines.push(...questionLines, display);
                        index = lines.length - 1;
                    } else {
                        lines[index] = display;
                    }
                    this._setLines(api, lines, index, caretColumn());
                };
                const resetBlink = () => {
                    caretVisible = true;
                    if (timer !== null) clearInterval(timer);
                    timer = setInterval(() => {
                        if (done) return;
                        caretVisible = !caretVisible;
                        render();
                    }, BLINK_INTERVAL);
                };
                const setAnswer = value => {
                    const next = toChars(value);
                    chars.length = 0;
                    chars.push(...next.slice(0, MAX_INPUT_LENGTH));
                    caret = chars.length;
                    resetBlink();
                    render();
                };
                const insertText = value => {
                    const clean = String(value)
                        .replace(/[\r\n\t]+/g, ' ')
                        .replace(/[\x00-\x1f\x7f]/g, '');
                    const incoming = toChars(clean);
                    if (!incoming.length) return;
                    const room = MAX_INPUT_LENGTH - chars.length;
                    if (room <= 0) return;
                    const added = incoming.slice(0, room);
                    chars.splice(caret, 0, ...added);
                    caret += added.length;
                    resetBlink();
                    render();
                };
                const deleteWord = () => {
                    if (caret === 0) return;
                    let index = caret;
                    while (index > 0 && /\s/.test(chars[index - 1])) index--;
                    while (index > 0 && !/\s/.test(chars[index - 1])) index--;
                    chars.splice(index, caret - index);
                    caret = index;
                };
                const historyPrev = () => {
                    const history = this._history;
                    if (mask || !history.length) return;
                    if (historyIndex === history.length) draft = answerText();
                    historyIndex = Math.max(0, historyIndex - 1);
                    setAnswer(history[historyIndex]);
                };
                const historyNext = () => {
                    const history = this._history;
                    if (mask || historyIndex >= history.length) return;
                    historyIndex++;
                    setAnswer(historyIndex === history.length ? draft : history[historyIndex]);
                };
                const finish = (cancelled, timedOut) => {
                    if (done) return;
                    done = true;
                    if (timer !== null) clearInterval(timer);
                    timer = null;
                    if (timeoutTimer !== null) clearTimeout(timeoutTimer);
                    timeoutTimer = null;
                    document.removeEventListener('keydown', onKeyDown, true);
                    document.removeEventListener('paste', onPaste, true);
                    this._activeAsk = null;
                    if (generation !== this._askGeneration) {
                        cancelled = true;
                        timedOut = false;
                    }
                    const value = answerText();
                    this.lastInput = cancelled ? '' : value;
                    this.lastInputCancelled = Boolean(cancelled);
                    this.lastInputTimedOut = Boolean(cancelled && timedOut);
                    if (!cancelled && !mask && value !== '') {
                        if (this._history[this._history.length - 1] !== value) {
                            this._history.push(value);
                            if (this._history.length > MAX_HISTORY) this._history.shift();
                        }
                    }
                    const api = this._api();
                    if (api) {
                        const lines = this._lines(api);
                        let finalLine = ANSWER_PREFIX + chars.map(shown).join('');
                        if (cancelled) {
                            finalLine += ` ${ESC('90')}${timedOut ? '(время вышло)' : '^C'}${RESET}`;
                        }
                        const index = findMarker(lines);
                        if (index === -1) {
                            while (lines.length && lines[lines.length - 1] === '') lines.pop();
                            lines.push(...questionLines, finalLine);
                        } else {
                            lines[index] = finalLine;
                        }
                        lines.push('');
                        this._setLines(api, lines, lines.length - 1, 0);
                    }
                    if (!cancelled && !opts.silent) this._emitInputDone();
                    resolve();
                };
                const onKeyDown = event => {
                    if (done) return;
                    if (event.isComposing || event.keyCode === 229) return;
                    if (this._isEditable(event.target)) return;
                    const altGraph = typeof event.getModifierState === 'function' &&
                        event.getModifierState('AltGraph');
                    const shortcut = (event.ctrlKey && !altGraph) || event.metaKey;
                    let handled = true;
                    if (shortcut) {
                        const key = String(event.key).toLowerCase();
                        if (key === 'v') {
                            handled = false;
                        } else if (key === 'c') {
                            finish(true);
                        } else if (key === 'u') {
                            chars.length = 0;
                            caret = 0;
                            resetBlink();
                            render();
                        } else if (key === 'w') {
                            deleteWord();
                            resetBlink();
                            render();
                        } else {
                            handled = false;
                        }
                    } else {
                        switch (event.key) {
                        case 'Enter':
                            finish(false);
                            break;
                        case 'Escape':
                            finish(true);
                            break;
                        case 'Backspace':
                            if (caret > 0) {
                                chars.splice(caret - 1, 1);
                                caret--;
                                resetBlink();
                                render();
                            }
                            break;
                        case 'Delete':
                            if (caret < chars.length) {
                                chars.splice(caret, 1);
                                resetBlink();
                                render();
                            }
                            break;
                        case 'ArrowLeft':
                            caret = Math.max(0, caret - 1);
                            resetBlink();
                            render();
                            break;
                        case 'ArrowRight':
                            caret = Math.min(chars.length, caret + 1);
                            resetBlink();
                            render();
                            break;
                        case 'Home':
                            caret = 0;
                            resetBlink();
                            render();
                            break;
                        case 'End':
                            caret = chars.length;
                            resetBlink();
                            render();
                            break;
                        case 'ArrowUp':
                            historyPrev();
                            break;
                        case 'ArrowDown':
                            historyNext();
                            break;
                        default: {
                            const key = event.key || '';
                            const printable = key.length === 1 ||
                                (key.length === 2 && key.codePointAt(0) > 0xffff);
                            const blockedModifier = (event.altKey && !altGraph) ||
                                (event.ctrlKey && !altGraph) || event.metaKey;
                            if (!printable || blockedModifier) {
                                handled = false;
                            } else {
                                insertText(key);
                            }
                        }
                        }
                    }
                    if (handled) {
                        event.preventDefault();
                        event.stopPropagation();
                    }
                };
                const onPaste = event => {
                    if (done) return;
                    if (this._isEditable(event.target)) return;
                    const data = event.clipboardData && event.clipboardData.getData('text/plain');
                    if (!data) return;
                    event.preventDefault();
                    event.stopPropagation();
                    insertText(data);
                };
                this._activeAsk = {cancel: () => finish(true)};
                document.addEventListener('keydown', onKeyDown, true);
                document.addEventListener('paste', onPaste, true);
                resetBlink();
                const seconds = Number(opts.timeout);
                if (Number.isFinite(seconds) && seconds > 0) {
                    timeoutTimer = setTimeout(() => finish(true, true), seconds * 1000);
                }
            });
        }
        /* ------------------------------------------------------------------ */
        /* Ожидание клавиши                                                    */
        /* ------------------------------------------------------------------ */
        _runKeyWait (text, generation) {
            this.lastKey = '';
            if (typeof document === 'undefined') return Promise.resolve();
            if (text !== '' && this._api()) this._appendLine(this.styledLines(text));
            return new Promise(resolve => {
                let done = false;
                const finish = key => {
                    if (done) return;
                    done = true;
                    document.removeEventListener('keydown', onKeyDown, true);
                    this._activeAsk = null;
                    this.lastKey = generation !== this._askGeneration ? '' : key;
                    resolve();
                };
                const onKeyDown = event => {
                    if (done) return;
                    if (event.isComposing || event.keyCode === 229) return;
                    const ignored = ['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock',
                        'NumLock', 'ScrollLock', 'Dead'];
                    if (ignored.includes(event.key)) return;
                    if (this._isEditable(event.target)) return;
                    event.preventDefault();
                    event.stopPropagation();
                    finish(event.key === ' ' ? 'Space' : String(event.key));
                };
                this._activeAsk = {cancel: () => finish('')};
                document.addEventListener('keydown', onKeyDown, true);
            });
        }
        /* ------------------------------------------------------------------ */
        /* Меню выбора стрелками                                               */
        /* ------------------------------------------------------------------ */
        _runMenu (title, items, generation) {
            const component = this._api();
            this.lastInput = '';
            this.lastChoice = 0;
            this.lastInputCancelled = false;
            this.lastInputTimedOut = false;
            if (!component || typeof document === 'undefined') {
                this._warnUnavailable();
                this.lastInputCancelled = true;
                return Promise.resolve();
            }
            const runtime = Scratch.vm && Scratch.vm.runtime;
            if (runtime && runtime.stageMode && runtime.stageMode !== 'console') {
                this._warnUnavailable();
                this.lastInputCancelled = true;
                return Promise.resolve();
            }
            return new Promise(resolve => {
                const marker = MENU_MARKER;
                const titleLines = title === '' ? [] :
                    title.replace(/\r\n?/g, '\n').split('\n').map(line => `> ${line}`);
                let selected = 0;
                let done = false;
                const itemLine = index => {
                    const text = `${index + 1}. ${items[index]}`;
                    return index === selected ?
                        `${ESC('47')}${ESC('30')}▶ ${text}${RESET}` :
                        `  ${text}`;
                };
                const block = () => items.map((item, index) => (index === 0 ? marker : '') + itemLine(index));
                const findStart = lines => {
                    for (let index = lines.length - 1; index >= 0; index--) {
                        if (typeof lines[index] === 'string' && lines[index].startsWith(marker)) {
                            return index;
                        }
                    }
                    return -1;
                };
                const draw = () => {
                    if (done) return;
                    const api = this._api();
                    if (!api) return;
                    const lines = this._lines(api);
                    let index = findStart(lines);
                    if (index === -1) {
                        while (lines.length && lines[lines.length - 1] === '') lines.pop();
                        lines.push(...titleLines);
                        index = lines.length;
                        lines.push(...block(), '');
                    } else {
                        lines.splice(index, items.length, ...block());
                    }
                    this._setLines(api, lines, index + items.length, 0);
                };
                const finish = cancelled => {
                    if (done) return;
                    done = true;
                    document.removeEventListener('keydown', onKeyDown, true);
                    this._activeAsk = null;
                    if (generation !== this._askGeneration) cancelled = true;
                    this.lastInputCancelled = Boolean(cancelled);
                    this.lastInput = cancelled ? '' : items[selected];
                    this.lastChoice = cancelled ? 0 : selected + 1;
                    const api = this._api();
                    if (api) {
                        const lines = this._lines(api);
                        const result = cancelled ? `> ${ESC('90')}^C${RESET}` : `> ${items[selected]}`;
                        const index = findStart(lines);
                        if (index === -1) {
                            while (lines.length && lines[lines.length - 1] === '') lines.pop();
                            lines.push(...titleLines, result, '');
                            this._setLines(api, lines, lines.length - 1, 0);
                        } else {
                            lines.splice(index, items.length, result);
                            this._setLines(api, lines, index + 1, 0);
                        }
                    }
                    if (!cancelled) this._emitInputDone();
                    resolve();
                };
                const onKeyDown = event => {
                    if (done) return;
                    if (event.isComposing || event.keyCode === 229) return;
                    if (this._isEditable(event.target)) return;
                    let handled = true;
                    if ((event.ctrlKey || event.metaKey) && String(event.key).toLowerCase() === 'c') {
                        finish(true);
                    } else if (event.ctrlKey || event.metaKey || event.altKey) {
                        handled = false;
                    } else {
                        switch (event.key) {
                        case 'ArrowUp':
                            selected = (selected + items.length - 1) % items.length;
                            draw();
                            break;
                        case 'ArrowDown':
                            selected = (selected + 1) % items.length;
                            draw();
                            break;
                        case 'Home':
                            selected = 0;
                            draw();
                            break;
                        case 'End':
                            selected = items.length - 1;
                            draw();
                            break;
                        case 'Enter':
                            finish(false);
                            break;
                        case 'Escape':
                            finish(true);
                            break;
                        default:
                            if (/^[1-9]$/.test(event.key) && Number(event.key) <= items.length) {
                                selected = Number(event.key) - 1;
                                if (items.length <= 9) finish(false);
                                else draw();
                            } else {
                                handled = false;
                            }
                        }
                    }
                    if (handled) {
                        event.preventDefault();
                        event.stopPropagation();
                    }
                };
                this._activeAsk = {cancel: () => finish(true)};
                document.addEventListener('keydown', onKeyDown, true);
                draw();
            });
        }
        /* ------------------------------------------------------------------ */
        /* Прогресс-бар                                                        */
        /* ------------------------------------------------------------------ */
        progress (args) {
            if (!this._api()) return this._warnUnavailable();
            const maxRaw = Number(args.MAX);
            const max = Number.isFinite(maxRaw) && maxRaw > 0 ? maxRaw : 100;
            const valueRaw = Number(args.VALUE);
            const value = clamp(Number.isFinite(valueRaw) ? valueRaw : 0, 0, max);
            const length = clamp(toInt(args.LENGTH, 20), 3, 100);
            const ratio = value / max;
            const filled = Math.round(ratio * length);
            const percent = Math.round(ratio * 100);
            const color = this._payload(fgCodes, args.COLOR) || '92';
            const line = PROGRESS_MARKER + '[' + ESC(color) + '█'.repeat(filled) + RESET +
                ESC('90') + '░'.repeat(length - filled) + RESET + `] ${percent}%`;
            this._putLine(PROGRESS_MARKER, line, String(args.MODE) === 'update');
        }
        /* ------------------------------------------------------------------ */
        /* Печатная машинка                                                    */
        /* ------------------------------------------------------------------ */
        async type_text (args) {
            if (!this._api()) return this._warnUnavailable();
            const generation = this._askGeneration;
            const cpsRaw = Number(args.CPS);
            const cps = clamp(Number.isFinite(cpsRaw) && cpsRaw > 0 ? cpsRaw : 20, 1, 2000);
            const interval = Math.max(16, 1000 / cps);
            const step = Math.max(1, Math.round(cps * interval / 1000));
            const sourceLines = String(args.TEXT).replace(/\r\n?/g, '\n').split('\n');
            for (const source of sourceLines) {
                const chars = toChars(source);
                const render = count => {
                    const typed = chars.slice(0, count).join('');
                    return this.styledText(typed === '' ? BLANK_LINE : typed);
                };
                this._putLine(TYPE_MARKER, TYPE_MARKER + render(0), false);
                let count = 0;
                while (count < chars.length) {
                    await sleep(interval);
                    if (generation !== this._askGeneration || !this._api()) return;
                    count = Math.min(chars.length, count + step);
                    this._putLine(TYPE_MARKER, TYPE_MARKER + render(count), true);
                }
                this._putLine(TYPE_MARKER, render(chars.length), true);
            }
        }
        /* ------------------------------------------------------------------ */
        /* Рамка                                                               */
        /* ------------------------------------------------------------------ */
        print_box (args) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            const set = BOX_STYLES[String(args.STYLE)] || BOX_STYLES['одинарная'];
            const rows = String(args.TEXT)
                .replace(/\r\n?/g, '\n')
                .split('\n')
                .map(row => toChars(row.replace(/\t/g, ' ')));
            const width = rows.reduce((max, row) => Math.max(max, row.length), 1);
            const lines = [set[0] + set[1].repeat(width + 2) + set[2]];
            for (const row of rows) {
                lines.push(
                    set[3] + NBSP + row.join('') + NBSP.repeat(width - row.length) + NBSP + set[3]
                );
            }
            lines.push(set[4] + set[1].repeat(width + 2) + set[5]);
            component.addLine(lines.map(line => this.styledText(line)).join('\n'), true);
        }
        /* ------------------------------------------------------------------ */
        /* Таблица                                                             */
        /* ------------------------------------------------------------------ */
        _parseTable (data) {
            const text = String(data).trim();
            let rows = null;
            let header = false;
            if (text.startsWith('[') || text.startsWith('{')) {
                try {
                    const json = JSON.parse(text);
                    if (Array.isArray(json)) {
                        const allObjects = json.length > 0 &&
                            json.every(item => item && typeof item === 'object' && !Array.isArray(item));
                        if (allObjects) {
                            const keys = [];
                            json.forEach(item => Object.keys(item).forEach(key => {
                                if (!keys.includes(key)) keys.push(key);
                            }));
                            rows = [keys, ...json.map(item => keys.map(key => item[key]))];
                            header = true;
                        } else {
                            rows = json.map(item => (Array.isArray(item) ? item : [item]));
                        }
                    } else if (json && typeof json === 'object') {
                        rows = Object.keys(json).map(key => [key, json[key]]);
                    }
                } catch (error) {
                    rows = null;
                }
            }
            if (!rows) rows = text.split(/\r?\n/).map(line => line.split('|'));
            const cell = value => {
                let result;
                if (value === undefined || value === null) result = '';
                else if (typeof value === 'object') result = JSON.stringify(value);
                else result = String(value);
                result = result.replace(/[\r\n\t]+/g, ' ').trim();
                const chars = toChars(result);
                return chars.length > 40 ? chars.slice(0, 39).join('') + '…' : result;
            };
            return {rows: rows.slice(0, 200).map(row => row.map(cell)), header};
        }
        print_table (args) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            const parsed = this._parseTable(args.DATA);
            const rows = parsed.rows;
            const columns = rows.reduce((max, row) => Math.max(max, row.length), 0);
            if (!rows.length || columns === 0) return;
            const header = parsed.header || String(args.HEADER) === 'yes';
            const widths = [];
            for (let c = 0; c < columns; c++) {
                widths.push(rows.reduce((max, row) => Math.max(max, toChars(row[c] || '').length), 1));
            }
            const hline = (left, mid, right) =>
                left + widths.map(width => '─'.repeat(width + 2)).join(mid) + right;
            const rowLine = row => '│' + widths.map((width, c) => {
                const text = row[c] || '';
                return NBSP + text + NBSP.repeat(width - toChars(text).length) + NBSP;
            }).join('│') + '│';
            const out = [this.styledText(hline('┌', '┬', '┐'))];
            rows.forEach((row, index) => {
                if (header && index === 0) {
                    out.push(this.styledText(rowLine(row), {styles: new Set(['1'])}));
                    out.push(this.styledText(hline('├', '┼', '┤')));
                } else {
                    out.push(this.styledText(rowLine(row)));
                }
            });
            out.push(this.styledText(hline('└', '┴', '┘')));
            component.addLine(out.join('\n'), true);
        }
        /* ------------------------------------------------------------------ */
        /* Цветная разметка [красный]текст[/]                                  */
        /* ------------------------------------------------------------------ */
        _markupAction (rawTag) {
            const tag = rawTag.trim().toLowerCase();
            if (tag === '/' || tag === 'сброс' || tag === 'обычный') return {type: 'reset'};
            const hex = /^(фон-|bg-)?#([0-9a-f]{6})$/.exec(tag);
            if (hex) {
                const r = parseInt(hex[2].slice(0, 2), 16);
                const g = parseInt(hex[2].slice(2, 4), 16);
                const b = parseInt(hex[2].slice(4, 6), 16);
                return hex[1] ?
                    {type: 'bg', value: `48;2;${r};${g};${b}`} :
                    {type: 'fg', value: `38;2;${r};${g};${b}`};
            }
            if (typeof fgCodes[tag] === 'number') return {type: 'fg', value: String(fgCodes[tag])};
            if (tag.startsWith('фон-') && typeof bgCodes[tag.slice(4)] === 'number') {
                return {type: 'bg', value: String(bgCodes[tag.slice(4)])};
            }
            if (typeof styleCodes[tag] === 'number' && styleCodes[tag] !== 0) {
                return {type: 'style', value: String(styleCodes[tag])};
            }
            return null;
        }
        _markupLines (value) {
            const baseFg = this.foreground;
            const baseBg = this.background;
            const baseStyles = new Set(this.styles);
            let fg = baseFg;
            let bg = baseBg;
            let styles = new Set(baseStyles);
            return String(value).replace(/\r\n?/g, '\n').split('\n').map(line => {
                let out = '';
                let buffer = '';
                let last = 0;
                const flush = () => {
                    if (buffer !== '') {
                        out += this.styledText(buffer, {foreground: fg, background: bg, styles});
                        buffer = '';
                    }
                };
                const re = /\[([^\[\]\n]*)\]/g;
                let match;
                while ((match = re.exec(line)) !== null) {
                    const action = this._markupAction(match[1]);
                    if (!action) continue;
                    buffer += line.slice(last, match.index);
                    last = match.index + match[0].length;
                    flush();
                    if (action.type === 'reset') {
                        fg = baseFg;
                        bg = baseBg;
                        styles = new Set(baseStyles);
                    } else if (action.type === 'fg') {
                        fg = action.value;
                    } else if (action.type === 'bg') {
                        bg = action.value;
                    } else {
                        styles = new Set(styles);
                        styles.add(action.value);
                    }
                }
                buffer += line.slice(last);
                flush();
                return out === '' ? BLANK_LINE : out;
            });
        }
        print_markup (args) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            component.addLine(this._markupLines(args.TEXT).join('\n'), true);
        }
        /* ------------------------------------------------------------------ */
        /* Управление строками, буфер, файл                                    */
        /* ------------------------------------------------------------------ */
        delete_line (args) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            const lines = this._lines(component);
            const row = toInt(args.ROW, 1);
            if (row < 1 || row > lines.length) return;
            lines.splice(row - 1, 1);
            const cursor = component.props.cursor || {row: 0, symbol: 0};
            let cursorRow = toInt(cursor.row, 0);
            if (cursorRow > row - 1) cursorRow--;
            this._setLines(component, lines, cursorRow, toInt(cursor.symbol, 0));
        }
        insert_line (args) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            const lines = this._lines(component);
            const row = clamp(toInt(args.ROW, 1), 1, lines.length + 1);
            const text = String(args.TEXT);
            const added = text === '' ? [BLANK_LINE] : this.styledLines(text).split('\n');
            lines.splice(row - 1, 0, ...added);
            const cursor = component.props.cursor || {row: 0, symbol: 0};
            let cursorRow = toInt(cursor.row, 0);
            if (cursorRow >= row - 1) cursorRow += added.length;
            this._setLines(component, lines, cursorRow, toInt(cursor.symbol, 0));
        }
        async copy_console () {
            const text = this.get_contents();
            try {
                if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(text);
                    return;
                }
            } catch (error) {
                // пробуем запасной способ ниже
            }
            try {
                const area = document.createElement('textarea');
                area.value = text;
                area.style.position = 'fixed';
                area.style.opacity = '0';
                document.body.appendChild(area);
                area.select();
                document.execCommand('copy');
                area.remove();
            } catch (error) {
                if (typeof console !== 'undefined' && console.warn) {
                    console.warn('[Console+] Не удалось скопировать в буфер:', error);
                }
            }
        }
        save_console (args) {
            if (typeof document === 'undefined') return;
            let name = String(args.NAME).trim().replace(/[\\/:*?"<>|]+/g, '_');
            if (name === '') name = 'console';
            if (!/\.txt$/i.test(name)) name += '.txt';
            const text = this.get_contents().replace(/\n/g, '\r\n');
            const blob = new Blob(['\ufeff', text], {type: 'text/plain;charset=utf-8'});
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = name;
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
        /* ================================================================== */
        /* НОВОЕ в v3                                                          */
        /* ================================================================== */
        /* 1. Анимация загрузки (спиннер) */
        async spinner (args) {
            if (!this._api()) return this._warnUnavailable();
            const generation = this._askGeneration;
            const seconds = clamp(toNum(args.SECONDS, 3), 0.1, 600);
            const text = String(args.TEXT).replace(/[\r\n]+/g, ' ');
            const end = Date.now() + seconds * 1000;
            let frame = 0;
            while (Date.now() < end) {
                const line = SPIN_MARKER + ESC(96) + SPINNER_FRAMES[frame % SPINNER_FRAMES.length] +
                    RESET + ' ' + this.styledText(text);
                this._putLine(SPIN_MARKER, line, frame > 0);
                frame++;
                await sleep(80);
                if (generation !== this._askGeneration || !this._api()) return;
            }
            this._putLine(SPIN_MARKER, ESC(92) + '✔' + RESET + ' ' + this.styledText(text), true);
        }
        /* 2. Обратный отсчёт */
        async countdown (args) {
            if (!this._api()) return this._warnUnavailable();
            const generation = this._askGeneration;
            const from = clamp(toInt(args.FROM, 3), 1, 3600);
            const finalText = String(args.FINAL).replace(/[\r\n]+/g, ' ');
            const start = Date.now();
            for (let n = from; n >= 1; n--) {
                const color = n <= 3 ? '91' : '93';
                this._putLine(COUNT_MARKER, COUNT_MARKER + ESC(1) + ESC(color) + n + RESET, n !== from);
                await sleep(Math.max(0, start + (from - n + 1) * 1000 - Date.now()));
                if (generation !== this._askGeneration || !this._api()) return;
            }
            this._putLine(
                COUNT_MARKER,
                this.styledText(finalText === '' ? BLANK_LINE : finalText, {
                    foreground: '92',
                    styles: new Set(['1'])
                }),
                true
            );
        }
        /* 4. Выравнивание текста */
        print_aligned (args) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            const width = clamp(toInt(args.WIDTH, 40), 1, 300);
            const align = String(args.ALIGN);
            const lines = String(args.TEXT).replace(/\r\n?/g, '\n').split('\n').map(line => {
                const chars = toChars(line.replace(/\t/g, ' '));
                const free = Math.max(0, width - chars.length);
                let left = 0;
                let right = 0;
                if (align === 'center') {
                    left = Math.floor(free / 2);
                    right = free - left;
                } else if (align === 'right') {
                    left = free;
                } else {
                    right = free;
                }
                return this.styledText(NBSP.repeat(left) + chars.join('') + NBSP.repeat(right));
            });
            component.addLine(lines.join('\n'), true);
        }
        /* 5. Перенос по словам */
        print_wrapped (args) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            const width = clamp(toInt(args.WIDTH, 24), 2, 300);
            const lines = wrapText(args.TEXT, width);
            component.addLine(this.styledLines(lines.join('\n')), true);
        }
        /* 6. Гистограмма */
        print_chart (args) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            const parsed = this._parseTable(args.DATA);
            let rows = parsed.rows;
            if (parsed.header) rows = rows.slice(1);
            rows = rows.filter(row => row.length > 0 && !(row.length === 1 && row[0] === ''));
            if (!rows.length) return;
            const items = rows.map(row => {
                const text = row.length > 1 ? row[1] : '';
                const number = Number(String(text).replace(',', '.'));
                return {
                    label: row[0] || '',
                    text,
                    value: Number.isFinite(number) ? Math.max(0, number) : 0
                };
            });
            const labelWidth = items.reduce((max, item) => Math.max(max, toChars(item.label).length), 1);
            const maxValue = items.reduce((max, item) => Math.max(max, item.value), 0);
            const width = clamp(toInt(args.WIDTH, 30), 5, 100);
            const color = this._payload(fgCodes, args.COLOR) || '96';
            const out = items.map(item => {
                let length = maxValue > 0 ? Math.round(item.value / maxValue * width) : 0;
                if (item.value > 0) length = Math.max(1, length);
                const label = item.label + NBSP.repeat(labelWidth - toChars(item.label).length);
                return this.styledText(`${label} │`) + ESC(color) + '█'.repeat(length) + RESET +
                    this.styledText(` ${item.text}`);
            });
            component.addLine(out.join('\n'), true);
        }
        /* 7-8. Раскраска по символам: радуга и градиент */
        _paintLines (value, colorAt) {
            return String(value).replace(/\r\n?/g, '\n').split('\n').map(line => {
                const chars = toChars(line.replace(/\t/g, ' '));
                if (!chars.length) return BLANK_LINE;
                return chars.map((char, index) => (
                    char === ' ' ? char :
                        this.styledText(char, {foreground: colorAt(index, chars.length)})
                )).join('');
            });
        }
        print_rainbow (args) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            const lines = this._paintLines(args.TEXT, (index, count) => {
                const [r, g, b] = hsvToRgb((index / Math.max(1, count)) * 360, 0.85, 1);
                return `38;2;${r};${g};${b}`;
            });
            component.addLine(lines.join('\n'), true);
        }
        print_gradient (args) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            const from = parseHex(args.FROM, 0xff0055);
            const to = parseHex(args.TO, 0x00c8ff);
            const lines = this._paintLines(args.TEXT, (index, count) => {
                const t = count > 1 ? index / (count - 1) : 0;
                const rgb = from.map((c, k) => Math.round(c + (to[k] - c) * t));
                return `38;2;${rgb[0]};${rgb[1]};${rgb[2]}`;
            });
            component.addLine(lines.join('\n'), true);
        }
        /* 9. Списки */
        print_list (args) {
            const component = this._api();
            if (!component) return this._warnUnavailable();
            const items = splitItems(args.ITEMS, 200);
            if (!items.length) return;
            const kind = String(args.KIND);
            const digits = String(items.length).length;
            const letters = 'abcdefghijklmnopqrstuvwxyz';
            const lines = items.map((item, index) => {
                let mark;
                switch (kind) {
                case 'numbers':
                    mark = `${String(index + 1).padStart(digits, NBSP)}.`;
                    break;
                case 'letters':
                    mark = `${letters[index % 26]}.`;
                    break;
                case 'todo':
                    mark = '☐';
                    break;
                case 'done':
                    mark = '☑';
                    break;
                default:
                    mark = '•';
                }
                return this.styledText(`${NBSP}${NBSP}${mark} ${item}`);
            });
            component.addLine(lines.join('\n'), true);
        }
        /* 10. Поиск по консоли */
        find_line (args) {
            const component = this._api();
            if (!component) return 0;
            const needle = String(args.TEXT).toLowerCase();
            if (needle === '') return 0;
            const lines = component.props.lines;
            for (let index = 0; index < lines.length; index++) {
                if (cleanText(lines[index]).toLowerCase().includes(needle)) return index + 1;
            }
            return 0;
        }
        count_lines (args) {
            const component = this._api();
            if (!component) return 0;
            const needle = String(args.TEXT).toLowerCase();
            if (needle === '') return 0;
            let count = 0;
            for (const line of component.props.lines) {
                if (cleanText(line).toLowerCase().includes(needle)) count++;
            }
            return count;
        }
    }
    Scratch.extensions.register(new ConsolePlusPlus());
})(Scratch);