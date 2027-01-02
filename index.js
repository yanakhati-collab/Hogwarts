import { extension_settings, getContext } from "../../../extensions.js";
import { saveSettingsDebounced, eventSource, event_types } from "../../../../script.js";
import { EN } from "./en.js";

// ---------- Language: Russian is the source, en.js holds the English ----------

const isEn = () => extension_settings.house_points_tracker?.lang === "en";
const L = (ru, en) => (isEn() ? en : ru);
const T = (text) => (isEn() ? EN[text] ?? text : text);
// back to the stored Russian value when the player saves a form filled in English
const untranslate = (text) => (isEn() ? Object.keys(EN).find((k) => EN[k].toLowerCase() === text.toLowerCase()) ?? text : text);
const translateTrait = (trait) => String(trait ?? "").split("; ").map(T).join("; ");

const MODULE_NAME = "house_points_tracker";

const HOUSES = ["gryffindor", "slytherin", "ravenclaw", "hufflepuff"];

const HOUSE_LABELS = {
    gryffindor: "Гриффиндор",
    slytherin: "Слизерин",
    ravenclaw: "Когтевран",
    hufflepuff: "Пуффендуй",
};

const HOUSE_COLORS = {
    gryffindor: "#740001",
    slytherin: "#1a472a",
    ravenclaw: "#0e1a40",
    hufflepuff: "#ecb939",
};

const HOUSE_GEMS = {
    gryffindor: "#c2283a",
    slytherin: "#2f9e62",
    ravenclaw: "#3d6fd1",
    hufflepuff: "#e8b72e",
};

const HOUSE_REVEAL_TEXT = {
    gryffindor: "Храбрость, что не ведает сомнений... Тебе одна дорога — в ГРИФФИНДОР!",
    slytherin: "Хитрый ум, ясная цель, никаких лишних сантиментов... Твой дом — СЛИЗЕРИН!",
    ravenclaw: "Разум, что ищет не власти, а понимания... Добро пожаловать в КОГТЕВРАН!",
    hufflepuff: "Верность, что не меняется от выгоды... Таким, как ты, рады в ПУФФЕНДУЕ!",
};

// Matches: [GRYFFINDOR+10]  [Slytherin -5]  [RAVENCLAW: +15]  [hufflepuff:-3]
const TAG_REGEX = /\[\s*(gryffindor|slytherin|ravenclaw|hufflepuff)\s*:?\s*([+-]\s*\d+)\s*\]/gi;

// Matches the setting from the lorebook: golden trio on their penultimate (6th) year
const TRIO_COURSE = 6;

// Each quiz picks QUIZ_LENGTH random questions, answers are shuffled too
const QUIZ_LENGTH = 7;
const QUIZ_QUESTIONS = [
    {
        "text": "Перед тобой четыре двери без подписей. Какую откроешь?",
        "options": [
            {
                "text": "Ту, из-за которой доносится шум",
                "weights": {
                    "gryffindor": 3,
                    "ravenclaw": 1
                }
            },
            {
                "text": "Ту, которую кто-то очень старался спрятать",
                "weights": {
                    "slytherin": 3,
                    "gryffindor": 1
                }
            },
            {
                "text": "Ту, на которой странная резьба",
                "weights": {
                    "ravenclaw": 3,
                    "hufflepuff": 1
                }
            },
            {
                "text": "Ту, из-под которой тянет теплом",
                "weights": {
                    "hufflepuff": 3,
                    "slytherin": 1
                }
            },
            {
                "text": "Ту, перед которой меня просили не задерживаться",
                "weights": {
                    "gryffindor": 2,
                    "slytherin": 2
                }
            }
        ]
    },
    {
        "text": "Что из этого тебе было бы труднее всего вынести?",
        "options": [
            {
                "text": "Знать, что промолчать было проще, и ты промолчал(а)",
                "weights": {
                    "gryffindor": 3,
                    "hufflepuff": 1
                }
            },
            {
                "text": "Прожить жизнь, о которой нечего рассказать",
                "weights": {
                    "slytherin": 3,
                    "ravenclaw": 1
                }
            },
            {
                "text": "Так и не узнать ответ на важный вопрос",
                "weights": {
                    "ravenclaw": 3,
                    "slytherin": 1
                }
            },
            {
                "text": "Что кто-то рассчитывал на тебя зря",
                "weights": {
                    "hufflepuff": 3,
                    "gryffindor": 1
                }
            },
            {
                "text": "Причинить кому-то боль по собственному незнанию",
                "weights": {
                    "ravenclaw": 2,
                    "hufflepuff": 2
                }
            }
        ]
    },
    {
        "text": "Ты находишь на полу чужое запечатанное письмо.",
        "options": [
            {
                "text": "Найду адресата и отдам из рук в руки, заодно посмотрю на реакцию",
                "weights": {
                    "gryffindor": 3,
                    "slytherin": 1
                }
            },
            {
                "text": "Придержу: сначала пойму, чьё оно и что это даёт",
                "weights": {
                    "slytherin": 3,
                    "hufflepuff": 1
                }
            },
            {
                "text": "Рассмотрю печать, почерк и бумагу, не вскрывая",
                "weights": {
                    "ravenclaw": 3,
                    "gryffindor": 1
                }
            },
            {
                "text": "Отнесу туда, где его точно будут искать",
                "weights": {
                    "hufflepuff": 3,
                    "ravenclaw": 1
                }
            },
            {
                "text": "Вскрою: вдруг там что-то срочное",
                "weights": {
                    "gryffindor": 2,
                    "ravenclaw": 2
                }
            }
        ]
    },
    {
        "text": "Выбери звук, который тебя успокаивает.",
        "options": [
            {
                "text": "Ветер перед грозой",
                "weights": {
                    "gryffindor": 3,
                    "slytherin": 1
                }
            },
            {
                "text": "Плеск воды о камень",
                "weights": {
                    "slytherin": 3,
                    "ravenclaw": 1
                }
            },
            {
                "text": "Шелест страниц",
                "weights": {
                    "ravenclaw": 3,
                    "hufflepuff": 1
                }
            },
            {
                "text": "Треск камина и голоса за стеной",
                "weights": {
                    "hufflepuff": 3,
                    "gryffindor": 1
                }
            },
            {
                "text": "Тиканье часов, когда всё идёт по плану",
                "weights": {
                    "slytherin": 2,
                    "hufflepuff": 2
                }
            }
        ]
    },
    {
        "text": "В запретной части замка погас свет. Первая мысль?",
        "options": [
            {
                "text": "«Наконец-то что-то интересное»",
                "weights": {
                    "gryffindor": 3,
                    "hufflepuff": 1
                }
            },
            {
                "text": "«Кто это сделал и зачем?»",
                "weights": {
                    "slytherin": 3,
                    "ravenclaw": 1
                }
            },
            {
                "text": "«Погас сам или по какой-то закономерности?»",
                "weights": {
                    "ravenclaw": 3,
                    "gryffindor": 1
                }
            },
            {
                "text": "«Все ли рядом?»",
                "weights": {
                    "hufflepuff": 3,
                    "slytherin": 1
                }
            },
            {
                "text": "Зажгу Люмос и пойду вперёд: кто-то же должен",
                "weights": {
                    "gryffindor": 2,
                    "hufflepuff": 2
                }
            }
        ]
    },
    {
        "text": "Зелье в твоём котле внезапно стало не того цвета.",
        "options": [
            {
                "text": "Добавлю то, что подсказывает чутьё",
                "weights": {
                    "gryffindor": 3,
                    "ravenclaw": 1
                }
            },
            {
                "text": "Незаметно исправлю, пока никто не увидел",
                "weights": {
                    "slytherin": 3,
                    "gryffindor": 1
                }
            },
            {
                "text": "Вспомню, на каком шаге всё пошло не так",
                "weights": {
                    "ravenclaw": 3,
                    "hufflepuff": 1
                }
            },
            {
                "text": "Начну заново, уже без спешки",
                "weights": {
                    "hufflepuff": 3,
                    "slytherin": 1
                }
            },
            {
                "text": "Отолью образец во флакон: вдруг получилось что-то полезное",
                "weights": {
                    "slytherin": 2,
                    "ravenclaw": 2
                }
            }
        ]
    },
    {
        "text": "Какой комплимент тебе приятнее?",
        "options": [
            {
                "text": "«С тобой не страшно»",
                "weights": {
                    "gryffindor": 3,
                    "hufflepuff": 1
                }
            },
            {
                "text": "«Тебя невозможно обвести вокруг пальца»",
                "weights": {
                    "slytherin": 3,
                    "gryffindor": 1
                }
            },
            {
                "text": "«Я бы до такого не додумался»",
                "weights": {
                    "ravenclaw": 3,
                    "slytherin": 1
                }
            },
            {
                "text": "«Ты всегда доводишь дело до конца»",
                "weights": {
                    "hufflepuff": 3,
                    "ravenclaw": 1
                }
            },
            {
                "text": "«С тобой лучше не связываться»",
                "weights": {
                    "gryffindor": 2,
                    "slytherin": 2
                }
            }
        ]
    },
    {
        "text": "Тебе дают ключ, но не говорят, от чего он.",
        "options": [
            {
                "text": "Буду пробовать все замки подряд",
                "weights": {
                    "gryffindor": 3,
                    "ravenclaw": 1
                }
            },
            {
                "text": "Никому о нём не скажу, пока не выясню",
                "weights": {
                    "slytherin": 3,
                    "hufflepuff": 1
                }
            },
            {
                "text": "Изучу сам ключ: металл, возраст, клейма",
                "weights": {
                    "ravenclaw": 3,
                    "slytherin": 1
                }
            },
            {
                "text": "Спрошу, не потерял ли его кто-то",
                "weights": {
                    "hufflepuff": 3,
                    "gryffindor": 1
                }
            },
            {
                "text": "Сначала узнаю, почему его дали именно мне",
                "weights": {
                    "ravenclaw": 2,
                    "hufflepuff": 2
                }
            }
        ]
    },
    {
        "text": "Команда проигрывает. Что ты делаешь?",
        "options": [
            {
                "text": "Иду на рискованный ход",
                "weights": {
                    "gryffindor": 3,
                    "slytherin": 1
                }
            },
            {
                "text": "Ищу слабое место соперника",
                "weights": {
                    "slytherin": 3,
                    "gryffindor": 1
                }
            },
            {
                "text": "Меняю план: старый явно не работает",
                "weights": {
                    "ravenclaw": 3,
                    "hufflepuff": 1
                }
            },
            {
                "text": "Не даю своим опустить руки",
                "weights": {
                    "hufflepuff": 3,
                    "ravenclaw": 1
                }
            },
            {
                "text": "Делаю то, чего никто не ждёт, даже свои",
                "weights": {
                    "gryffindor": 2,
                    "ravenclaw": 2
                }
            }
        ]
    },
    {
        "text": "Что ты скорее увидишь в зеркале Еиналеж?",
        "options": [
            {
                "text": "Себя в тот миг, когда все затаили дыхание",
                "weights": {
                    "gryffindor": 3,
                    "slytherin": 1
                }
            },
            {
                "text": "Себя, ни от кого не зависящего",
                "weights": {
                    "slytherin": 3,
                    "hufflepuff": 1
                }
            },
            {
                "text": "Открытую дверь в место, которого нет на картах",
                "weights": {
                    "ravenclaw": 3,
                    "gryffindor": 1
                }
            },
            {
                "text": "Длинный стол, за которым все свои",
                "weights": {
                    "hufflepuff": 3,
                    "ravenclaw": 1
                }
            },
            {
                "text": "Дом, где все близкие ни в чём не нуждаются",
                "weights": {
                    "slytherin": 2,
                    "hufflepuff": 2
                }
            }
        ]
    },
    {
        "text": "Правило кажется тебе глупым.",
        "options": [
            {
                "text": "Скажу об этом вслух",
                "weights": {
                    "gryffindor": 3,
                    "slytherin": 1
                }
            },
            {
                "text": "Найду в нём лазейку",
                "weights": {
                    "slytherin": 3,
                    "hufflepuff": 1
                }
            },
            {
                "text": "Выясню, после чего его вообще ввели",
                "weights": {
                    "ravenclaw": 3,
                    "gryffindor": 1
                }
            },
            {
                "text": "Буду соблюдать, пока не добьюсь отмены",
                "weights": {
                    "hufflepuff": 3,
                    "ravenclaw": 1
                }
            },
            {
                "text": "Нарушу открыто, если оно кому-то вредит",
                "weights": {
                    "gryffindor": 2,
                    "hufflepuff": 2
                }
            }
        ]
    },
    {
        "text": "Какое существо ты подпустишь ближе?",
        "options": [
            {
                "text": "Гиппогрифа, который смотрит с вызовом",
                "weights": {
                    "gryffindor": 3,
                    "hufflepuff": 1
                }
            },
            {
                "text": "Змею, которая заговорила первой",
                "weights": {
                    "slytherin": 3,
                    "gryffindor": 1
                }
            },
            {
                "text": "Лечурку, которая разглядывает тебя так же внимательно, как ты её",
                "weights": {
                    "ravenclaw": 3,
                    "slytherin": 1
                }
            },
            {
                "text": "Нюхлера, который уже залез тебе в карман",
                "weights": {
                    "hufflepuff": 3,
                    "ravenclaw": 1
                }
            },
            {
                "text": "Фестрала, которого видят не все",
                "weights": {
                    "slytherin": 2,
                    "ravenclaw": 2
                }
            }
        ]
    },
    {
        "text": "Тебе доверили тайну, которая может навредить третьему человеку.",
        "options": [
            {
                "text": "Предупрежу его, даже если поссорюсь с тем, кто доверился",
                "weights": {
                    "gryffindor": 3,
                    "slytherin": 1
                }
            },
            {
                "text": "Сохраню: тайны стоят дорого, а свои важнее чужих",
                "weights": {
                    "slytherin": 3,
                    "hufflepuff": 1
                }
            },
            {
                "text": "Сначала проверю, правда ли это",
                "weights": {
                    "ravenclaw": 3,
                    "gryffindor": 1
                }
            },
            {
                "text": "Уговорю доверившегося исправить всё самому",
                "weights": {
                    "hufflepuff": 3,
                    "ravenclaw": 1
                }
            },
            {
                "text": "Разберусь с угрозой без лишних свидетелей",
                "weights": {
                    "gryffindor": 2,
                    "slytherin": 2
                }
            }
        ]
    },
    {
        "text": "Экзамен через час, а ты не готов(а).",
        "options": [
            {
                "text": "Положусь на удачу и наглость",
                "weights": {
                    "gryffindor": 3,
                    "slytherin": 1
                }
            },
            {
                "text": "Узнаю, что именно любит спрашивать преподаватель",
                "weights": {
                    "slytherin": 3,
                    "ravenclaw": 1
                }
            },
            {
                "text": "Выучу одну тему, зато как следует",
                "weights": {
                    "ravenclaw": 3,
                    "hufflepuff": 1
                }
            },
            {
                "text": "Сяду повторять вместе с теми, кто тоже не успел",
                "weights": {
                    "hufflepuff": 3,
                    "gryffindor": 1
                }
            },
            {
                "text": "Честно признаюсь и попрошу о переносе",
                "weights": {
                    "ravenclaw": 2,
                    "hufflepuff": 2
                }
            }
        ]
    },
    {
        "text": "Какую награду ты выберешь?",
        "options": [
            {
                "text": "Шрам с хорошей историей",
                "weights": {
                    "gryffindor": 3,
                    "hufflepuff": 1
                }
            },
            {
                "text": "Имя, которое открывает двери",
                "weights": {
                    "slytherin": 3,
                    "ravenclaw": 1
                }
            },
            {
                "text": "Книгу, существующую в одном экземпляре",
                "weights": {
                    "ravenclaw": 3,
                    "slytherin": 1
                }
            },
            {
                "text": "Место, где тебя всегда ждут",
                "weights": {
                    "hufflepuff": 3,
                    "gryffindor": 1
                }
            },
            {
                "text": "Карту мест, где ещё никто не бывал",
                "weights": {
                    "gryffindor": 2,
                    "ravenclaw": 2
                }
            }
        ]
    },
    {
        "text": "Незнакомец в «Кабаньей голове» предлагает пари.",
        "options": [
            {
                "text": "Соглашаюсь: проиграю, так красиво",
                "weights": {
                    "gryffindor": 3,
                    "slytherin": 1
                }
            },
            {
                "text": "Соглашаюсь, но сначала меняю условия",
                "weights": {
                    "slytherin": 3,
                    "ravenclaw": 1
                }
            },
            {
                "text": "Просчитываю, в чём подвох",
                "weights": {
                    "ravenclaw": 3,
                    "hufflepuff": 1
                }
            },
            {
                "text": "Отказываюсь и увожу друзей, которые уже загорелись",
                "weights": {
                    "hufflepuff": 3,
                    "gryffindor": 1
                }
            },
            {
                "text": "Вежливо откажусь и запомню этого человека",
                "weights": {
                    "slytherin": 2,
                    "hufflepuff": 2
                }
            }
        ]
    }
];

function shuffle(list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function randomInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
}

function emptyScore() {
    return { gryffindor: 0, slytherin: 0, ravenclaw: 0, hufflepuff: 0 };
}

function ensureSettings() {
    if (!extension_settings[MODULE_NAME]) {
        extension_settings[MODULE_NAME] = { chats: {} };
    }
    if (!extension_settings[MODULE_NAME].chats) {
        extension_settings[MODULE_NAME].chats = {};
    }
    return extension_settings[MODULE_NAME];
}

function getChatId() {
    const context = getContext();
    return context.chatId || context.characterId || "default";
}

function getChatData() {
    const settings = ensureSettings();
    const chatId = getChatId();
    const existing = settings.chats[chatId];

    if (!existing) {
        settings.chats[chatId] = {
            points: emptyScore(),
            assignedHouse: null,
            autoPromptShown: false,
            course: TRIO_COURSE,
            courseMode: "trio",
        };
    } else if (existing.points === undefined && existing.gryffindor !== undefined) {
        // migrate from the v1.0 format that stored points at the top level
        settings.chats[chatId] = {
            points: { ...existing },
            assignedHouse: null,
            autoPromptShown: false,
            course: TRIO_COURSE,
            courseMode: "trio",
        };
    } else {
        if (!existing.points) existing.points = emptyScore();
        if (existing.assignedHouse === undefined) existing.assignedHouse = null;
        if (existing.autoPromptShown === undefined) existing.autoPromptShown = false;
        if (existing.course === undefined) existing.course = TRIO_COURSE;
        if (existing.courseMode === undefined) existing.courseMode = "trio";
    }
    const chat = settings.chats[chatId];
    chat.time ??= 8 * 60; // Monday 08:00
    chat.step ??= 10;
    chat.schedule ??= null;
    chat.pendingEvent ??= null;
    chat.eventsCounter ??= 0;
    chat.eventsNext ??= randomInt(6, 16);
    return chat;
}

function savePoints() {
    saveSettingsDebounced();
    renderPanel();
}

function applyDelta(house, delta) {
    const data = getChatData();
    data.points[house] = (data.points[house] || 0) + delta;
    savePoints();
}

function stripTags(messageText) {
    const awards = [];
    const cleaned = messageText.replace(TAG_REGEX, (match, house, deltaStr) => {
        awards.push([house.toLowerCase(), parseInt(deltaStr.replace(/\s+/g, ""), 10)]);
        return "";
    });
    return { cleaned: cleaned.replace(/[ \t]+\n/g, "\n").trim(), found: awards.length > 0, awards };
}

// ---------- Repeats: "I said minus ten" must not count twice ----------

// in message ids, counting the player's messages too: about three bot replies
const REPEAT_WINDOW = 6;
// "ещё десять очков" is a new award, "ещё раз повторяю" is not
const EXTRA_WORDS = /\b(?:another|additional|extra)\b[^.!?\n]{0,25}?(?:\d|five|ten|fifteen|twenty|thirty|forty|fifty|point)|(?:\d|five|ten|fifteen|twenty|thirty|forty|fifty)\s+more\s+points?|(?:ещ[её](?!\s+раз)|дополнительно)[^.!?\n]{0,25}?(?:\d|минус|плюс|пять|десять|двадцать|тридцать|сорок|пятьдесят|очк|балл)/i;

// Takes [house, value] pairs, returns { house: total } without the ones already counted
function countAwards(data, messageId, pairs, text, messageName = "") {
    const extra = EXTRA_WORDS.test(String(text || ""));
    const recent = (data.awards || []).filter((a) => a.id < messageId && messageId - a.id <= REPEAT_WINDOW);
    const fresh = [];
    const points = {};
    const skipped = {};
    for (const [house, value] of pairs) {
        if (!value) continue;
        const same = (a) => a.house === house && a.value === value;
        if (!extra && (recent.some(same) || fresh.some(same))) {
            skipped[house] = value;
            continue;
        }
        fresh.push({ id: messageId, house, value });
        points[house] = (points[house] || 0) + value;
    }
    data.awards = [...recent, ...fresh];
    if (Object.keys(skipped).length) offerRepeat(messageId, skipped, messageName);
    return points;
}

// the guess can be wrong, so one tap counts the points anyway
function offerRepeat(messageId, skipped, messageName) {
    const chatId = getChatId();
    let used = false;
    const list = Object.entries(skipped).map(([h, v]) => `${v > 0 ? "+" : ""}${v} ${T(HOUSE_LABELS[h])}`).join(", ");
    window.toastr?.info(L(`${list}. Если это новые баллы, нажми сюда`, `${list}. If these are new points, tap here`), L("Повтор не засчитан", "Repeat not counted"), {
        timeOut: 12000,
        onclick: () => {
            if (used || !isEnabled() || getChatId() !== chatId) return;
            used = true;
            const data = getChatData();
            for (const [h, v] of Object.entries(skipped)) {
                data.points[h] += v;
                if (data.lastAuto?.id === messageId) data.lastAuto.points[h] = (data.lastAuto.points[h] || 0) + v;
            }
            savePoints();
        },
    });
}

function addPoints(data, points) {
    for (const [h, v] of Object.entries(points)) data.points[h] += v;
}

// ---------- Infoblock: the bot appends a hidden comment, we draw it as a card ----------

const INFO_KEY = "hp_info";
const INFO_REGEX = /<!--\s*hp_info\b([\s\S]*?)-->|<hp_info>([\s\S]*?)<\/hp_info>/gi;
const INFO_FIELDS = ["date", "place", "weather", "people", "thoughts", "echo", "pocket", "prophet", "owl"];

const isInfoOn = () => isEnabled() && !!ensureSettings().infoblock;

function parseInfo(body) {
    const info = {};
    for (const line of body.split("\n")) {
        const m = line.match(/^\s*([a-z]+)\s*:\s*(.+?)\s*$/i);
        const key = m?.[1].toLowerCase();
        const empty = m && /^[-—–]$/.test(m[2]);
        if (m && !empty && INFO_FIELDS.includes(key)) info[key] = m[2];
    }
    return Object.keys(info).length ? info : null;
}

function showMessageText(messageId, message) {
    const context = getContext();
    const block = document.querySelector(`.mes[mesid="${messageId}"] .mes_text`);
    if (block && typeof context.messageFormatting === "function") {
        block.innerHTML = context.messageFormatting(message.mes, message.name, message.is_system, message.is_user, messageId);
    }
}

// Runs before the points are read, so the newspaper in the block never counts as an award
function extractInfo(messageId) {
    const message = getContext().chat[messageId];
    if (!isInfoOn() || !message || message.is_user || typeof message.mes !== "string") return;
    const found = [...message.mes.matchAll(INFO_REGEX)];
    if (!found.length) return;
    const last = found[found.length - 1];
    const info = parseInfo(last[1] ?? last[2] ?? "");
    message.mes = message.mes.replace(INFO_REGEX, "").trim();
    if (info) {
        message.extra ??= {};
        message.extra[INFO_KEY] = info;
    }
    if (Array.isArray(message.swipes) && message.swipe_id !== undefined) message.swipes[message.swipe_id] = message.mes;
    showMessageText(messageId, message);
}

// the clock and the points are fixed onto the card once the reply has been counted
function stampInfo(messageId) {
    const message = getContext().chat[messageId];
    const info = message?.extra?.[INFO_KEY];
    if (!isInfoOn() || !info) return;
    const data = getChatData();
    // a snapshot, so old cards do not change later
    info.time = data.time;
    info.year = data.year || null;
    const lessons = timetableStatus(data);
    info.now = lessons.now;
    info.next = lessons.next;
    info.points = data.lastAuto?.id === messageId ? { ...data.lastAuto.points } : {};
    const swipe = message.swipe_info?.[message.swipe_id];
    if (swipe) swipe.extra = { ...swipe.extra, [INFO_KEY]: info };
    getContext().saveChat();
    renderInfo(messageId);
}

const MONTHS = ["янв|jan", "фев|feb", "мар|mar", "апр|apr", "ма[йя]|may", "июн|jun", "июл|jul", "авг|aug", "сен|sep", "окт|oct", "ноя|nov", "дек|dec"];

// "2 сентября" / "September 2" -> { day: 2, month: 8 }
function readDate(text) {
    const value = String(text || "").toLowerCase();
    const day = Number(value.match(/(?<!\d)([0-2]?\d|3[01])(?!\d)/)?.[1]);
    const month = MONTHS.findIndex((m) => new RegExp(`(?<![а-яёa-z])(?:${m})`).test(value));
    return day && month >= 0 ? { day, month } : null;
}

// Real lunar phase for that night: it matters for Astronomy and werewolves
function moonPhase(date, schoolYear) {
    if (!date || !schoolYear) return null;
    const year = date.month >= 8 ? schoolYear : schoolYear + 1;
    const days = (Date.UTC(year, date.month, date.day, 21) - Date.UTC(2000, 0, 6, 18, 14)) / 86400000;
    const phase = (((days / 29.530588853) % 1) + 1) % 1;
    const i = Math.round(phase * 8) % 8;
    return {
        icon: ["🌑", "🌒", "🌓", "🌔", "🌕", "🌖", "🌗", "🌘"][i],
        name: [
            L("новолуние", "new moon"), L("растущий серп", "waxing crescent"), L("первая четверть", "first quarter"), L("растущая луна", "waxing gibbous"),
            L("полнолуние", "full moon"), L("убывающая луна", "waning gibbous"), L("последняя четверть", "last quarter"), L("убывающий серп", "waning crescent"),
        ][i],
    };
}

// A castle tower clock showing the in-game time
function towerClock(time) {
    const minutes = time % 1440;
    const point = (angle, r) => `${(50 + r * Math.sin(angle)).toFixed(1)} ${(50 - r * Math.cos(angle)).toFixed(1)}`;
    const numerals = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"]
        .map((n, i) => `<text x="${point((i * Math.PI) / 6, 38).split(" ")[0]}" y="${point((i * Math.PI) / 6, 38).split(" ")[1]}">${n}</text>`).join("");
    const hour = ((minutes % 720) / 720) * 2 * Math.PI;
    const minute = ((minutes % 60) / 60) * 2 * Math.PI;
    return `<svg class="hpi-dial" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="48"/><circle cx="50" cy="50" r="45"/>${numerals}
        <path class="hpi-hour" d="M50 50L${point(hour, 21)}"/><path class="hpi-minute" d="M50 50L${point(minute, 31)}"/>
        <circle class="hpi-pin" cx="50" cy="50" r="3"/></svg>`;
}

function infoCard(info) {
    const house = getChatData().assignedHouse;
    const section = (title, body) => `<div class="hpi-section"><div class="hpi-title">${title}</div>${body}</div>`;
    const split = (text) => String(text).split(";").map((x) => x.trim()).filter(Boolean);
    const seal = house
        ? `<svg viewBox="0 0 32 32">${HOUSE_ICONS[house]}</svg>`
        : "<span>H</span>";
    const date = readDate(info.date);
    const [weekday, digits] = info.time === undefined ? ["", ""] : formatTime(info.time).split(" ");
    const schoolYear = info.year ?? getChatData().year;
    const calendarYear = date && schoolYear ? (date.month >= 8 ? schoolYear : schoolYear + 1) : "";
    const monthName = date ? new Date(Date.UTC(2000, date.month, date.day)).toLocaleDateString(L("ru-RU", "en-GB"), { day: "numeric", month: "long", timeZone: "UTC" }).replace(/^\d+\s*/, "") : "";
    const calendar = `<span class="hpi-calendar">
            <small>${weekday}</small>
            <b>${date ? date.day : "✦"}</b>
            <span>${date ? esc(monthName) : esc(info.date || "")}</span>
            <small>${calendarYear}</small>
        </span>`;
    const moon = moonPhase(date, schoolYear);
    const lessons = info.now ? `<div class="hpi-lessons">
            <div><small>${L("Сейчас", "Now")}</small>${esc(info.now)}</div>
            <div><small>${L("Дальше", "Next")}</small>${esc(info.next)}</div>
        </div>` : "";
    const thoughts = info.thoughts ? `<details class="hpi-mind"><summary>${L("Легилименция: чужие мысли", "Legilimency: what they think")}</summary>${split(info.thoughts).map((t) => `<p>${esc(t)}</p>`).join("")}</details>` : "";
    const echo = info.echo ? section(L("Эхо поступка", "What it will lead to"), `<p class="hpi-echo">${esc(info.echo)}</p>`) : "";
    const people = info.people ? section(L("Кто рядом", "Who is near"), split(info.people).map((person) => {
        const [name, ...doing] = person.split(/\s[—–-]\s/);
        return `<div class="hpi-person"><b>${esc(name)}</b><span>${esc(doing.join(" — "))}</span></div>`;
    }).join("")) : "";
    const pocket = info.pocket ? section(L("В карманах мантии", "In your robe pockets"),
        `<div class="hpi-pocket">${split(info.pocket).map((item) => `<span>${esc(item)}</span>`).join("")}</div>`) : "";
    const prophet = info.prophet ? `<div class="hpi-prophet"><div>${L("Ежедневный пророк", "The Daily Prophet")}</div><p>${esc(info.prophet)}</p></div>` : "";
    const owl = info.owl ? `<div class="hpi-owl"><div class="hpi-title">${L("Сова принесла", "An owl brought")}</div><p>${esc(info.owl)}</p></div>` : "";
    const points = Object.entries(info.points || {}).filter(([, v]) => v)
        .map(([h, v]) => `<span data-house="${h}">${T(HOUSE_LABELS[h])} ${v > 0 ? "+" : ""}${v}</span>`).join("");

    return `<summary>
            ${calendar}
            <span class="hpi-where">
                <span class="hpi-seal">${seal}</span>
                <b>${esc(info.place || L("Хогвартс", "Hogwarts"))}</b>
                ${info.weather ? `<i>${esc(info.weather)}</i>` : ""}
                ${moon ? `<i>${moon.icon} ${moon.name}</i>` : ""}
            </span>
            ${info.time === undefined ? "" : `<span class="hpi-clock">${towerClock(info.time)}<b>${digits}</b></span>`}
        </summary>
        <div class="hpi-body">
            ${lessons}${people}${thoughts}${echo}${pocket}${prophet}${owl}
            ${points ? `<div class="hpi-points">${points}</div>` : ""}
        </div>`;
}

// word stems, so that a rumour retold in other words or cases is still recognised
const newsWords = (text) => new Set((String(text).toLowerCase().match(/[\p{L}\d]{4,}/gu) || []).map((w) => w.slice(0, 5)));

function isOldNews(text, messageId) {
    if (/^(?:нет(?:\s+нов|\.?$)|без\s+нов|ничего\s+нов|no\s+new|none\b|nothing\s+new|n\/a)/i.test(text.trim())) return true;
    const words = newsWords(text);
    return getContext().chat.slice(0, Number(messageId)).some((m) => {
        const old = m.extra?.[INFO_KEY]?.prophet;
        if (!old) return false;
        if (old.trim().toLowerCase() === text.trim().toLowerCase()) return true;
        const before = newsWords(old);
        const same = [...words].filter((w) => before.has(w)).length;
        const size = Math.min(words.size, before.size);
        return size >= 3 && same / size >= 0.6;
    });
}

function renderInfo(messageId) {
    const mes = document.querySelector(`.mes[mesid="${messageId}"] .mes_block`);
    if (!mes) return;
    mes.querySelector(":scope > .hpi-card")?.remove();
    const info = getContext().chat[messageId]?.extra?.[INFO_KEY];
    if (!isInfoOn() || !info) return;
    const card = document.createElement("details");
    card.className = "hpi-card";
    card.dataset.house = getChatData().assignedHouse || "";
    card.open = ensureSettings().infoOpen !== false;
    // the Prophet is printed only when it has something new
    card.innerHTML = infoCard(info.prophet && isOldNews(info.prophet, messageId) ? { ...info, prophet: "" } : info);
    card.querySelector(":scope > summary").addEventListener("click", () => {
        ensureSettings().infoOpen = !card.open; // the state after this click
        saveSettingsDebounced();
    });
    mes.querySelector(".mes_text").after(card);
}

function renderAllInfo() {
    document.querySelectorAll(".hpi-card").forEach((el) => el.remove());
    document.querySelectorAll("#chat .mes[mesid]").forEach((el) => renderInfo(Number(el.getAttribute("mesid"))));
}

function setInfoPrompt() {
    const context = getContext();
    // isInfoOn already includes the main switch
    if (!isInfoOn()) {
        context.setExtensionPrompt(INFO_KEY, "", 1, 0);
        return;
    }
    const data = getChatData();
    const previous = [...(context.chat || [])].reverse().find((m) => m.extra?.[INFO_KEY])?.extra[INFO_KEY];
    const last = previous ? INFO_FIELDS.filter((k) => k !== "prophet" && previous[k]).map((k) => `${k}: ${previous[k]}`).join("\n") : "";
    const template = L(
        `<!--hp_info
date: день и месяц в игре
place: где сейчас происходит сцена
weather: погода за окном, коротко
people: Имя — что делает; Имя — что делает
thoughts: Имя: короткая невысказанная мысль; Имя: мысль (только не {{user}})
echo: к чему может привести то, что сейчас произошло
pocket: что у {{user}} с собой; через точку с запятой
prophet: только НОВАЯ заметка «Ежедневного пророка» или новый школьный слух, иначе -
owl: письмо или записка для {{user}}, если пришла, иначе -
-->`,
        `<!--hp_info
date: in-game day and month
place: where the scene is happening
weather: the weather outside, briefly
people: Name — what they are doing; Name — what they are doing
thoughts: Name: a short unspoken thought; Name: a thought (never {{user}})
echo: what the latest events may lead to
pocket: what {{user}} carries; separated by semicolons
prophet: only a NEW Daily Prophet item or a new school rumour, otherwise -
owl: a letter or note for {{user}} if one arrived, otherwise -
-->`);
    const intro = L(
        "В самом конце каждого ответа добавь служебный блок строго в таком виде. Названия полей оставь по-английски, значения пиши на языке ролки, коротко. Блок не заменяет и не сокращает сам ответ.",
        "At the very end of every reply add this service block in exactly this form. Keep the field names, write short values in the language of the roleplay. The block does not replace or shorten the reply itself.");
    const year = data.year ? L(`\nУчебный год ${data.year}/${data.year + 1}.`, `\nSchool year ${data.year}/${data.year + 1}.`) : "";
    const weekday = L(`\nДень недели в игре: ${formatTime(data.time).split(" ")[0]}. Дата должна с ним сходиться.`, `\nIn-game weekday: ${formatTime(data.time).split(" ")[0]}. The date must match it.`);
    const before = last ? `\n${L("Прошлое состояние, продолжай от него:", "Previous state, continue from it:")}\n${last}` : "";
    const printed = [...new Set((context.chat || []).map((m) => m.extra?.[INFO_KEY]?.prophet).filter(Boolean))].slice(-5);
    const news = printed.length ? `\n${L("Эти новости уже были, не повторяй и не пересказывай их:", "Already printed, do not repeat or retell:")}\n${printed.join("\n")}` : "";
    context.setExtensionPrompt(INFO_KEY, `${intro}\n${template}${year}${weekday}${before}${news}`, 1, 0);
}

function setInfoblock(enabled) {
    ensureSettings().infoblock = enabled;
    saveSettingsDebounced();
    document.querySelectorAll("#hp_infoblock, #hp_infoblock_menu").forEach((el) => (el.checked = enabled));
    setInfoPrompt();
    renderAllInfo();
}

// ---------- Master switch ----------

function isEnabled() {
    return ensureSettings().enabled !== false;
}

function clearPrompts() {
    const context = getContext();
    context.setExtensionPrompt(PROMPT_KEY, "", 1, 4);
    context.setExtensionPrompt("hp_spell", "", 1, 1);
    context.setExtensionPrompt(INFO_KEY, "", 1, 0);
}

function removeEverything() {
    closeQuizModal();
    document.getElementById("house_points_wrapper")?.remove();
    document.querySelectorAll(".hp_nav").forEach((el) => el.remove());
    document.documentElement.classList.remove("hp_names", ...HOUSES.map((h) => `hp_theme_${h}`));
    const context = getContext();
    clearPrompts();
    document.querySelectorAll(".hpi-card").forEach((el) => el.remove());
}

function setEnabled(enabled) {
    ensureSettings().enabled = enabled;
    saveSettingsDebounced();
    if (enabled) {
        createPanel();
        renderAllInfo();
    }
    else removeEverything();
}

// The switch lives in the Extensions menu, so it stays reachable while everything else is gone
const VERSION = "6.48.0";

function createSwitch() {
    const host = document.getElementById("extensions_settings2") || document.getElementById("extensions_settings");
    if (!host || document.getElementById("hp_enabled")) return;
    const box = document.createElement("div");
    box.id = "hp_switch";
    box.innerHTML = `
        <div class="inline-drawer">
            <div class="inline-drawer-toggle inline-drawer-header">
                <b></b>
                <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
            </div>
            <div class="inline-drawer-content">
                <small>v${VERSION}</small>
                <label class="checkbox_label"><input type="checkbox" id="hp_enabled" /> <span></span></label>
                <label class="checkbox_label"><input type="checkbox" id="hp_infoblock_menu" /> <span class="hp_info_label"></span></label>
                <label>Язык / Language<select id="hp_lang" class="text_pole"><option value="ru">Русский</option><option value="en">English</option></select></label>
            </div>
        </div>`;
    host.appendChild(box);
    const input = box.querySelector("#hp_enabled");
    input.checked = isEnabled();
    input.addEventListener("change", () => setEnabled(input.checked));
    const lang = box.querySelector("#hp_lang");
    lang.value = isEn() ? "en" : "ru";
    lang.addEventListener("change", () => setLanguage(lang.value));
    const info = box.querySelector("#hp_infoblock_menu");
    info.checked = !!ensureSettings().infoblock;
    info.addEventListener("change", () => setInfoblock(info.checked));
    labelSwitch();
}

function labelSwitch() {
    const box = document.getElementById("hp_switch");
    if (!box) return;
    box.querySelector("b").textContent = L("Баллы факультетов", "House Points");
    box.querySelector(".checkbox_label span").textContent = L("Включить расширение", "Enable extension");
    box.querySelector(".hp_info_label").textContent = L("Инфоблок под ответами", "Infoblock under replies");
}

function setLanguage(lang) {
    ensureSettings().lang = lang;
    saveSettingsDebounced();
    labelSwitch();
    autoStatus = "";
    if (!isEnabled()) return;
    removeEverything();
    createPanel();
    setSpellPrompt();
    renderAllInfo();
}

function onMessageRendered(messageId) {
    const context = getContext();
    const message = context.chat[messageId];
    if (!message || message.is_user) return;
    if (message.extra && message.extra.house_points_processed) return;
    if (typeof message.mes !== "string") return;
    if (!isEnabled()) return;

    let newTime = null;
    const withoutTime = message.mes.replace(TIME_REGEX, (match, day, hh, mm) => {
        newTime = parseSchedule(`${day} ${hh}:${mm} x`)[0].at;
        return "";
    });
    const data = getChatData();
    // a swipe: take back what the previous variant of this reply gave
    if (data.lastAuto?.id === messageId && !message.extra?.hp_analyzed) revertAuto(data);
    if (newTime !== null) {
        data.time = newTime;
        data.lastTick = messageId;
        savePoints();
    } else if (!isTimeAuto() && messageId > 0 && data.lastTick !== messageId) {
        data.lastTick = messageId; // swipes keep the same id, so time does not jump
        shiftTime(data.step);
    }

    if (data.pendingEvent && messageId > 0 && data.lastEventClearId !== messageId) {
        data.lastEventClearId = messageId;
        data.pendingEvent = null;
        updatePrompt();
        savePoints();
    }

    if (ensureSettings().eventsAuto && messageId > 0 && data.lastEventCountId !== messageId) {
        data.lastEventCountId = messageId;
        if (!data.pendingEvent) {
            data.eventsCounter += 1;
            if (data.eventsCounter >= data.eventsNext) {
                const roll = rollEvent(data);
                data.pendingEvent = roll.text;
                data.eventsCounter = 0;
                data.eventsNext = randomInt(6, 16);
                updatePrompt();
                window.toastr?.info(T(roll.text), roll.canon ? L("Ивент (канон)", "Event (canon)") : L("Ивент", "Event"));
            }
            savePoints();
        }
    }

    const { cleaned, found, awards } = stripTags(withoutTime);
    if (found) {
        const points = countAwards(data, messageId, awards, cleaned);
        addPoints(data, points);
        data.lastAuto = { id: messageId, minutes: 0, points, fromTags: true };
        savePoints();
    }
    if ((ensureSettings().auto || isTimeAuto()) && messageId > 0 && !message.extra?.hp_analyzed) {
        // tags the bot already wrote win over the model's guess
        setTimeout(() => analyze(messageId, { time: isTimeAuto() && newTime === null, points: !!ensureSettings().auto && !found }), 0);
    }
    if (!found && !ensureSettings().auto && messageId > 0 && !message.extra?.hp_analyzed) {
        const points = countAwards(data, messageId, pointsFromText(withoutTime, data.assignedHouse), withoutTime);
        const entries = Object.entries(points);
        if (entries.length) {
            addPoints(data, points);
            data.lastAuto = { id: messageId, minutes: 0, points, fromTags: true }; // counted without the model
            message.extra ??= {};
            message.extra.hp_analyzed = true;
            getContext().saveChat();
            savePoints();
            window.toastr?.info(entries.map(([h, v]) => `${v > 0 ? "+" : ""}${v} ${T(HOUSE_LABELS[h])}`).join(", "), L("Баллы факультетов", "House Points"));
        }
    }
    if (!found && newTime === null) return;

    message.mes = cleaned;
    if (!message.extra) message.extra = {};
    message.extra.house_points_processed = true;
    context.saveChat();

    const mesBlock = document.querySelector(`.mes[mesid="${messageId}"] .mes_text`);
    if (mesBlock && typeof context.messageFormatting === "function") {
        mesBlock.innerHTML = context.messageFormatting(
            cleaned,
            message.name,
            message.is_system,
            message.is_user,
            messageId,
        );
    }
}

// ---------- Auto mode: a model reads the roleplay ----------

// Time and points are separate switches; before 6.10 one checkbox drove both
function isTimeAuto() {
    const settings = ensureSettings();
    return settings.timeMode ? settings.timeMode === "auto" : !!settings.auto;
}

const ANALYST_PROMPT_EN = `You keep score in a Harry Potter roleplay. Read the excerpt and judge ONLY the last reply, the earlier ones are context.
1. minutes: how much in-game time passed during the last reply (a whole number of minutes; a short dialogue is 2-10).
2. points: house points, only if a professor or prefect directly awarded or took points in the last reply. Otherwise an empty object. Repeats, reminders and retellings of points already announced ("I said minus ten") do not count.
3. reason: what the points are for, up to 8 words, or an empty string.
Answer with JSON only, no explanations: {"minutes":5,"points":{"gryffindor":10,"slytherin":-5},"reason":""}`;

const ANALYST_PROMPT = `Ты ведёшь учёт в ролевой по миру Гарри Поттера. Прочитай отрывок и оцени ТОЛЬКО последний ответ, предыдущие нужны для контекста.
1. minutes: сколько игрового времени прошло за последний ответ (целое число минут; короткий диалог это 2-10).
2. points: баллы факультетов, только если в последнем ответе преподаватель или староста прямо начислил или снял баллы. Иначе пустой объект. Повторы, напоминания и пересказ уже объявленных баллов («я сказал, минус десять») не считаются.
3. reason: за что баллы, до 8 слов, или пустая строка.
Ответь только JSON без пояснений: {"minutes":5,"points":{"gryffindor":10,"slytherin":-5},"reason":""}`;

let analyzing = false;
let autoStatus = "";

async function askModel(transcript) {
    const context = getContext();
    const profile = ensureSettings().profile;
    if (profile) {
        const reply = await context.ConnectionManagerRequestService.sendRequest(profile, [
            { role: "system", content: L(ANALYST_PROMPT, ANALYST_PROMPT_EN) },
            { role: "user", content: transcript },
        ], 1500);
        return reply.content;
    }
    return context.generateRaw({ prompt: transcript, systemPrompt: L(ANALYST_PROMPT, ANALYST_PROMPT_EN), responseLength: 1500 });
}

// Undo the previous reading of the same message (swipe or "read again")
function revertAuto(data) {
    const last = data.lastAuto;
    if (!last) return;
    for (const [h, v] of Object.entries(last.points)) data.points[h] -= v;
    data.time = (data.time - last.minutes + 10080) % 10080;
    data.awards = (data.awards || []).filter((a) => a.id !== last.id);
    data.lastAuto = null;
}

async function analyze(messageId, use = { time: isTimeAuto(), points: !!ensureSettings().auto }) {
    const context = getContext();
    const message = context.chat[messageId];
    if (!message || message.is_user || analyzing || !isEnabled()) return;
    analyzing = true;
    const chatId = context.chatId;
    autoStatus = L("Модель читает ролку…", "The model is reading the roleplay…");
    renderPanel();
    try {
        const transcript = context.chat.slice(Math.max(0, messageId - 3), messageId + 1)
            .map((m, i, all) => `${i === all.length - 1 ? L("ПОСЛЕДНИЙ ОТВЕТ. ", "LAST REPLY. ") : ""}${m.name}: ${String(m.mes).replace(TAG_REGEX, "").replace(TIME_REGEX, "")}`)
            .join("\n\n");
        const answer = await askModel(transcript);
        if (getContext().chatId !== chatId || !isEnabled()) return; // switched chat or turned off meanwhile
        const json = JSON.parse(String(answer).match(/\{[\s\S]*\}/)[0]);
        const data = getChatData();
        // points from the bot's own tags are already counted, keep them
        const tagged = data.lastAuto?.id === messageId && data.lastAuto.fromTags ? data.lastAuto : null;
        if (tagged) use = { ...use, points: false };
        else if (data.lastAuto?.id === messageId) revertAuto(data);
        const record = { id: messageId, minutes: 0, points: {} };
        if (tagged && !use.time) record.minutes = tagged.minutes;
        if (tagged) data.time = (data.time - tagged.minutes + 10080) % 10080; // reading again must not add time twice
        if (use.time) record.minutes = Math.max(0, Math.min(1440, Math.round(Number(json.minutes)) || 0));
        if (use.points) {
            const pairs = HOUSES.map((h) => [h, Math.max(-50, Math.min(50, Math.round(Number(json.points?.[h])) || 0))]);
            record.points = countAwards(data, messageId, pairs, message.mes);
        }
        data.time = (data.time + record.minutes) % 10080;
        for (const [h, v] of Object.entries(record.points)) data.points[h] += v;
        data.lastAuto = tagged ? { ...tagged, minutes: record.minutes } : record;
        stampInfo(messageId);
        const parts = Object.entries(record.points).map(([h, v]) => `${v > 0 ? "+" : ""}${v} ${T(HOUSE_LABELS[h])}`);
        if (parts.length && json.reason) parts.push(`(${json.reason})`);
        if (record.minutes) parts.push(`+${record.minutes} ${L("мин", "min")}`);
        autoStatus = parts.join(", ") || L("Без изменений", "No changes");
        message.extra ??= {};
        message.extra.hp_analyzed = true;
        context.saveChat();
        savePoints();
    } catch (error) {
        console.error("[House Points] auto mode failed", error);
        autoStatus = L("Не получилось прочитать: проверь подключение (подробности в F12)", "Could not read it: check the connection (details in F12)");
    } finally {
        analyzing = false;
        renderPanel();
    }
}

function lastBotMessageId() {
    const chat = getContext().chat || [];
    for (let i = chat.length - 1; i >= 0; i--) if (!chat[i].is_user && !chat[i].is_system) return i;
    return -1;
}

function autoControls() {
    const settings = ensureSettings();
    const profiles = getContext().extensionSettings?.connectionManager?.profiles || [];
    const options = profiles.map((p) => `<option value="${esc(p.id)}" ${p.id === settings.profile ? "selected" : ""}>${esc(p.name)}</option>`).join("");
    return `
        <label class="hp_check"><input type="checkbox" id="hp_auto" ${settings.auto ? "checked" : ""} /> ${L("Авто: модель читает ролку и считает баллы", "Auto: the model reads the roleplay and tracks points")}</label>
        ${settings.auto || isTimeAuto() ? `
        <select id="hp_profile"><option value="">${L("Текущее подключение", "Current connection")}</option>${options}</select>
        <div class="hp_actions"><button id="hp_read">${L("Прочитать сейчас", "Read now")}</button>${getChatData().lastAuto ? `<button id="hp_undo">${L("Отменить", "Undo")}</button>` : ""}</div>
        ${autoStatus ? `<div class="hp_status">${esc(autoStatus)}</div>` : ""}` : ""}`;
}

function bindAutoControls() {
    document.getElementById("hp_auto").addEventListener("change", (e) => {
        ensureSettings().timeMode ??= ensureSettings().auto ? "auto" : "fixed";
        ensureSettings().auto = e.target.checked;
        savePoints();
    });
    document.getElementById("hp_profile")?.addEventListener("change", (e) => {
        ensureSettings().profile = e.target.value;
        savePoints();
    });
    document.getElementById("hp_read")?.addEventListener("click", () => analyze(lastBotMessageId()));
    document.getElementById("hp_undo")?.addEventListener("click", () => {
        revertAuto(getChatData());
        autoStatus = L("Отменено", "Undone");
        savePoints();
    });
}

// ---------- Spells: trace the wand movement ----------

// name, how it is found in text, wand movement in a 300x300 field
const SPELLS = [
    ["Вингардиум Левиоса", "вингардиум(?:\\s+левиоса)?|wingardium", "M40 180C70 150 100 100 145 100C190 100 190 200 235 200C250 200 265 190 275 175"],
    ["Экспекто Патронум", "экспекто(?:\\s+патронум)?|expecto", "M140 160C135 125 180 120 195 150C210 190 180 230 135 225C80 220 60 170 75 125C95 60 190 40 240 80C280 115 275 200 240 260"],
    ["Экспеллиармус", "экспеллиармус|expelliarmus", "M60 60L190 110L80 170L220 190L170 250"],
    ["Петрификус Тоталус", "петрификус(?:\\s+тоталус)?", "M60 70L240 70L70 230L245 230"],
    ["Сектумсемпра", "сектумсемпра", "M50 60L250 130L60 170L250 250"],
    ["Алохомора", "алохомора|alohomora", "M70 150A80 80 0 1 1 230 150A80 80 0 1 1 70 150A80 80 0 0 1 150 70L150 270"],
    ["Ступефай", "ступефай|остолбеней|stupefy", "M60 70L250 150L60 230"],
    ["Протего", "протего|protego", "M70 60Q150 40 230 60L230 160Q220 215 150 260Q80 215 70 160L70 60"],
    ["Люмос", "люмос|lumos", "M150 250L150 50"],
    ["Нокс", "нокс|nox", "M150 50L150 250"],
    ["Акцио", "акцио|accio", "M230 60C140 60 60 110 65 180C70 240 150 260 200 220C220 205 235 180 245 160"],
    ["Репаро", "репаро|reparo", "M150 50A100 100 0 1 1 150 250A100 100 0 1 1 150 50"],
    ["Инсендио", "инсендио|incendio", "M70 250C70 200 100 180 110 150C140 190 130 130 140 100L170 45C180 100 240 130 245 240"],
    ["Агуаменти", "агуаменти", "M50 60C100 60 100 190 150 190C180 190 190 120 220 120C250 120 255 180 265 220"],
    ["Риддикулус", "риддикулус", "M150 150C190 190 265 220 265 150C265 80 190 110 150 150C110 190 35 220 35 150C35 80 110 110 150 150"],
    ["Коллопортус", "коллопортус|colloportus", "M90 90A60 60 0 1 1 210 90L210 230L90 230L90 150"],
    ["Обливиэйт", "обливиэйт|obliviate", "M60 200C60 60 240 60 240 150C240 230 130 230 130 160C130 130 180 130 180 160"],
    ["Риктусемпра", "риктусемпра|rictusempra", "M40 180L80 110L120 180L160 110L200 180L240 110"],
    ["Таранталлегра", "таранталлегра|tarantallegra", "M40 200C70 160 90 90 120 90C150 90 150 200 180 200C205 200 210 90 235 90C255 90 260 170 270 200"],
    ["Глиссео", "глиссео|glisseo", "M50 70L130 70L130 140L200 140L250 240"],
    ["Лапифорс", "лапифорс|lapifors", "M90 240L90 80Q120 40 140 120L160 120Q180 40 210 80L210 240"],
    ["Кантис", "кантис|cantis", "M70 210C40 160 110 150 110 200L110 70Q200 80 220 160"],
    ["Локомотор Виббли", "локомотор\\s+виббли", "M80 60Q180 90 100 140Q20 190 180 240L240 200"],
    ["Антеокулатия", "антеокулатия|anteoculatia", "M60 60Q70 170 150 190Q230 170 240 60L150 190L150 250"],
    ["Морсмордре", "морсмордре|morsmordre", "M110 260C190 250 190 190 140 190L150 30"],
    ["Империо", "империо|imperio", "M150 60L150 240L70 120Q150 30 230 120"],
    ["Круцио", "круцио|crucio", "M70 70L230 230L230 70L70 230"],
    ["Авада Кедавра", "авада(?:\\s+кедавра)?|avada", "M180 40L90 160L170 150L110 270"],
    ["Эванеско", "эванеско|evanesco", "M60 90Q150 30 230 90T150 190T90 240L240 240"],
    ["Депульсо", "депульсо", "M60 220L150 70L240 220"],
    ["Диффиндо", "диффиндо|diffindo", "M60 60L240 190L80 220"],
    ["Редукто", "редукто|reducto", "M60 80L240 80L150 250"],
    ["Энгоргио", "энгоргио|engorgio", "M150 150C170 150 170 180 140 180C100 180 100 110 160 110C240 110 240 240 130 240"],
    ["Редуцио", "редуцио|reducio", "M240 90C150 30 60 90 60 170C60 240 180 250 180 180C180 140 130 140 130 180"],
    ["Сонорус", "сонорус", "M60 190Q105 50 150 190T240 190"],
    ["Квиетус", "квиетус", "M60 100Q150 240 240 100"],
    ["Муффлиато", "муффлиато|muffliato", "M50 150Q80 90 110 150T170 150T250 150"],
    ["Левикорпус", "левикорпус|levicorpus", "M80 250Q80 60 220 60L220 140"],
    ["Эпискеи", "эпискеи|episkey", "M70 150Q150 70 230 150Q150 230 110 180"],
    ["Тергео", "тергео|tergeo", "M60 100L240 100L60 170L240 170"],
    ["Конфундус", "конфундус|confundo", "M150 60C240 60 240 180 150 180C90 180 90 110 150 110L150 250"],
    ["Серпенсортиа", "серпенсортиа", "M60 80C240 60 240 150 150 150C60 150 60 250 240 220"],
    ["Фините Инкантатем", "фините(?:\\s+инкантатем)?|finite", "M45 200L120 120L200 120L255 210"],
    ["Абэрто", "абэрто", "M60 80L220 80L80 220"],
    ["Аларте Аскендаре", "аларте\\s+аскендаре", "M90 240Q50 180 120 180L180 50"],
    ["Анапнео", "анапнео", "M60 220L60 90L220 220"],
    ["Апарекиум", "апарекиум", "M60 220L150 80L245 220L60 220"],
    ["Аппаре Вестигиум", "аппаре\\s+вестигиум", "M50 150Q100 50 150 150T250 150"],
    ["Арания Экзумай", "арания\\s+экзумай", "M70 80C220 60 250 220 130 220"],
    ["Арресто Моментум", "арресто\\s+моментум", "M40 220L100 80L155 220L210 80L260 220"],
    ["Асцендио", "асцендио", "M120 250C195 255 225 150 195 50C135 65 105 160 120 250"],
    ["Авис", "авис", "M60 70L150 220L240 70L240 180"],
    ["Чары щекотки языка", "чары\\s+щекотки\\s+языка", "M80 240C40 100 180 40 230 130L150 180"],
    ["Отталкивающие чары", "отталкивающие\\s+чары", "M60 200L120 80L180 200L240 80"],
    ["Летучемышиный сглаз", "летучемышиный\\s+сглаз", "M70 90Q250 40 180 160L240 240"],
    ["Голубые искры", "голубые\\s+искры", "M210 240Q250 180 180 180L120 50"],
    ["Синее пламя", "синее\\s+пламя", "M60 60L60 200L240 200L240 110"],
    ["Бомбарда Максима", "бомбарда\\s+максима", "M150 250L150 120C150 40 260 60 220 140"],
    ["Бомбарда", "бомбарда", "M50 90C130 90 90 230 180 230L250 140"],
    ["Бракиум Эмендо", "бракиум\\s+эмендо", "M60 130L140 60L140 240L230 170"],
    ["Чары головного пузыря", "чары\\s+головного\\s+пузыря", "M80 80C80 220 220 220 220 80L150 80"],
    ["Чары пузыря", "чары\\s+пузыря", "M60 90L240 90L240 220L120 160"],
    ["Цистем Апарио", "цистем\\s+апарио", "M230 70L80 120L220 180L70 240"],
    ["Колловария", "колловария", "M70 200C10 80 170 40 170 140C170 220 250 210 250 130"],
    ["Конфринго", "конфринго", "M60 240L130 60L170 180L240 140"],
    ["Конъюнктивитус", "конъюнктивитус", "M240 80L80 80L220 220"],
    ["Веселящие чары", "веселящие\\s+чары", "M240 220L240 90L80 220"],
    ["Дефодио", "дефодио", "M90 60Q50 120 120 120L180 250"],
    ["Делетриус", "делетриус", "M250 150Q200 50 150 150T50 150"],
    ["Денсаугео", "денсаугео", "M230 80C80 60 50 220 170 220"],
    ["Депримо", "депримо", "M210 60Q250 120 180 120L120 250"],
    ["Десцендо", "десцендо", "M140 160C230 150 240 50 170 50C130 50 130 100 125 150L100 260"],
    ["Диминуэндо", "диминуэндо", "M240 70L150 220L60 70L60 180"],
    ["Дезиллюминационные чары", "дезиллюминационные\\s+чары", "M220 240C260 100 120 40 70 130L150 180"],
    ["Диссендиум", "диссендиум", "M240 200L180 80L120 200L60 80"],
    ["Чары осушения", "чары\\s+осушения", "M230 90Q50 40 120 160L60 240"],
    ["Дуро", "дуро", "M240 60L240 200L60 200L60 110"],
    ["Эбублио", "эбублио", "M150 250L150 120C150 40 40 60 80 140"],
    ["Энгоргио Скуллус", "энгоргио\\s+скуллус", "M250 90C170 90 210 230 120 230L50 140"],
    ["Эректо", "эректо", "M60 200Q100 270 150 200L150 40"],
    ["Экспульсо", "экспульсо", "M240 130L160 60L160 240L70 170"],
    ["Чары тушения", "чары\\s+тушения", "M220 80C220 220 80 220 80 80L150 80"],
    ["Ферула", "ферула", "M240 90L60 90L60 220L180 160"],
    ["Адское пламя", "адское\\s+пламя", "M70 70L220 120L80 180L230 240"],
    ["Флагрейт", "флагрейт", "M230 200C290 80 130 40 130 140C130 220 50 210 50 130"],
    ["Заклятие пылающей руки", "заклятие\\s+пылающей\\s+руки", "M240 240L170 60L130 180L60 140"],
    ["Замораживающие пламя чары", "замораживающие\\s+пламя\\s+чары", "M60 220L220 220L80 80"],
    ["Флиппендо", "флиппендо", "M60 80L60 210L220 80"],
    ["Фумос", "фумос", "M50 150Q100 250 150 150T250 150"],
    ["Фурункулус", "фурункулус", "M70 220C220 240 250 80 130 80"],
    ["Гемино", "гемино", "M60 230L150 80L240 230L240 120"],
    ["Глациус", "глациус", "M80 60C40 200 180 260 230 170L150 120"],
    ["Зелёные искры", "зел[её]ные\\s+искры", "M80 230L140 230Q180 220 190 40"],
    ["Чары густоволосия", "чары\\s+густоволосия", "M60 100L120 220L180 100L240 220"],
    ["Гербивикус", "гербивикус", "M90 50L90 250L90 165C130 110 210 130 200 250"],
    ["Гоменум Ревелио", "гоменум\\s+ревелио", "M60 240L60 100L240 100L240 190"],
    ["Гоморфус", "гоморфус", "M150 50L150 180C150 260 260 240 220 160"],
    ["Чары горячего воздуха", "чары\\s+горячего\\s+воздуха", "M50 210C130 210 90 70 180 70L250 160"],
    ["Чары левитации", "чары\\s+левитации", "M220 230L160 230Q120 220 110 40"],
    ["Иммобулюс", "иммобулюс", "M60 170L140 240L140 60L230 130"],
    ["Импедимента", "импедимента", "M80 220C80 80 220 80 220 220L150 220"],
    ["Импервиус", "импервиус", "M50 80Q150 320 250 80"],
    ["Чары недосягаемости", "чары\\s+недосягаемости", "M60 210L240 210L240 80L120 140"],
    ["Инаниматус Конжурус", "инаниматус\\s+конжурус", "M230 230L80 180L220 120L70 60"],
    ["Инкарцеро", "инкарцеро", "M70 100C10 220 170 260 170 160C170 80 250 90 250 170"],
    ["Инсендио Дуо", "инсендио\\s+дуо", "M60 60L130 240L170 120L240 160"],
    ["Инсендио Триа", "инсендио\\s+триа", "M240 220L80 220L220 80"],
    ["Чары невидимости", "чары\\s+невидимости", "M240 80L240 210L80 80"],
    ["Чары ватных ног", "чары\\s+ватных\\s+ног", "M250 150Q200 250 150 150T50 150"],
    ["Лакарнум Инфламари", "лакарнум\\s+инфламари", "M230 220C80 240 50 80 170 80"],
    ["Лэнглок", "лэнглок", "M240 230L150 80L60 230L60 120"],
    ["Легилименс", "легилименс", "M220 60C260 200 120 260 70 170L150 120"],
    ["Либеракорпус", "либеракорпус", "M60 100Q100 30 150 100L150 260"],
    ["Локомотор Мортис", "локомотор\\s+мортис", "M240 100L180 220L120 100L60 220"],
    ["Локомотор", "локомотор", "M250 190L60 190L190 50L190 260"],
    ["Люмос Максима", "люмос\\s+максима", "M240 240L240 100L60 100L60 190"],
    ["Люмос Солем", "люмос\\s+солем", "M150 50L150 180C150 260 40 240 80 160"],
    ["Мелофорс", "мелофорс", "M250 210C170 210 210 70 120 70L50 160"],
    ["Метеоложикс Реканто", "метеоложикс\\s+реканто", "M120 220C100 180 70 190 60 220C60 60 240 60 240 220"],
    ["Мимбл Вимбл", "мимбл\\s+вимбл", "M80 190C20 150 80 90 140 140C200 200 280 160 220 100"],
    ["Мобилиарбус", "мобилиарбус", "M250 80Q150 320 50 80"],
    ["Мобиликорпус", "мобиликорпус", "M240 210L60 210L60 80L180 140"],
    ["Мукус ад Наузеам", "мукус\\s+ад\\s+наузеам", "M70 230L220 180L80 120L230 60"],
    ["Обскуро", "обскуро", "M230 100C290 220 130 260 130 160C130 80 50 90 50 170"],
    ["Окулус Репаро", "окулус\\s+репаро", "M240 60L170 240L130 120L60 160"],
    ["Оппуньо", "оппуньо", "M50 70L250 70L80 240L60 110"],
    ["Орхидеус", "орхидеус", "M80 60L80 220L220 80"],
    ["Орбис", "орбис", "M220 60L90 60L220 220"],
    ["Пакуйся", "пакуйся", "M150 50Q50 100 150 150T150 250"],
    ["Партис Темпорус", "партис\\s+темпорус", "M80 70C60 220 220 250 220 130"],
    ["Перикулум", "перикулум", "M60 250Q180 250 200 50"],
    ["Чары вечного приклеивания", "чары\\s+вечного\\s+приклеивания", "M70 60L220 150L70 240L180 240"],
    ["Пиертотум Локомотор", "пиертотум\\s+локомотор", "M240 80C100 40 40 180 130 230L180 150"],
    ["Укажи мне", "укажи\\s+мне", "M200 60L80 120L200 180L80 240"],
    ["Портус", "портус", "M90 70Q40 250 160 180L240 240"],
    ["Приор Инкантато", "приор\\s+инкантато", "M60 60L200 60L200 240L110 240"],
    ["Протего Горрибилис", "протего\\s+горрибилис", "M250 150L120 150C40 150 60 260 140 220"],
    ["Протего Максима", "протего\\s+максима", "M40 220Q40 50 150 50Q260 50 260 220"],
    ["Протего Тоталум", "протего\\s+тоталум", "M90 50C90 130 230 90 230 180L140 250"],
    ["Гнойный сглаз", "гнойный\\s+сглаз", "M130 60L60 140L240 140L170 230"],
    ["Релашио", "релашио", "M80 80C220 80 220 220 80 220L80 150"],
    ["Репарифарж", "репарифарж", "M90 60L90 240L220 240L160 120"],
    ["Ревелио", "ревелио", "M40 210C90 180 140 70 190 80C220 90 215 200 240 220C250 228 262 220 270 212"],
    ["Сальвио Гексиа", "сальвио\\s+гексиа", "M200 70C80 10 40 170 140 170C220 170 210 250 130 250"],
    ["Экскуро", "экскуро", "M240 60L60 130L180 170L140 240"],
    ["Силенцио", "силенцио", "M100 250L110 60L125 130Q170 70 230 100"],
    ["Скурдж", "скурдж", "M80 60L210 60L80 220"],
    ["Ешь слизней", "ешь\\s+слизней", "M150 50Q250 100 150 150T150 250"],
    ["Спешиалис Ревелио", "спешиалис\\s+ревелио", "M190 70C120 30 70 110 90 180C110 250 230 250 230 180C230 120 140 120 150 170C160 210 200 190 190 160"],
    ["Спонджифай", "спонджифай", "M230 60L80 150L230 240L120 240"],
    ["Чары замены", "чары\\s+замены", "M60 80C200 40 260 180 170 230L120 150"],
    ["Титилландо", "титилландо", "M100 60L220 120L100 180L220 240"],
    ["Подножка", "подножка", "M210 70Q260 250 140 180L60 240"],
    ["Вера Верто", "вера\\s+верто", "M240 60L100 60L100 240L190 240"],
    ["Вермиллиус", "вермиллиус", "M50 150L180 150C260 150 240 260 160 220"],
    ["Випера Эванеско", "випера\\s+эванеско", "M210 50C210 130 70 90 70 180L160 250"],
    ["Вулнера Санентур", "вулнера\\s+санентур", "M170 60L240 140L60 140L130 230"],
    ["Трансгрессия", "трансгресс(?:ия|ирую|ирует|ируем|ировать)", ""],
    ["Запретная черта", "запретн(?:ая|ую)\\s+черт[ау]", ""],
    ["Табу", "табу", ""],
    ["Зачарованные снежки", "зачарованны[ей]\\s+снежк(?:и|ами)", ""],
    ["Приори Инкантатем", "приори\\s+инкантатем", ""],
    ["Губрайтов огонь", "губрайтов\\s+огонь", ""],
    ["Фиделиус", "фиделиус", ""],
];

// A spell counts as cast when it is quoted, shouted, said in a dialogue line,
// stands as its own sentence, or comes with a casting verb in the same sentence
const CAST_WORDS = /\bcast|\bincant|\bwand|\bspell|\bwhisper|\bshout|\byell|\bsaid\b|\bsays\b|flick|swish|произн|колд|наколд|взмах|прошепт|шепч|шепн|крикн|выкрик|воскликн|сказал|говор|применя|применил|использ|палочк|заклинани|заклял|чары/i;

function findSpell(text) {
    return knownSpell(text) || unknownSpell(String(text || ""));
}

function unknownSpell(text) {
    const shout = text.match(/["«“„]\s*([А-ЯЁA-Z][а-яёa-z]{3,}(?:\s+[А-Яа-яЁёA-Za-z]{3,})?)\s*!+\s*["»”“]/);
    if (!shout || !/палочк|заклинани|заклял|колду|\bwand|\bspell|\bcast/i.test(text)) return undefined;
    return [shout[1], "", "M70 220C40 90 150 40 210 90C260 140 190 210 140 170C100 130 150 90 180 130L240 240"];
}

function knownSpell(text) {
    const clean = String(text || "").replace(/[*_]/g, "");
    const quoted = (clean.match(/«[^»]*»|“[^”]*”|„[^“]*“|"[^"]*"/g) || []).join(" ");
    const sentences = clean.split(/(?<=[.!?…\n])\s*/);
    // longer names first, so that "Lumos Maxima" is not taken for "Lumos"
    return [...SPELLS].sort((a, b) => EN[b[0]].length - EN[a[0]].length).find(([name, pattern]) => {
        const word = `(?<![а-яёa-z])(?:${pattern}|${EN[name].toLowerCase()})(?![а-яёa-z])`;
        const has = (str, re = word) => new RegExp(re, "i").test(str);
        return has(quoted)
            || has(clean, `${word}[^.?\\n]{0,12}!`)
            || has(clean, `(?:^|\\n)\\s*[—–-]\\s*${word}`)
            || sentences.some((t) => has(t) && (CAST_WORDS.test(t) || has(t.trim(), `^${word}[.!…]*$`)));
    });
}

// what goes wrong when the result is bad
const MISHAPS = {
    stars: {
        weak: ["карта неба вышла неточной, звёзды перепутаны местами", "телескоп сбился, половина созвездия не найдена"],
        fail: ["вместо созвездия на карте получилась клякса", "телескоп крутанулся и стукнул по лбу"],
    },
    spell: {
        weak: ["эффект вышел кривым и задел не ту вещь", "заклинание сработало наполовину и быстро сошло на нет", "палочка выплюнула искры и дала побочный эффект"],
        fail: ["заклинание отрикошетило в самого колдующего", "вышел обратный эффект", "раздался хлопок, и пострадало то, что рядом", "чары ударили в постороннего человека"],
    },
    potion: {
        weak: ["цвет и запах не те, зелье действует с неприятным побочным эффектом", "зелье вышло слишком слабым и действует странно"],
        fail: ["котёл взрывается и обдаёт всё вокруг", "котёл плавится, по классу идёт едкий дым", "зелье действует совсем не так, как должно, и это опасно для того, кто его выпьет"],
    },
    herb: {
        weak: ["мандрагора вырывается и кусается", "от писка у всех звенит в ушах"],
        fail: ["мандрагора орёт так, что кто-то рядом падает в обморок", "горшок разбит, земля везде, мандрагора удирает"],
    },
};

function mishap(kind, score) {
    if (score >= 70) return "";
    const list = MISHAPS[kind][score >= 45 ? "weak" : "fail"];
    const what = T(list[Math.floor(Math.random() * list.length)]);
    return L(`Обязательное негативное последствие, покажи его в сцене: ${what}.`, `A mandatory negative consequence, show it in the scene: ${what}.`);
}

function spellGrade(score) {
    if (score >= 90) return T("блестяще: заклинание вышло сильнее обычного");
    if (score >= 70) return T("удачно: заклинание сработало как надо");
    if (score >= 45) return T("слабо: эффект неполный или короткий");
    return T("осечка: заклинание не вышло или сработало не так");
}

const TRACE_WIDE = 32;
const TRACE_NARROW = 14;

// 0..100: how much of the line was covered and how little the wand strayed from it
function scoreTrace(guide, stroke) {
    // The corridor narrows from WIDE to NARROW while the timer runs; t is 0..1, the moment a point was drawn.
    // Early on the wand may stray a little, by the end it has to stay almost on the line.
    const credit = (a, list) => {
        let distance = Infinity;
        let t = a.t ?? 0;
        for (const b of list) {
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < distance) {
                distance = d;
                t = a.t ?? b.t;
            }
        }
        const half = (TRACE_WIDE - (TRACE_WIDE - TRACE_NARROW) * t) / 2;
        const full = Math.max(6, half * 0.5);
        const none = half + 14;
        return Math.max(0, Math.min(1, (none - distance) / (none - full)));
    };
    const average = (points, list) => points.reduce((sum, p) => sum + credit(p, list), 0) / points.length;
    const line = [];
    for (let i = 1; i < stroke.length; i++) {
        const a = stroke[i - 1], b = stroke[i];
        const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4));
        for (let k = 0; k < steps; k++) line.push({ x: a.x + ((b.x - a.x) * k) / steps, y: a.y + ((b.y - a.y) * k) / steps, t: a.t });
    }
    if (!line.length) return 0;
    const order = followOrder(guide, line);
    if (order.wrong) return 0;
    const covered = average(guide, line);
    const precise = average(line, guide);
    if (!(covered + precise)) return 0;
    // an unfinished figure must cost a lot, however neat the drawn piece is
    const complete = Math.pow(covered, 1.5);
    const score = Math.round(((200 * covered * precise) / (covered + precise)) * complete);
    // parts that only touch the drawn line, but were never walked, do not count
    return order.progress < 0.9 ? Math.min(score, Math.round(100 * Math.pow(order.progress, 2.5))) : score;
}

// The Unforgivable Curses are not drawn: they take will, not a neat movement
const FORCE_SPELLS = {
    "Империо": { kind: "follow", seconds: 6 },
    "Круцио": { kind: "tap", seconds: 5, goal: 32 },
    "Авада Кедавра": { kind: "charge", seconds: 5 },
};

function forceSpell(name) {
    const { kind, seconds, goal } = FORCE_SPELLS[name];
    const hint = {
        follow: L("Зажми круг и веди за ним: чужая воля вырывается.", "Press the circle and follow it: the other mind struggles."),
        tap: L("Нажимай на круг как можно чаще.", "Tap the circle as fast as you can."),
        charge: L("Зажми круг — тьма будет сгущаться. Отпусти точно в миг, когда всё вокруг на долю секунды замрёт: раньше — не хватило решимости, позже — момент упущен. Попытка одна.", "Press and hold — the dark will thicken. Let go the instant everything seems to freeze for a heartbeat: too soon, and your will wasn't enough; too late, and the moment is gone. One attempt."),
    }[kind];
    return new Promise((resolve) => {
        const modal = getModal();
        modal.innerHTML = `
            <div id="hp_dread_veil"></div>
            <div class="hp_ashes" aria-hidden="true">${Array.from({ length: 18 }, () => `<i style="left:${Math.random() * 100}%;animation-delay:${-Math.random() * 6}s;animation-duration:${3 + Math.random() * 4}s"></i>`).join("")}</div>
            <div id="hp_quiz_box">
                <div id="hp_quiz_title">${T(name)}!</div>
                <div id="hp_quiz_question">${hint}</div>
                <div class="hp_timer"><i style="animation-play-state: paused"></i></div>
                <svg id="hp_trace" class="hp_force" data-kind="${kind}" viewBox="0 0 300 300">
                    <circle class="hp_ring" cx="150" cy="150" r="70"/><circle class="hp_orb" cx="150" cy="150" r="42"/><text x="150" y="152"></text>
                </svg>
                <div id="hp_quiz_reveal"></div>
                <div class="hp_actions"><button id="hp_spell_done">${L("Пропустить", "Skip")}</button></div>
            </div>`;
        // the dread effect sits on the modal itself (full-size, fixed), never on the
        // auto-sized content card — putting it on the card stretched it to full height
        modal.classList.remove("hp_spent", "hp_omen", "hp_peak");
        modal.style.setProperty("--intensity", "0");
        modal.classList.add("hp_dread");
        modal.dataset.kind = kind;
        const svg = modal.querySelector("#hp_trace");
        const orb = svg.querySelector(".hp_orb");
        const text = svg.querySelector("text");
        const bar = modal.querySelector(".hp_timer i");
        bar.style.animationDuration = `${seconds}s`;
        let score = null;
        let started = null;
        let timer = null;
        let frame = null;
        let pointer = null;
        let inside = 0;
        let last = 0;
        let taps = 0;
        let peakStart = null;
        let peakEnd = null;
        let nextOmen = 900;
        // distant thunder, a whisper and a flicker of light, more often as the dark thickens
        const omen = (level) => {
            hiss(audio(), { length: 1.1, volume: 0.08 + 0.14 * level, filter: "lowpass", freq: 320, to: 50 });
            hiss(audio(), { at: 0.25, length: 0.7, volume: 0.03 + 0.04 * level, freq: 2600, to: 1100 });
            modal.classList.remove("hp_omen");
            void modal.offsetWidth; // restart the flicker
            modal.classList.add("hp_omen");
        };
        const center = { x: 150, y: 150 };
        const point = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
        const onOrb = () => !!pointer && Math.hypot(pointer.x - center.x, pointer.y - center.y) <= 48;

        // quiet and waiting until the first touch, then it swells until the curse is cast
        dreadMusic(name, () => {
            const elapsed = started === null ? 0 : performance.now() - started;
            return {
                level: Math.min(1, elapsed / (seconds * 1000)),
                frozen: kind === "charge" && started !== null && elapsed >= peakStart && elapsed <= peakEnd,
                over: score !== null || !svg.isConnected,
            };
        });

        const strike = () => {
            modal.classList.remove("hp_omen", "hp_peak");
            modal.classList.add("hp_spent");
            if (score < 45) return;
            const flash = document.createElement("div");
            flash.className = "hp_doom";
            modal.appendChild(flash);
            setTimeout(() => flash.remove(), 900);
        };
        const finish = () => {
            if (score !== null || !svg.isConnected) return;
            clearTimeout(timer);
            cancelAnimationFrame(frame);
            bar.style.animationPlayState = "paused";
            const share = kind === "tap" ? taps / goal : inside / (seconds * 1000);
            score = Math.round(100 * Math.pow(Math.min(1, share), 1.5));
            svg.classList.remove("hp_active");
            modal.querySelector("#hp_quiz_reveal").textContent = `${score}%, ${spellGrade(score)}`;
            modal.querySelector("#hp_spell_done").textContent = L("Дальше", "Next");
            strike();
            castEffect(svg, name, score);
        };
        const finishCharge = (elapsed) => {
            if (score !== null || !svg.isConnected) return;
            clearTimeout(timer);
            cancelAnimationFrame(frame);
            bar.style.animationPlayState = "paused";
            modal.classList.remove("hp_peak");
            let label;
            if (elapsed < peakStart) {
                score = Math.round(15 * (elapsed / peakStart));
                label = L("Ты разжал пальцы раньше, чем намерение успело созреть.", "You let go before your will had fully formed.");
            } else if (elapsed <= peakEnd) {
                const center = (peakStart + peakEnd) / 2;
                const half = (peakEnd - peakStart) / 2;
                const closeness = 1 - Math.abs(elapsed - center) / half;
                score = Math.round(70 + 30 * closeness);
                label = L("Отпущено точно в нужный миг.", "Released at exactly the right instant.");
            } else {
                const over = elapsed - peakEnd;
                score = Math.max(5, Math.round(40 - over / 40));
                label = L("Момент уже прошёл, пока ты колебался.", "The moment had already passed while you hesitated.");
            }
            svg.classList.remove("hp_active");
            modal.querySelector("#hp_quiz_reveal").textContent = `${label} ${score}%, ${spellGrade(score)}`;
            modal.querySelector("#hp_spell_done").textContent = L("Дальше", "Next");
            strike();
            castEffect(svg, name, score);
        };
        const tick = (now) => {
            if (score !== null) return;
            const elapsedForDread = now - started;
            modal.style.setProperty("--intensity", String(Math.min(1, elapsedForDread / (seconds * 1000))));
            const level = Math.min(1, elapsedForDread / (seconds * 1000));
            const frozen = kind === "charge" && elapsedForDread >= peakStart && elapsedForDread <= peakEnd;
            if (!frozen && elapsedForDread >= nextOmen) {
                if (audio()) omen(level);
                else { modal.classList.remove("hp_omen"); void modal.offsetWidth; modal.classList.add("hp_omen"); }
                nextOmen = elapsedForDread + 1900 - 800 * level;
            }
            if (kind === "charge") {
                modal.classList.toggle("hp_peak", elapsedForDread >= peakStart && elapsedForDread <= peakEnd);
            }
            if (kind === "follow") {
                const t = (now - started) / 1000;
                center.x = 150 + 75 * Math.sin(t * 1.9);
                center.y = 150 + 65 * Math.sin(t * 2.7);
                for (const el of [orb, svg.querySelector(".hp_ring")]) {
                    el.setAttribute("cx", center.x);
                    el.setAttribute("cy", center.y);
                }
                text.setAttribute("x", center.x);
                text.setAttribute("y", center.y + 2);
            }
            const on = onOrb();
            if (on && kind !== "tap") inside += Math.max(0, now - last);
            svg.classList.toggle("hp_active", on);
            last = now;
            frame = requestAnimationFrame(tick);
        };
        // the clock starts with the first touch of the circle
        const start = () => {
            started = last = performance.now();
            if (kind === "charge") {
                peakStart = 1800 + Math.random() * 900; // the right instant arrives somewhere between 1.8s and 2.7s in
                peakEnd = peakStart + 380;
            }
            bar.style.animationPlayState = "running";
            timer = setTimeout(() => (kind === "charge" ? finishCharge(seconds * 1000) : finish()), seconds * 1000);
            frame = requestAnimationFrame(tick);
        };
        svg.addEventListener("pointerdown", (e) => {
            if (score !== null) return;
            pointer = point(e);
            if (started === null) {
                if (!onOrb()) return;
                start();
            }
            svg.setPointerCapture(e.pointerId);
            if (kind === "tap" && onOrb()) text.textContent = ++taps;
        });
        svg.addEventListener("pointermove", (e) => {
            if (pointer) pointer = point(e);
        });
        const release = () => {
            pointer = null;
            if (kind === "charge" && started !== null && score === null) finishCharge(performance.now() - started);
        };
        svg.addEventListener("pointerup", release);
        svg.addEventListener("pointercancel", release);
        const watcher = new MutationObserver(() => {
            if (svg.isConnected) return;
            watcher.disconnect();
            clearTimeout(timer);
            cancelAnimationFrame(frame);
            resolve(score);
        });
        watcher.observe(document.body, { childList: true, subtree: true });
        modal.querySelector("#hp_spell_done").addEventListener("click", closeQuizModal);
    });
}

// Walks the drawn line along the figure from its start: the wand has to move the right way, in order.
// A short slip is forgiven, a detour, a shortcut or the reverse direction is not.
const DETOUR_LIMIT = 45; // how far the wand may travel off the path in one go
const ORDER_REACH = 30; // how far from the line still counts as following it
const AHEAD = 70; // how far along the figure the next point is looked for

function followOrder(guide, line) {
    let length = 0;
    for (let i = 1; i < guide.length; i++) length += Math.hypot(guide[i].x - guide[i - 1].x, guide[i].y - guide[i - 1].y);
    const spacing = length / (guide.length - 1) || 1;
    const ahead = Math.ceil(AHEAD / spacing);
    const back = Math.ceil(15 / spacing);
    let reached = 0;
    let off = 0;
    for (let i = 0; i < line.length; i++) {
        const p = line[i];
        const reach = ORDER_REACH; // the direction check does not narrow: neatness is what the score is for
        let best = -1;
        let distance = reach;
        for (let k = Math.max(0, reached - back); k <= Math.min(guide.length - 1, reached + ahead); k++) {
            const d = Math.hypot(p.x - guide[k].x, p.y - guide[k].y);
            if (d < distance) {
                distance = d;
                best = k;
            }
        }
        if (best >= 0) {
            reached = Math.max(reached, best);
            off = 0;
        } else if (reached < guide.length * 0.95) {
            off += i ? Math.hypot(p.x - line[i - 1].x, p.y - line[i - 1].y) : DETOUR_LIMIT + 1;
            if (off > DETOUR_LIMIT) return { wrong: true, progress: reached / (guide.length - 1) };
        }
    }
    return { wrong: false, progress: reached / (guide.length - 1) };
}

// ---------- What the spell looks like when it works, and when it does not ----------

// colour and the things that fly; spells not listed here throw golden sparks
const SPELL_LOOK = {
    "Люмос": ["#fff6c8", "✦"],
    "Нокс": ["#5b4b8a", "●"],
    "Инсендио": ["#ff8a3d", "🔥"],
    "Агуаменти": ["#6cc4ff", "💧"],
    "Вингардиум Левиоса": ["#a99bff", "🪶"],
    "Экспекто Патронум": ["#cfeaff", "🦌"],
    "Серпенсортиа": ["#6fdc7f", "🐍"],
    "Экспеллиармус": ["#ff5a5a", "✦"],
    "Ступефай": ["#ff5a5a", "✦"],
    "Протего": ["#8fb8ff", "⬡"],
    "Алохомора": ["#ffd76a", "🗝"],
    "Репаро": ["#ffe3a3", "✧"],
    "Петрификус Тоталус": ["#bfe6ff", "❄"],
    "Риктусемпра": ["#ff9ad5", "✺"],
    "Таранталлегра": ["#ff9ad5", "♪"],
    "Кантис": ["#c9a6ff", "♫"],
    "Морсмордре": ["#6fdc7f", "☠"],
    "Авада Кедавра": ["#39ff6a", "✦"],
    "Круцио": ["#ff2d4f", "⚡"],
    "Империо": ["#b394f0", "◎"],
    "Зачарованные снежки": ["#ffffff", "❄"],
    "Губрайтов огонь": ["#ffb13d", "🔥"],
    "Трансгрессия": ["#b9d4ff", "◌"],
    "Фиделиус": ["#d9c4ff", "ᛟ"],
};

// Every spell has its own element: [glow colour, sound, spells]
const SPELL_ELEMENTS = {
    bubble: ["#ffffff", "bubble", "Экскуро|Тергео|Скурдж|Чары пузыря|Чары головного пузыря|Эбублио"],
    fire: ["#ff8a3d", "crackle", "Инсендио|Инсендио Дуо|Инсендио Триа|Адское пламя|Лакарнум Инфламари|Заклятие пылающей руки|Чары горячего воздуха|Флагрейт|Губрайтов огонь"],
    bluefire: ["#4fb4ff", "crackle", "Синее пламя"],
    water: ["#6cc4ff", "plop", "Агуаменти|Чары тушения|Чары осушения|Метеоложикс Реканто|Импервиус"],
    ice: ["#d4f1ff", "chime", "Глациус|Замораживающие пламя чары|Иммобулюс|Петрификус Тоталус|Арресто Моментум|Импедимента|Зачарованные снежки|Дуро"],
    slime: ["#8fd14f", "squelch", "Ешь слизней|Мукус ад Наузеам|Гнойный сглаз|Фурункулус|Глиссео|Спонджифай"],
    plant: ["#8ee06b", "chime", "Орхидеус|Гербивикус|Мелофорс|Мобилиарбус"],
    snake: ["#6fdc7f", "sizzle", "Серпенсортиа|Випера Эванеско"],
    bird: ["#ffe9a8", "whoosh", "Авис|Оппуньо"],
    bat: ["#b9a0e8", "squeak", "Летучемышиный сглаз"],
    spider: ["#cfcfd8", "tick", "Арания Экзумай"],
    feather: ["#a99bff", "whoosh", "Акцио|Вингардиум Левиоса|Чары левитации|Левикорпус|Либеракорпус|Асцендио|Аларте Аскендаре|Мобиликорпус|Локомотор|Пиертотум Локомотор|Десцендо"],
    light: ["#fff3b0", "chime", "Люмос|Люмос Максима|Люмос Солем|Экспекто Патронум"],
    dark: ["#7d68b8", "whoosh", "Нокс|Обскуро|Дезиллюминационные чары|Чары невидимости|Чары недосягаемости|Эванеско|Делетриус|Фумос|Фиделиус"],
    blast: ["#ffab4a", "boom", "Бомбарда|Бомбарда Максима|Редукто|Конфринго|Экспульсо|Депримо|Дефодио"],
    bolt: ["#ff6a6a", "sizzle", "Ступефай|Экспеллиармус|Флиппендо|Депульсо|Релашио|Вермиллиус|Перикулум"],
    shield: ["#8fb8ff", "chime", "Протего|Протего Горрибилис|Протего Максима|Протего Тоталум|Сальвио Гексиа|Партис Темпорус|Отталкивающие чары|Фините Инкантатем|Запретная черта"],
    lock: ["#ffd76a", "tick", "Цистем Апарио|Алохомора|Абэрто|Коллопортус|Колловария|Диссендиум|Портус|Чары вечного приклеивания|Пакуйся"],
    mend: ["#ffe3a3", "chime", "Репаро|Окулус Репаро|Репарифарж|Чары замены|Гемино|Инаниматус Конжурус|Вера Верто"],
    heal: ["#a8ffd0", "chime", "Эпискеи|Вулнера Санентур|Анапнео|Ферула|Бракиум Эмендо"],
    music: ["#c9a6ff", "chime", "Кантис|Таранталлегра|Сонорус"],
    hush: ["#b8c4d6", "whoosh", "Квиетус|Силенцио|Муффлиато|Лэнглок|Мимбл Вимбл"],
    laugh: ["#ff9ad5", "squeak", "Риктусемпра|Титилландо|Веселящие чары|Риддикулус|Чары щекотки языка|Чары ватных ног|Подножка"],
    mind: ["#d7b8ff", "whoosh", "Обливиэйт|Легилименс|Конфундус|Конъюнктивитус|Табу"],
    reveal: ["#ffe6a0", "chime", "Ревелио|Гоменум Ревелио|Спешиалис Ревелио|Апарекиум|Аппаре Вестигиум|Укажи мне|Приор Инкантато|Приори Инкантатем"],
    cut: ["#ff7b8a", "whoosh", "Диффиндо|Сектумсемпра"],
    size: ["#ffc9f0", "plop", "Энгоргио|Редуцио|Диминуэндо|Энгоргио Скуллус|Эректо|Гоморфус|Антеокулатия|Денсаугео|Чары густоволосия|Лапифорс"],
    rope: ["#d8b98a", "whoosh", "Орбис|Инкарцеро|Локомотор Мортис|Локомотор Виббли"],
    blue: ["#5fa8ff", "sizzle", "Голубые искры"],
    green: ["#5cff8a", "sizzle", "Зелёные искры"],
    skull: ["#6fdc7f", "sizzle", "Морсмордре"],
    warp: ["#b9d4ff", "whoosh", "Трансгрессия"],
};

function spellElement(name) {
    return Object.entries(SPELL_ELEMENTS).find(([, e]) => e[2].split("|").includes(name));
}

// fills the drawing with the element of the spell; a weak cast only manages a little of it
// left or right strip inside the drawing (for the small sparks of spells without an element)
const sideX = () => `${(Math.random() < 0.5 ? 0 : 79) + Math.random() * 13}%`;

// each element sounds its own way; the rest repeat their single sound
function elementSound(id, voice) {
    const ac = audio();
    if (!ac) return;
    const rnd = (min, max) => min + Math.random() * (max - min);
    const many = (n, gap, play) => { for (let i = 0; i < n; i++) play(i * gap + rnd(0, gap / 2), i); };
    if (id === "fire" || id === "bluefire") {
        // the flare, then crackling
        hiss(ac, { length: 0.9, volume: 0.17, freq: 700, to: 2400 });
        hiss(ac, { at: 0.08, length: 0.7, volume: 0.07, filter: "highpass", freq: 2500, to: 5000 });
        many(22, 0.08, (at) => hiss(ac, { at: at + 0.3, length: rnd(0.015, 0.05), volume: rnd(0.04, 0.11), freq: rnd(1500, 4500) }));
    } else if (id === "bubble") {
        many(20, 0.075, (at) => { const freq = rnd(350, 900); tone(ac, { freq, to: freq * rnd(1.6, 2.4), at, length: rnd(0.05, 0.1), volume: rnd(0.04, 0.09) }); });
        hiss(ac, { length: 1.5, volume: 0.035, filter: "highpass", freq: 5000 });
    } else if (id === "water") {
        hiss(ac, { length: 0.7, volume: 0.2, freq: 2400, to: 500 });
        many(9, 0.13, (at) => { const freq = rnd(450, 800); tone(ac, { freq, to: freq * 0.35, at: at + 0.2, length: 0.11, volume: 0.07 }); });
    } else if (id === "ice") {
        hiss(ac, { length: 1, volume: 0.05, filter: "highpass", freq: 6000, to: 9000 });
        many(10, 0.09, (at) => tone(ac, { freq: rnd(2000, 4200), at, length: 0.4, volume: 0.03, type: "triangle" }));
    } else if (id === "bolt") {
        tone(ac, { freq: 1800, to: 120, length: 0.35, volume: 0.12, type: "square" });
        hiss(ac, { length: 0.4, volume: 0.16, filter: "highpass", freq: 2500 });
    } else if (id === "feather") {
        // something light rising into the air
        hiss(ac, { length: 1.6, volume: 0.07, freq: 300, to: 2600 });
        [392, 494, 587, 740, 880, 1175].forEach((freq, i) => tone(ac, { freq, to: freq * 1.12, at: i * 0.17, length: 0.7, volume: 0.05 }));
    } else if (id === "light") {
        [1047, 1319, 1568, 2093].forEach((freq, i) => tone(ac, { freq, at: i * 0.05, length: 1.4, volume: 0.04 }));
    } else if (id === "dark") {
        hiss(ac, { length: 1.5, volume: 0.16, filter: "lowpass", freq: 900, to: 70 });
        tone(ac, { freq: 150, to: 45, length: 1.4, volume: 0.1 });
    } else if (id === "shield") {
        [220, 330, 440].forEach((freq) => tone(ac, { freq, length: 1.3, volume: 0.07, type: "triangle" }));
        hiss(ac, { length: 0.5, volume: 0.08, freq: 400, to: 3000 });
    } else if (id === "music") {
        [523, 659, 784, 659, 880, 1047].forEach((freq, i) => tone(ac, { freq, at: i * 0.16, length: 0.3, volume: 0.08, type: "triangle" }));
    } else {
        many(voice === "boom" ? 2 : 4, 0.28, (at) => setTimeout(() => sound(voice), at * 1000));
    }
}

// the window itself glows in the colour of the spell, the inside stays as it is
function elementFX(box, element, grade) {
    const [id, [color, voice]] = element;
    const host = box.closest("#hp_quiz_modal") || box.parentElement;
    host.querySelector(".hp_around")?.remove();
    const stage = document.createElement("div");
    stage.className = "hp_around";
    host.appendChild(stage);
    const area = stage.getBoundingClientRect();
    const win = box.getBoundingClientRect();
    const aura = document.createElement("div");
    aura.className = `hp_aura hp_aura_${id}`;
    Object.assign(aura.style, {
        left: `${win.left - area.left}px`,
        top: `${win.top - area.top}px`,
        width: `${win.width}px`,
        height: `${win.height}px`,
        borderRadius: getComputedStyle(box).borderRadius,
    });
    aura.style.setProperty("--el", color);
    aura.style.setProperty("--power", { great: 1, good: 0.85, weak: 0.65 }[grade]);
    stage.appendChild(aura);
    setTimeout(() => stage.remove(), 3600);
    elementSound(id, voice);
}

function castEffect(svg, name, score) {
    const box = svg.closest("#hp_quiz_box");
    if (!box) return;
    box.style.position = "relative";
    const grade = score >= 90 ? "great" : score >= 70 ? "good" : score >= 45 ? "weak" : "fail";
    const element = spellElement(name);
    const color = SPELL_LOOK[name]?.[0] ?? element?.[1][0] ?? "#ffd98a";
    const layer = document.createElement("div");
    layer.className = `hp_fx hp_fx_${grade}`;
    Object.assign(layer.style, {
        top: `${svg.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop}px`,
        left: `${svg.getBoundingClientRect().left - box.getBoundingClientRect().left}px`,
        width: `${svg.getBoundingClientRect().width}px`,
        height: `${svg.getBoundingClientRect().height}px`,
    });
    layer.style.setProperty("--fx", color);

    const count = element && grade !== "fail" ? 0 : { great: 34, good: 20, weak: 7, fail: 12 }[grade];
    for (let i = 0; i < count; i++) {
        const bit = document.createElement("span");
        const angle = (i / count) * 2 * Math.PI + Math.random();
        const far = (grade === "weak" ? 45 : 90) + Math.random() * (grade === "great" ? 90 : 40);
        bit.style.setProperty("--x", `${Math.cos(angle) * (grade === "fail" ? far / 2 : far)}px`);
        bit.style.setProperty("--y", `${grade === "fail" ? -40 - Math.random() * 110 : Math.sin(angle) * far}px`);
        bit.style.animationDelay = `${Math.random() * (grade === "fail" ? 0.7 : 0.35)}s`;
        bit.style.fontSize = `${14 + Math.random() * (grade === "great" ? 20 : 10)}px`;
        layer.appendChild(bit);
    }
    if (grade === "great" || grade === "good") {
        const extra = (cls, n, setup) => {
            for (let i = 0; i < n; i++) {
                const el = document.createElement("i");
                el.className = cls;
                setup(el.style, i);
                layer.appendChild(el);
            }
        };
        const great = grade === "great";
        extra("hp_fxring", element ? 0 : great ? 3 : 1, (s, i) => { s.animationDelay = `${i * 0.22}s`; });
        extra("hp_twinkle", great ? 28 : 14, (s) => {
            s.left = sideX();
            s.top = `${Math.random() * 100}%`;
            s.width = s.height = `${6 + Math.random() * 12}px`;
            s.animationDelay = `${Math.random() * 1.4}s`;
        });
        extra("hp_glitter", great ? 40 : 18, (s) => {
            s.left = sideX();
            s.animationDelay = `${0.2 + Math.random() * 1.1}s`;
            s.animationDuration = `${1.4 + Math.random() * 1.2}s`;
            s.setProperty("--sway", `${Math.random() * 40 - 20}px`);
        });
    }
    // a spell with an element plays around the window and leaves the inside as it is
    if (element && grade !== "fail") elementFX(box, element, grade);
    else box.appendChild(layer);
    svg.classList.add(`hp_cast_${grade}`);
    if (!element || grade === "fail") sound(FORCE_SPELLS[name] && score >= 45 ? "curse" : "cast", score);
}

// Glitter that follows the wand over any spell drawing
let lastTrail = 0;
function wandTrail(e) {
    const svg = e.target.closest?.("#hp_quiz_box svg");
    if (!svg || performance.now() - lastTrail < 90) return;
    lastTrail = performance.now();
    const box = svg.closest("#hp_quiz_box");
    const rect = box.getBoundingClientRect();
    box.style.position = "relative";
    const dot = document.createElement("i");
    dot.className = "hp_trail";
    dot.style.left = `${e.clientX - rect.left - box.clientLeft + box.scrollLeft + Math.random() * 10 - 5}px`;
    dot.style.top = `${e.clientY - rect.top - box.clientTop + box.scrollTop + Math.random() * 10 - 5}px`;
    dot.style.width = dot.style.height = `${6 + Math.random() * 10}px`;
    box.appendChild(dot);
    setTimeout(() => dot.remove(), 700);
}

// Magic that is not a wave of the wand: each has a small trial of its own
const RITES = {
    "Трансгрессия": { kind: "release", seconds: 6 },
    "Запретная черта": { kind: "orbit", seconds: 6 },
    "Табу": { kind: "still", seconds: 5 },
    "Зачарованные снежки": { kind: "catch", seconds: 7, goal: 9 },
    "Приори Инкантатем": { kind: "duel", seconds: 7 },
    "Губрайтов огонь": { kind: "flame", seconds: 7 },
    "Фиделиус": { kind: "memory", seconds: 12, goal: 5 },
};

function riteSpell(name) {
    const { kind, seconds, goal } = RITES[name];
    const hint = {
        release: L("Нацеленность, настойчивость, неспешность: зажми и отпусти, когда кольцо совпадёт с пунктирным. Промахнёшься, расщепит.", "Destination, determination, deliberation: hold, and let go when the ring meets the dotted one. Miss and you splinch."),
        orbit: L("Зажми искру и веди черту по кругу, не сходя с неё.", "Hold the spark and draw the line around the circle without leaving it."),
        still: L("Имя нельзя называть: зажми круг и не шевелись.", "The name must not be spoken: hold the circle and do not move."),
        catch: L("Нажимай на снежки, пока они не улетели.", "Tap the snowballs before they fly off."),
        duel: L("Палочки сцепились: нажимай часто и гони огненную бусину к противнику.", "The wands are locked: tap fast and drive the bead of light to your opponent."),
        flame: L("Держи палец, чтобы раздуть огонь, отпускай, чтобы остыл. Удержи язык пламени в золотой полосе.", "Hold to feed the fire, let go to cool it. Keep the flame inside the golden band."),
        memory: L("Тайна доверена тебе: запомни порядок рун и повтори.", "The secret is entrusted to you: remember the order of the runes and repeat it."),
    }[kind];
    return new Promise((resolve) => {
        const modal = getModal();
        modal.innerHTML = `
            <div id="hp_quiz_box">
                <div id="hp_quiz_title">${T(name)}!</div>
                <div id="hp_quiz_question">${hint}</div>
                <div class="hp_timer"><i style="animation-play-state: paused"></i></div>
                <svg id="hp_trace" class="hp_rite" data-kind="${kind}" viewBox="0 0 300 300"></svg>
                <div id="hp_quiz_reveal"></div>
                <div class="hp_actions"><button id="hp_spell_done">${L("Пропустить", "Skip")}</button></div>
            </div>`;
        const svg = modal.querySelector("#hp_trace");
        const bar = modal.querySelector(".hp_timer i");
        bar.style.animationDuration = `${seconds}s`;
        const add = (tag, attrs, text) => {
            const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
            for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
            if (text !== undefined) el.textContent = text;
            return svg.appendChild(el);
        };
        const set = (el, attrs) => Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
        const point = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
        const near = (p, x, y, r) => !!p && Math.hypot(p.x - x, p.y - y) <= r;

        let score = null, started = null, timer = null, frame = null, pointer = null, held = null, last = 0;
        const finish = (share) => {
            if (score !== null || !svg.isConnected) return;
            clearTimeout(timer);
            cancelAnimationFrame(frame);
            bar.style.animationPlayState = "paused";
            score = Math.round(100 * Math.pow(Math.max(0, Math.min(1, share)), 1.5));
            modal.querySelector("#hp_quiz_reveal").textContent = `${score}%, ${spellGrade(score)}`;
            modal.querySelector("#hp_spell_done").textContent = L("Дальше", "Next");
            castEffect(svg, name, score);
        };
        // every rite: down(point), up(), tick(ms since last frame, ms since start), result()
        const rite = { down: () => {}, up: () => {}, tick: () => {}, result: () => 0 };
        const start = () => {
            if (started !== null) return;
            started = last = performance.now();
            bar.style.animationPlayState = "running";
            timer = setTimeout(() => finish(rite.result()), seconds * 1000);
            const loop = (now) => {
                if (score !== null) return;
                rite.tick(Math.max(0, now - last), now - started);
                last = now;
                if (score === null) frame = requestAnimationFrame(loop);
            };
            frame = requestAnimationFrame(loop);
        };

        if (kind === "release") {
            add("circle", { class: "hp_goal", cx: 150, cy: 150, r: 100 });
            const ring = add("circle", { class: "hp_main", cx: 150, cy: 150, r: 20 });
            let r = 20;
            rite.down = () => { start(); held = true; };
            rite.tick = (dt) => {
                if (!held) return;
                r = Math.min(140, r + dt * 0.11);
                set(ring, { r });
                if (r >= 140) finish(0);
            };
            rite.up = () => { if (held) finish(1 - Math.abs(r - 100) / 40); };
        } else if (kind === "orbit") {
            add("circle", { class: "hp_goal", cx: 150, cy: 150, r: 100 });
            const line = add("path", { class: "hp_main", d: "" });
            const spark = add("circle", { class: "hp_orb", cx: 150, cy: 50, r: 14 });
            let angle = 0;
            rite.down = (p) => { if (near(p, 150 + 100 * Math.sin(angle), 150 - 100 * Math.cos(angle), 34)) { start(); held = true; } };
            rite.tick = () => {
                if (!held || !pointer) return;
                const off = Math.abs(Math.hypot(pointer.x - 150, pointer.y - 150) - 100);
                let a = Math.atan2(pointer.x - 150, 150 - pointer.y);
                if (a < 0) a += 2 * Math.PI;
                const step = (a - angle + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
                if (off > 30) return finish(angle / (2 * Math.PI)); // stepped over the line
                if (step <= 0 || step > 0.7) return;
                angle = Math.min(2 * Math.PI, angle + step);
                const x = 150 + 100 * Math.sin(angle), y = 150 - 100 * Math.cos(angle);
                set(spark, { cx: x, cy: y });
                set(line, { d: angle >= 6.2 ? "M150 50A100 100 0 1 1 149.9 50" : `M150 50A100 100 0 ${angle > Math.PI ? 1 : 0} 1 ${x} ${y}` });
                if (angle >= 6.2) finish(1);
            };
            rite.result = () => angle / (2 * Math.PI);
        } else if (kind === "still") {
            add("circle", { class: "hp_goal", cx: 150, cy: 150, r: 60 });
            add("circle", { class: "hp_orb", cx: 150, cy: 150, r: 30 });
            let origin = null, time = 0;
            rite.down = (p) => { if (near(p, 150, 150, 45)) { start(); origin = p; held = true; } };
            rite.tick = (dt) => {
                if (!held || !pointer) return;
                if (!near(pointer, origin.x, origin.y, 9)) return finish(time / (seconds * 1000));
                time += dt;
            };
            rite.up = () => { if (held) finish(time / (seconds * 1000)); };
            rite.result = () => time / (seconds * 1000);
        } else if (kind === "catch") {
            let caught = 0, age = 0;
            const ball = add("circle", { class: "hp_orb", cx: 150, cy: 150, r: 24 });
            const count = add("text", { x: 150, y: 24 }, `0/${goal}`);
            const move = () => { age = 0; set(ball, { cx: 40 + Math.random() * 220, cy: 60 + Math.random() * 200 }); };
            rite.down = (p) => {
                if (!near(p, +ball.getAttribute("cx"), +ball.getAttribute("cy"), 32)) return;
                start();
                count.textContent = `${++caught}/${goal}`;
                move();
                if (caught >= goal) finish(1);
            };
            rite.tick = (dt) => { if ((age += dt) > 850) move(); };
            rite.result = () => caught / goal;
        } else if (kind === "duel") {
            add("line", { class: "hp_goal", x1: 30, y1: 150, x2: 270, y2: 150 });
            const bead = add("circle", { class: "hp_orb", cx: 150, cy: 150, r: 20 });
            let x = 150;
            const draw = () => set(bead, { cx: x });
            rite.down = () => { start(); x = Math.min(270, x + 11); draw(); if (x >= 270) finish(1); };
            rite.tick = (dt, since) => {
                x -= dt * (0.04 + since * 0.000006); // the other wand pushes harder with time
                draw();
                if (x <= 30) finish(0);
            };
            rite.result = () => (x - 30) / 240;
        } else if (kind === "flame") {
            add("rect", { class: "hp_goal", x: 90, y: 80, width: 120, height: 70 });
            const fire = add("rect", { class: "hp_orb", x: 125, y: 260, width: 50, height: 20, rx: 24 });
            let level = 20, good = 0;
            rite.down = () => { start(); held = true; };
            rite.up = () => { held = false; };
            rite.tick = (dt) => {
                level = Math.max(20, Math.min(260, level + dt * (held ? 0.13 : -0.1)));
                set(fire, { y: 280 - level, height: level });
                const top = 280 - level;
                if (top >= 80 && top <= 150) good += dt;
            };
            rite.result = () => good / (seconds * 1000 * 0.65);
        } else if (kind === "memory") {
            const runes = ["ᚠ", "ᚱ", "ᛉ", "ᛟ"];
            const spots = [[90, 90], [210, 90], [90, 210], [210, 210]];
            const order = Array.from({ length: goal }, () => Math.floor(Math.random() * 4));
            const buttons = spots.map(([x, y], i) => {
                const b = add("circle", { class: "hp_orb", cx: x, cy: y, r: 46 });
                add("text", { x, y: y + 2 }, runes[i]);
                return b;
            });
            const flash = (i) => { buttons[i].classList.add("hp_lit"); setTimeout(() => buttons[i].classList.remove("hp_lit"), 350); };
            let step = 0, ready = false;
            order.forEach((i, n) => setTimeout(() => svg.isConnected && flash(i), 700 + n * 600));
            setTimeout(() => { ready = true; }, 700 + goal * 600);
            rite.down = (p) => {
                if (!ready) return;
                const i = spots.findIndex(([x, y]) => near(p, x, y, 50));
                if (i < 0) return;
                start();
                flash(i);
                if (i !== order[step]) return finish(step / goal);
                if (++step >= goal) finish(1);
            };
            rite.result = () => step / goal;
        }

        svg.addEventListener("pointerdown", (e) => {
            if (score !== null) return;
            pointer = point(e);
            svg.setPointerCapture(e.pointerId);
            rite.down(pointer);
        });
        svg.addEventListener("pointermove", (e) => { if (pointer) pointer = point(e); });
        const release = () => {
            if (score === null) rite.up();
            pointer = null;
        };
        svg.addEventListener("pointerup", release);
        svg.addEventListener("pointercancel", release);
        const watcher = new MutationObserver(() => {
            if (svg.isConnected) return;
            watcher.disconnect();
            clearTimeout(timer);
            cancelAnimationFrame(frame);
            resolve(score);
        });
        watcher.observe(document.body, { childList: true, subtree: true });
        modal.querySelector("#hp_spell_done").addEventListener("click", closeQuizModal);
    });
}

// Opens the tracing window; resolves with the score, or null if skipped
function traceSpell([name, , path]) {
    if (FORCE_SPELLS[name]) return forceSpell(name);
    if (RITES[name]) return riteSpell(name);
    return new Promise((resolve) => {
        const modal = getModal();
        modal.innerHTML = `
            <div id="hp_quiz_box">
                <div id="hp_quiz_title">${T(name)}!</div>
                <div id="hp_quiz_question">${L("Веди от светлой точки туда, куда бежит искра, не отрывая. Срежешь или пойдёшь не тем путём, чары не сработают.", "Start at the bright dot and follow the spark without lifting your wand. Cut a corner or go the wrong way and the spell fails.")}</div>
                <div class="hp_timer"><i></i></div>
                <svg id="hp_trace" viewBox="0 0 300 300">
                    <path class="hp_guide" d="${path}"/><circle class="hp_start" r="10"/><path class="hp_inkglow" d=""/><path class="hp_ink" d=""/><circle class="hp_hint" r="6"><animateMotion dur="1.8s" repeatCount="indefinite" path="${path}"/></circle>
                </svg>
                <div id="hp_quiz_reveal"></div>
                <div class="hp_actions"><button id="hp_spell_done">${L("Пропустить", "Skip")}</button></div>
            </div>`;
        const svg = modal.querySelector("#hp_trace");
        const guidePath = svg.querySelector(".hp_guide");
        const length = guidePath.getTotalLength();
        const guide = Array.from({ length: 240 }, (_, i) => guidePath.getPointAtLength((length * i) / 239));
        svg.querySelector(".hp_start").setAttribute("cx", guide[0].x);
        svg.querySelector(".hp_start").setAttribute("cy", guide[0].y);

        let stroke = null;
        let score = null;
        const point = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
        const timed = ({ x, y }) => ({ x, y, t: elapsed() });
        const inks = svg.querySelectorAll(".hp_inkglow, .hp_ink");
        let pending = 0;
        // a smooth curve through the midpoints, redrawn at most once per screen frame
        const draw = () => {
            pending = 0;
            if (!stroke) return;
            let d = `M${stroke[0].x} ${stroke[0].y}`;
            for (let i = 1; i < stroke.length - 1; i++) {
                const a = stroke[i], b = stroke[i + 1];
                d += `Q${a.x} ${a.y} ${(a.x + b.x) / 2} ${(a.y + b.y) / 2}`;
            }
            const last = stroke[stroke.length - 1];
            d += `L${last.x} ${last.y}`;
            for (const ink of inks) ink.setAttribute("d", d);
        };
        // the longer the movement, the more time; lower these numbers to make it harder
        const seconds = 2 + length / 220;
        const bar = modal.querySelector(".hp_timer i");
        bar.style.animationDuration = `${seconds}s`;
        guidePath.style.animationDuration = `${seconds}s`;
        const opened = performance.now();
        const elapsed = () => Math.min(1, (performance.now() - opened) / (seconds * 1000));
        const finish = () => {
            if (score !== null || !svg.isConnected) return;
            clearTimeout(timer);
            bar.style.animationPlayState = "paused";
            guidePath.style.animationPlayState = "paused";
            draw();
            score = stroke ? scoreTrace(guide, stroke) : 0;
            const wrong = stroke && score === 0;
            modal.querySelector("#hp_quiz_reveal").textContent = wrong
                ? L("0%, неверное движение: заклинание не сработало", "0%, wrong movement: the spell did not work")
                : `${score}%, ${spellGrade(score)}`;
            modal.querySelector("#hp_spell_done").textContent = L("Дальше", "Next");
            svg.querySelector(".hp_hint").remove();
            castEffect(svg, name, score);
        };
        const timer = setTimeout(finish, seconds * 1000);
        svg.addEventListener("pointerdown", (e) => {
            if (score !== null) return;
            svg.setPointerCapture(e.pointerId);
            stroke = [timed(point(e))];
        });
        svg.addEventListener("pointermove", (e) => {
            if (!stroke || score !== null) return;
            // every position the mouse or finger passed, not only one per frame
            const moves = e.getCoalescedEvents?.();
            for (const move of moves?.length ? moves : [e]) stroke.push(timed(point(move)));
            pending ||= requestAnimationFrame(draw);
        });
        svg.addEventListener("pointerup", () => {
            if (!stroke || score !== null) return;
            if (stroke.length < 5) { stroke = null; return; } // an accidental tap, try again
            finish();
        });
        // if anything else replaces or closes the window, do not leave the reply waiting
        const watcher = new MutationObserver(() => {
            if (svg.isConnected) return;
            watcher.disconnect();
            clearTimeout(timer);
            resolve(score);
        });
        watcher.observe(document.body, { childList: true, subtree: true });
        modal.querySelector("#hp_spell_done").addEventListener("click", closeQuizModal);
    });
}

// How well another character's spell comes off. People at a school of magic mostly manage:
// about 8% misfire, 14% weak, 58% good, 20% brilliant.
function rollLuck() {
    const roll = Math.random();
    const [from, to] = roll < 0.08 ? [15, 44] : roll < 0.22 ? [45, 69] : roll < 0.8 ? [70, 89] : [90, 100];
    return from + Math.floor(Math.random() * (to - from + 1));
}

function setSpellPrompt() {
    if (!isEnabled()) return; // switched off: nothing goes into the prompt
    const data = getChatData();
    const lines = [];
    if (ensureSettings().spells !== false) {
        if (data.spell?.text) lines.push(data.spell.text);
        else if (data.spell) lines.push(L(`{{user}} колдует «${data.spell.name}», точность ${data.spell.score}%, ${spellGrade(data.spell.score)}. ${data.spell.mishap ?? ""} Опиши результат именно так, не называя цифр.`, `{{user}} casts "${T(data.spell.name)}", accuracy ${data.spell.score}%, ${spellGrade(data.spell.score)}. ${data.spell.mishap ?? ""} Describe exactly this result without naming numbers.`));
        data.luck ??= rollLuck();
        // canon characters cast as they do in the books; luck is only for everyone else
        const canon = L("Заклинания канонных персонажей соответствуют их навыкам по канону: сильные в колдовстве (например, Гермиона) колдуют уверенно и точно, слабые ошибаются так и там, где это в их характере. Отступление от канона возможно редко и только по понятной причине в сцене: помешали, отвлекли, сильное волнение, травма, чужая или сломанная палочка, чары не по возрасту. Взрослые опытные волшебники колдуют уверенно.",
            "Canon characters cast as well as they do in canon: gifted ones (Hermione, for example) cast confidently and precisely, weak ones slip where and how it suits them. Departures from canon are rare and need a clear reason in the scene: interference, distraction, strong emotion, injury, a borrowed or broken wand, magic beyond their years. Experienced adult wizards cast reliably.");
        const luck = L(`Только для неканонных учеников: если такой ученик колдует в этом ответе, его удача ${data.luck}%, ${spellGrade(data.luck)}.${data.luck < 45 ? " У него должна случиться неприятная осечка." : ""} Цифры в тексте не называй.`,
            `Only for students who are not canon characters: if one casts a spell in this reply, their luck is ${data.luck}%, ${spellGrade(data.luck)}.${data.luck < 45 ? " They must suffer an unpleasant misfire." : ""} Do not name numbers in the text.`);
        lines.push(canon, luck);
        lines.push(L("Покажи, как на результат заклинания реагируют окружающие (одноклассники, профессор, друзья) — смех, аплодисменты, подколка, неодобрение и т.п., — а не только голый итог самого заклинания.", "Show how those around react to the spell (classmates, the professor, friends): laughter, applause, teasing, disapproval and so on, not just the bare result."));
    }
    getContext().setExtensionPrompt("hp_spell", lines.join("\n"), 1, 1);
}

// SillyTavern waits for this before asking the model, so the result gets into the same request
async function onUserSpell(messageId) {
    if (!isEnabled()) return;
    const data = getChatData();
    if (data.spell?.pending) { // cast with the button just before writing
        delete data.spell.pending;
        setSpellPrompt();
        return;
    }
    data.spell = null;
    const spell = ensureSettings().spells !== false && findSpell(getContext().chat[messageId]?.mes);
    if (spell) {
        const score = await traceSpell(spell);
        if (score !== null) data.spell = { name: spell[0], score, mishap: mishap("spell", score) };
    } else if (ensureSettings().spells !== false) {
        const game = findGame(getContext().chat[messageId]?.mes);
        if (game) data.spell = await playGame(game);
    }
    setSpellPrompt();
}

// Before a reply is generated again: take its points back, so the prompt and the count start clean.
// A swipe keeps the message's marks, so they have to be removed for the new variant to be read.
function rollbackLastReply() {
    const chat = getContext().chat;
    const messageId = chat.length - 1;
    const message = chat[messageId];
    if (!message || message.is_user || messageId === 0) return;
    const data = getChatData();
    if (data.lastAuto?.id === messageId) revertAuto(data);
    data.awards = (data.awards || []).filter((a) => a.id < messageId);
    if (message.extra) {
        delete message.extra.house_points_processed;
        delete message.extra.hp_analyzed;
        delete message.extra[INFO_KEY];
    }
    savePoints();
}

function onGenerationStarted(type, params, dryRun) {
    if (!isEnabled()) return clearPrompts();
    if (dryRun) return;
    if (type === "swipe" || type === "regenerate") rollbackLastReply();
    // a continued or background generation is not a new reply, so the same luck stays
    if (type !== "continue" && type !== "quiet") getChatData().luck = rollLuck();
    setSpellPrompt();
    setInfoPrompt();
}

function onNpcSpell(messageId) {
    const message = getContext().chat[messageId];
    if (!isEnabled() || !message || message.is_user || messageId === 0 || ensureSettings().spells === false) return;
    const spell = findSpell(message.mes);
    const luck = getChatData().luck;
    if (spell && luck !== undefined) window.toastr?.info(`${luck}%, ${spellGrade(luck)}`, `${message.name}: ${T(spell[0])}`);
}

// ---------- Era and starting points ----------

// name, year of their first September at Hogwarts
const GENERATIONS = [["Золотая троица", 1991], ["Мародёры", 1971], ["Том Реддл", 1938]];

// Keyed by course (1-7), only offered when the era lines up with the golden trio's timeline
const CANON_EVENTS = {
    1: [
        "Тролль пробирается в замок на Хэллоуин и оказывается в женском туалете.",
        "Квиррелл необычно нервничает у коридора третьего этажа, где держат трёхголового пса.",
        "На первом же матче по квиддичу метлу ловца необъяснимо начинает трясти.",
    ],
    2: [
        "На стене коридора кровью написано предупреждение: Тайная комната открыта снова.",
        "Один из учеников найден окаменевшим рядом с лужей воды на полу.",
        "Летающий автомобиль врезается в Дракучую иву прямо посреди учебного дня.",
    ],
    3: [
        "По коридорам Хогвартса патрулируют дементоры: Сириус Блэк сбежал из Азкабана.",
        "Карта Мародёров ненадолго теряется и оказывается не в тех руках.",
        "Гиппогриф на уроке ухода за магическими существами внезапно бросается на ученика.",
    ],
    4: [
        "Кубок огня неожиданно выдаёт ещё одно имя участника Турнира Трёх Волшебников.",
        "Все готовятся к Святочному балу — пары разбирают нарасхват.",
        "Первое испытание турнира — драконы, и весь замок взбудоражен.",
    ],
    5: [
        "Новый профессор защиты от тёмных искусств вводит очередной драконовский указ.",
        "По школе расходится слух о тайной группе, готовящейся к практической защите.",
        "Инспекция Министерства магии проверяет уроки без предупреждения.",
    ],
    6: [
        "Новый профессор зельеварения достаётся учебник с пометками неизвестного Принца-полукровки.",
        "Кто-то замечает странное поведение одного из слизеринцев поздно ночью в коридорах.",
        "Исчезательный шкаф в Выручай-комнате внезапно оказывается в центре внимания.",
    ],
    7: [
        "Школа под куда более строгим контролем — обычные уроки идут не совсем как раньше.",
        "По замку ходят слухи о подпольном сопротивлении среди учеников.",
    ],
};

const NONCANON_EVENTS = [
    "Внезапная метель заваливает все выходы из замка — сегодня никто никуда не идёт.",
    "В гостиной кто-то находит спрятанную коробку сладостей из \"Зонко\".",
    "Привидение одного из факультетов устраивает импровизированный концерт в Большом зале.",
    "Пропавший питомец находится в самом неожиданном месте замка.",
    "Межфакультетский розыгрыш выходит из-под контроля прямо перед уроком.",
    "Портрет у входа в гостиную наотрез отказывается пускать всех — а пароль забыт.",
    "На доске объявлений висит анонимная записка с намёком на чей-то секрет.",
    "Неожиданная проверка знаний у всего курса сразу — профессор явно не в духе.",
    "Один из учеников срывает крупный приз на школьной лотерее — или проигрывает всё, что ставил.",
    "В совятню залетает чужая почтовая сова, и письма на миг путаются адресатами.",
    "Полтергейст Пивз объявляет день розыгрышей и методично портит всем настроение.",
    "Погодная магия замка даёт сбой — в Большом зале идёт снег прямо во время завтрака.",
];

// The canon pool only makes sense while the era lines up with the golden trio (1991-1998)
function canonEventsAvailable(data) {
    return !data.year || (data.year >= 1991 && data.year <= 1997);
}

function rollEvent(data) {
    const pool = canonEventsAvailable(data) ? CANON_EVENTS[data.course] : null;
    const useCanon = pool && pool.length && Math.random() < 0.5;
    const list = useCanon ? pool : NONCANON_EVENTS;
    return { text: list[Math.floor(Math.random() * list.length)], canon: useCanon };
}

function openEventRoll() {
    const data = getChatData();
    const roll = rollEvent(data);
    const modal = getModal();
    modal.innerHTML = `
        <div id="hp_quiz_box">
            <div id="hp_quiz_title">${roll.canon ? L("Ивент (канон)", "Event (canon)") : L("Ивент", "Event")}</div>
            <div id="hp_quiz_question">${esc(T(roll.text))}</div>
            <div class="hp_actions">
                <button id="hp_event_use">${L("Внести в сцену", "Add to the scene")}</button>
                <button id="hp_event_reroll">${L("Перебросить", "Reroll")}</button>
                <button id="hp_quiz_cancel">${L("Отмена", "Cancel")}</button>
            </div>
        </div>`;
    document.getElementById("hp_event_use").addEventListener("click", () => {
        const fresh = getChatData();
        fresh.pendingEvent = roll.text;
        fresh.pendingEventTurns = 1;
        savePoints();
        closeQuizModal();
    });
    document.getElementById("hp_event_reroll").addEventListener("click", openEventRoll);
    document.getElementById("hp_quiz_cancel").addEventListener("click", closeQuizModal);
}

function generationStatus(year, start) {
    const course = year - start + 1;
    if (isEn()) return course < 1 ? "not at Hogwarts yet" : course > 7 ? "already left Hogwarts" : `in year ${course}`;
    if (course < 1) return "ещё не поступили в Хогвартс";
    if (course > 7) return "уже окончили Хогвартс";
    return `учатся на ${course} курсе`;
}

function eraLines(year) {
    if (isEn()) {
        const en = GENERATIONS.map(([name, start]) => `${T(name)}: ${generationStatus(year, start)}`);
        if (year === 1997) en.push("This year Harry, Ron and Hermione did not return to Hogwarts");
        if (year >= currentSchoolYear()) en.push("This is the present day: Voldemort is long defeated and the Muggle world around is modern");
        return en;
    }
    const lines = GENERATIONS.map(([name, start]) => `${name}: ${generationStatus(year, start).replace(/(учатся|поступили|окончили)/, (w) => (name === "Том Реддл" ? { учатся: "учится", поступили: "поступил", окончили: "окончил" }[w] : w))}`);
    if (year === 1997) lines.push("В этом году Гарри, Рон и Гермиона не вернулись в Хогвартс");
    if (year >= currentSchoolYear()) lines.push("Это наши дни: Волдеморт давно побеждён, а у магглов вокруг современный мир");
    return lines;
}

// the school year that is running right now
function currentSchoolYear() {
    const today = new Date();
    return today.getMonth() >= 8 ? today.getFullYear() : today.getFullYear() - 1;
}

function openEraSelect() {
    const current = getChatData().year;
    const groups = GENERATIONS.map(([name, start]) => `<optgroup label="${T(name)}">
        ${[1, 2, 3, 4, 5, 6, 7].map((c) => `<option value="${start + c - 1}">${L(`${c} курс`, `Year ${c}`)} (${start + c - 1})</option>`).join("")}
        <option value="${start - 3}">${L("ещё не поступили", "not at school yet")} (${start - 3})</option>
        <option value="${start + 8}">${L("выпустились", "graduated")} (${start + 8})</option>
    </optgroup>`).join("");
    const modal = getModal();
    modal.innerHTML = `
        <div id="hp_quiz_box">
            <div id="hp_quiz_title">${L("Время действия", "Era")}</div>
            <label>${L("Кто и где сейчас", "Who is where now")}<select id="hp_era_preset"><option value="">${L("выбери момент", "pick a moment")}</option><option value="${currentSchoolYear()}">${L("Наши дни", "Present day")} (${currentSchoolYear()}/${currentSchoolYear() + 1})</option>${groups}</select></label>
            <label>${L("Учебный год начинается в сентябре", "The school year starts in September of")}<input id="hp_era_year" type="number" min="1890" max="2100" value="${current ?? ""}" placeholder="${L("например, 1996", "e.g. 1996")}" /></label>
            <div id="hp_quiz_question"></div>
            <div class="hp_actions">
                <button id="hp_era_save">${L("Сохранить", "Save")}</button>
                <button id="hp_era_none">${L("Не указывать", "Leave unset")}</button>
                <button id="hp_quiz_cancel">${L("Отмена", "Cancel")}</button>
            </div>
        </div>`;
    const input = document.getElementById("hp_era_year");
    const preview = () => {
        const year = parseInt(input.value, 10);
        document.getElementById("hp_quiz_question").innerHTML = year ? eraLines(year).join("<br>") : "";
    };
    preview();
    input.addEventListener("input", preview);
    document.getElementById("hp_era_preset").addEventListener("change", (e) => {
        input.value = e.target.value;
        preview();
    });
    const save = (year) => {
        const data = getChatData();
        data.year = year;
        // "same course as the trio" follows the chosen year
        if (data.courseMode === "trio") {
            const course = year ? year - 1990 : TRIO_COURSE;
            if (course >= 1 && course <= 7) data.course = course;
            else data.courseMode = "custom";
        }
        savePoints();
        closeQuizModal();
    };
    document.getElementById("hp_era_save").addEventListener("click", () => save(parseInt(input.value, 10) || null));
    document.getElementById("hp_era_none").addEventListener("click", () => save(null));
    document.getElementById("hp_quiz_cancel").addEventListener("click", closeQuizModal);
}

function setStartingPoints(random) {
    const data = getChatData();
    HOUSES.forEach((h) => { data.points[h] = random ? 5 * Math.floor(Math.random() * 31) : 0; });
    data.lastAuto = null;
    data.awards = [];
    savePoints();
}

function openPointsStart() {
    const modal = getModal();
    modal.innerHTML = `
        <div id="hp_quiz_box">
            <div id="hp_quiz_title">${L("С чего начнём год?", "How do we start the year?")}</div>
            <div id="hp_quiz_question">${L("Баллы факультетов в этом чате. Нынешние баллы будут заменены.", "House points in this chat. Current points will be replaced.")}</div>
            <div id="hp_quiz_options">
                <button class="hp_quiz_opt" id="hp_points_zero">${L("Начать с нуля", "Start from zero")}</button>
                <button class="hp_quiz_opt" id="hp_points_random">${L("Год уже идёт: раздать случайно", "The year is under way: deal at random")}</button>
            </div>
            <button id="hp_quiz_cancel">${L("Оставить как есть", "Keep as is")}</button>
        </div>`;
    document.getElementById("hp_points_zero").addEventListener("click", () => { setStartingPoints(false); closeQuizModal(); });
    document.getElementById("hp_points_random").addEventListener("click", () => { setStartingPoints(true); closeQuizModal(); });
    document.getElementById("hp_quiz_cancel").addEventListener("click", closeQuizModal);
}

// ---------- Class mini-games: potions and herbology ----------

const INGREDIENTS = { "Слизни": "🐌", "Иглы": "🪡", "Паслён": "🫐", "Жабья икра": "🐸", "Лунный камень": "💎", "Перья": "🪶", "Грибы": "🍄", "Крылья мыши": "🦇" };
const RECIPES = [
    ["Зелье от фурункулов", "фурункул", { "Слизни": 3, "Иглы": 2 }],
    ["Напиток живой смерти", "живой смерти", { "Паслён": 3, "Грибы": 2 }],
    ["Амортенция", "амортенц|приворотн", { "Лунный камень": 3, "Перья": 2 }],
    ["Оборотное зелье", "оборотн", { "Крылья мыши": 2, "Паслён": 2, "Слизни": 1 }],
    ["Умиротворяющий бальзам", "умиротвор|бальзам", { "Лунный камень": 2, "Жабья икра": 3 }],
];

// Common window for a game; setup gets the stage and a done(score) callback and returns a cleanup function
function burstFX(el, rawScore) {
    if (!el) return;
    const score = Math.max(0, Math.min(100, rawScore));
    const good = score >= 70;
    const great = score >= 90;
    const layer = document.createElement("div");
    layer.className = "hp_burst";
    const count = great ? 16 : good ? 10 : 7;
    for (let i = 0; i < count; i++) {
        const p = document.createElement("span");
        p.className = good ? "hp_spark" : "hp_smoke";
        p.style.setProperty("--a", `${Math.random() * 360}deg`);
        p.style.setProperty("--d", `${good ? 35 + Math.random() * 65 : 20 + Math.random() * 45}px`);
        p.style.setProperty("--t", `${good ? 0.6 + Math.random() * 0.5 : 0.45 + Math.random() * 0.35}s`);
        p.style.setProperty("--delay", `${Math.random() * 0.15}s`);
        layer.appendChild(p);
    }
    if (!good) {
        layer.classList.add("hp_burst_fail");
        el.classList.add("hp_shake");
        setTimeout(() => el.classList.remove("hp_shake"), 350);
    }
    el.appendChild(layer);
    setTimeout(() => layer.remove(), 1400);
}

function popFX(el, px, py, good) {
    if (!el) return;
    const layer = document.createElement("div");
    layer.className = "hp_pop";
    layer.style.left = `${px}px`;
    layer.style.top = `${py}px`;
    const count = good ? 5 : 4;
    for (let i = 0; i < count; i++) {
        const p = document.createElement("span");
        p.className = good ? "hp_spark" : "hp_smoke";
        p.style.setProperty("--a", `${Math.random() * 360}deg`);
        p.style.setProperty("--d", `${good ? 14 + Math.random() * 18 : 10 + Math.random() * 14}px`);
        p.style.setProperty("--t", `${0.35 + Math.random() * 0.25}s`);
        layer.appendChild(p);
    }
    el.appendChild(layer);
    setTimeout(() => layer.remove(), 650);
}

function explodeFX(el) {
    if (!el) return;
    el.classList.add("hp_shake_big");
    setTimeout(() => el.classList.remove("hp_shake_big"), 450);
    const flash = document.createElement("div");
    flash.className = "hp_explode_flash";
    el.appendChild(flash);
    setTimeout(() => flash.remove(), 350);
    const layer = document.createElement("div");
    layer.className = "hp_burst";
    for (let i = 0; i < 20; i++) {
        const p = document.createElement("span");
        p.className = "hp_fire";
        p.style.setProperty("--a", `${Math.random() * 360}deg`);
        p.style.setProperty("--d", `${50 + Math.random() * 90}px`);
        p.style.setProperty("--t", `${0.5 + Math.random() * 0.5}s`);
        p.style.setProperty("--delay", `${Math.random() * 0.1}s`);
        layer.appendChild(p);
    }
    el.appendChild(layer);
    setTimeout(() => layer.remove(), 1200);
}

function openGame(title, hint, seconds, setup) {
    return new Promise((resolve) => {
        const modal = getModal();
        modal.innerHTML = `
            <div id="hp_quiz_box">
                <div id="hp_quiz_title">${T(title)}</div>
                <div id="hp_quiz_question">${hint}</div>
                <div class="hp_timer"><i></i></div>
                <div class="hp_stage"></div>
                <div id="hp_quiz_reveal"></div>
                <div class="hp_actions"><button id="hp_spell_done">${L("Пропустить", "Skip")}</button></div>
            </div>`;
        const stage = modal.querySelector(".hp_stage");
        const bar = modal.querySelector(".hp_timer i");
        bar.style.animationDuration = `${seconds}s`;
        let score = null;
        let stop = () => {};
        const done = (value) => {
            if (score !== null) return;
            score = Math.max(0, Math.min(100, Math.round(value)));
            stop();
            bar.style.animationPlayState = "paused";
            modal.querySelector("#hp_quiz_reveal").textContent = `${score}%, ${gameGrade(score)}`;
            modal.querySelector("#hp_spell_done").textContent = L("Дальше", "Next");
        };
        stop = setup(stage, done);
        const watcher = new MutationObserver(() => {
            if (stage.isConnected) return;
            watcher.disconnect();
            stop();
            resolve(score);
        });
        watcher.observe(document.body, { childList: true, subtree: true });
        modal.querySelector("#hp_spell_done").addEventListener("click", closeQuizModal);
    });
}

function gameGrade(score) {
    if (score >= 90) return T("превосходно");
    if (score >= 70) return T("хорошо");
    if (score >= 45) return T("посредственно, с изъяном");
    return T("провал");
}

function potionGame([name, , need]) {
    const got = Object.fromEntries(Object.keys(need).map((k) => [k, 0]));
    const total = Object.values(need).reduce((a, b) => a + b, 0);
    return openGame(name, L("Двигай котёл и лови только то, что в рецепте: чем больше ошибок, тем хуже (и опаснее) зелье. Потом нужно будет удержать нужный огонь.", "Move the cauldron and catch only what the recipe needs: more mistakes make the brew worse (and riskier). Then you'll need to hold the right heat."), 24, (stage, done) => {
        stage.innerHTML = `<div class="hp_recipe"></div><div class="hp_field"><div class="hp_cauldron hp_img_pot"></div><div class="hp_cauldron hp_front_pot hp_img_pot"></div></div>`;
        const field = stage.querySelector(".hp_field");
        const pots = stage.querySelectorAll(".hp_cauldron"); // back and front, items fall between them
        const liquid = document.createElement("div");
        liquid.className = "hp_liquid";
        for (let i = 0; i < 14; i++) {
            const b = document.createElement("i");
            b.style.left = `${8 + Math.random() * 80}%`;
            b.style.width = b.style.height = `${4 + Math.random() * 8}px`;
            b.style.animationDuration = `${0.7 + Math.random()}s`;
            b.style.animationDelay = `${-Math.random() * 1.7}s`;
            liquid.appendChild(b);
        }
        pots[0].appendChild(liquid); // behind the front wall, under the falling items
        const list = () => {
            stage.querySelector(".hp_recipe").textContent = Object.entries(need).map(([k, n]) => `${INGREDIENTS[k]} ${T(k)} ${got[k]}/${n}`).join("   ");
        };
        list();
        let box = field.getBoundingClientRect();
        const W = field.clientWidth, H = field.clientHeight;
        const place = (el, px, py) => { el.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, ${py ? "-50%" : "0"})`; };
        pots.forEach((pot) => place(pot, W / 2, 0));
        let x = 0.5, targetX = 0.5, items = [], mistakes = 0, frame = 0, last = performance.now(), spawn = 0;
        const started = last;
        // the pointer sets a target, not the position itself — the cauldron glides
        // toward it every frame instead of snapping on every pointermove sample
        const move = (e) => {
            if (e.type === "pointerdown") box = field.getBoundingClientRect();
            targetX = Math.max(0.1, Math.min(0.9, (e.clientX - box.left) / box.width));
        };
        field.addEventListener("pointermove", move);
        field.addEventListener("pointerdown", move);
        const explode = () => {
            cancelAnimationFrame(frame);
            explodeFX(field);
            done(Math.max(0, 15 - mistakes * 2));
        };
        const proceedToHeat = () => {
            cancelAnimationFrame(frame);
            const ingredientScore = ((total - Object.entries(need).reduce((a, [k, n]) => a + n - got[k], 0)) / total) * 100 - mistakes * 12;
            startHeatPhase(stage, field, Math.max(0, ingredientScore), done);
        };
        const tick = (now) => {
            const dt = Math.min(0.1, (now - last) / 1000); // slow devices skip frames, not speed
            last = now;
            x += (targetX - x) * Math.min(1, dt * 12);
            pots.forEach((pot) => place(pot, x * W, 0));
            spawn -= dt;
            if (spawn <= 0) {
                spawn = 0.42;
                // missing ingredients fall more often than junk
                const wanted = Object.keys(need).filter((k) => got[k] < need[k]);
                const pool = Math.random() < 0.55 ? wanted : Object.keys(INGREDIENTS);
                const kind = pool[Math.floor(Math.random() * pool.length)];
                const el = document.createElement("span");
                el.className = "hp_item";
                el.textContent = INGREDIENTS[kind];
                const item = { kind, el, x: 0.1 + Math.random() * 0.8, y: 0 };
                place(el, item.x * W, -40);
                field.appendChild(el);
                items.push(item);
            }
            let boom = false;
            items = items.filter((item) => {
                const before = item.y;
                item.y += dt * 0.5;
                place(item.el, item.x * W, item.y * H || 1);
                if (!item.caught && before < 0.72 && item.y >= 0.72 && Math.abs(item.x - x) < 0.13) {
                    const px = item.x * W, py = item.y * H;
                    if (item.kind in need && got[item.kind] < need[item.kind]) {
                        got[item.kind]++;
                        popFX(field, px, py, true);
                        sound("bubble");
                        sound(INGREDIENT_SOUNDS[item.kind] || "plop");
                    } else {
                        mistakes++;
                        popFX(field, px, py, false);
                        sound("wrong");
                        field.classList.add("hp_murky");
                        field.style.setProperty("--murk", String(Math.min(1, mistakes * 0.22)));
                        // every wrong ingredient makes the brew more volatile — a bad one can end it outright
                        if (Math.random() < Math.min(0.6, mistakes * 0.15)) boom = true;
                    }
                    list();
                    item.caught = true;
                    item.offset = Math.max(-0.05, Math.min(0.05, item.x - x));
                }
                if (item.caught) { // sinks behind the front wall, following the cauldron
                    place(item.el, (x + item.offset) * W, item.y * H);
                    if (item.y < 0.88) return true;
                    item.el.remove();
                    return false;
                }
                if (item.y > 0.95) item.el.remove();
                return item.y <= 0.95;
            });
            if (boom) {
                sound("boom");
                return explode();
            }
            // the brew gurgles while it waits, and now and then somebody croaks
            if (Math.random() < dt * 2.2) sound("bubble");
            if (Math.random() < dt * 0.22) sound("croak");
            if (Object.keys(need).every((k) => got[k] >= need[k]) || now - started > 12000) return proceedToHeat();
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    });
}

function spawnWisp(container, kind) {
    if (!container) return;
    const el = document.createElement("span");
    el.className = `hp_smoke_wisp hp_wisp_${kind}`;
    el.style.setProperty("--t", `${1.3 + Math.random() * 0.6}s`);
    el.style.setProperty("--dx", `${(Math.random() - 0.5) * 44}px`);
    el.style.left = `${(Math.random() - 0.5) * 18}px`;
    container.appendChild(el);
    setTimeout(() => el.remove(), 2100);
}

// ---------- Sounds, synthesised on the spot: no audio files ----------

let audioContext = null;
let noiseBuffer = null;

function audio() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (ensureSettings().sound === false || !Context) return null;
    audioContext ??= new Context();
    if (audioContext.state === "suspended") audioContext.resume();
    return audioContext;
}

// one short note; "to" makes the pitch slide
function tone(ac, { freq, to = freq, at = 0, length = 0.2, volume = 0.1, type = "sine" }) {
    const start = ac.currentTime + at;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + length);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.02, length / 4));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain).connect(ac.destination);
    osc.start(start);
    osc.stop(start + length + 0.02);
}

// filtered hiss: crackling wood, a puff of smoke, the whoosh of a spell
function hiss(ac, { at = 0, length = 0.2, volume = 0.1, filter = "bandpass", freq = 1200, to = freq }) {
    if (!noiseBuffer) {
        noiseBuffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
        const samples = noiseBuffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const start = ac.currentTime + at;
    const source = ac.createBufferSource();
    const band = ac.createBiquadFilter();
    const gain = ac.createGain();
    source.buffer = noiseBuffer;
    band.type = filter;
    band.frequency.setValueAtTime(freq, start);
    band.frequency.exponentialRampToValueAtTime(to, start + length);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + length * 0.15);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(band).connect(gain).connect(ac.destination);
    source.start(start, Math.random(), length + 0.02);
}

// a Mandrake's voice: two rough tones with a trembling pitch, like a furious baby
function wail(ac, { freq, length, volume, at = 0, shake = 11 }) {
    const start = ac.currentTime + at;
    const band = ac.createBiquadFilter();
    const gain = ac.createGain();
    const wobble = ac.createOscillator();
    const depth = ac.createGain();
    band.type = "bandpass";
    band.frequency.value = freq * 2.2;
    band.Q.value = 1.3;
    wobble.frequency.value = shake;
    depth.gain.value = freq * 0.09;
    wobble.connect(depth);
    for (const detune of [1, 1.013]) {
        const osc = ac.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq * detune * 0.75, start);
        osc.frequency.linearRampToValueAtTime(freq * detune, start + length * 0.25);
        osc.frequency.linearRampToValueAtTime(freq * detune * 0.7, start + length);
        depth.connect(osc.frequency);
        osc.connect(band);
        osc.start(start);
        osc.stop(start + length + 0.02);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.04);
    gain.gain.setValueAtTime(volume, start + length * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    band.connect(gain).connect(ac.destination);
    wobble.start(start);
    wobble.stop(start + length + 0.02);
}

// Rising music for the Unforgivable Curses. It runs while the window is open:
// a low dissonant drone, a heartbeat that speeds up, and a voice of its own for each curse.
// read() tells how far the casting has gone (0..1), whether time froze, and whether it is over.
function dreadMusic(name, read) {
    const ac = audio();
    if (!ac) return;
    const theme = {
        "Авада Кедавра": { notes: [55, 58.3, 77.8], wave: "sawtooth", high: 622, shake: 0.4 },
        "Круцио": { notes: [65.4, 69.3, 92.5], wave: "sawtooth", high: 988, shake: 11 },
        "Империо": { notes: [73.4, 110.5, 146.8], wave: "triangle", high: 440, shake: 1.6 },
    }[name];
    if (!theme) return;

    const master = ac.createGain();
    master.gain.value = 0.0001;
    master.connect(ac.destination);
    const filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 180;
    filter.connect(master);
    const running = [];
    const voice = (freq, type, volume, to) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.value = volume;
        osc.connect(gain).connect(to);
        osc.start();
        running.push(osc);
        return { osc, gain };
    };
    theme.notes.forEach((freq) => voice(freq, theme.wave, 0.33, filter));
    // the high voice trembles: slow and mournful, jagged, or swaying like a trance
    const high = voice(theme.high, "sine", 0, master);
    const wobble = voice(theme.shake, "sine", theme.high * 0.03, high.osc.frequency);

    let beat = 0;
    const finish = () => {
        clearInterval(clock);
        master.gain.cancelScheduledValues(ac.currentTime);
        master.gain.setTargetAtTime(0.0001, ac.currentTime, 0.08);
        running.forEach((osc) => osc.stop(ac.currentTime + 0.6));
    };
    const clock = setInterval(() => {
        const { level, frozen, over } = read();
        if (over) return finish();
        const now = ac.currentTime;
        master.gain.setTargetAtTime(frozen ? 0.0001 : 0.07 + 0.17 * level, now, frozen ? 0.01 : 0.15);
        filter.frequency.setTargetAtTime(180 + 1300 * level * level, now, 0.2);
        high.gain.gain.setTargetAtTime(0.02 + 0.16 * level * level, now, 0.2);
        high.osc.frequency.setTargetAtTime(theme.high * (1 + 0.5 * level), now, 0.3);
        wobble.gain.gain.setTargetAtTime(theme.high * (0.02 + 0.05 * level), now, 0.2);
        // the heartbeat: two thuds, closer together as the dark thickens
        beat -= 0.1;
        if (beat <= 0 && !frozen) {
            beat = 1.05 - 0.65 * level;
            tone(ac, { freq: 75, to: 38, length: 0.18, volume: 0.18 + 0.14 * level });
            tone(ac, { freq: 65, to: 34, at: 0.19, length: 0.16, volume: 0.12 + 0.1 * level });
        }
    }, 100);
}

function sound(kind, score = 0) {
    const ac = audio();
    if (!ac) return;
    const rnd = (a, b) => a + Math.random() * (b - a);
    if (kind === "bubble") {
        const freq = rnd(130, 340);
        tone(ac, { freq, to: freq * rnd(1.8, 2.8), length: rnd(0.05, 0.12), volume: rnd(0.05, 0.12) });
    } else if (kind === "crackle") {
        hiss(ac, { length: rnd(0.015, 0.05), volume: rnd(0.03, 0.09), freq: rnd(1500, 4500) });
    } else if (kind === "sparkle") {
        tone(ac, { freq: rnd(1400, 2600), length: 0.35, volume: 0.025 });
    } else if (kind === "curse") {
        hiss(ac, { length: 0.9, volume: 0.2, filter: "lowpass", freq: 5000, to: 90 });
        [98, 103.8, 146.8].forEach((freq) => tone(ac, { freq, to: freq * 0.5, length: 1.3, volume: 0.1, type: "sawtooth" }));
        tone(ac, { freq: 1600, to: 200, length: 0.5, volume: 0.06, type: "square" });
    } else if (kind === "soil") {
        hiss(ac, { length: rnd(0.08, 0.16), volume: rnd(0.07, 0.12), filter: "lowpass", freq: rnd(700, 1400), to: 250 });
    } else if (kind === "whimper") {
        wail(ac, { freq: rnd(330, 430), length: 0.35, volume: 0.07, shake: 7 });
    } else if (kind === "scream") {
        wail(ac, { freq: rnd(720, 900), length: 0.45, volume: 0.16 });
    } else if (kind === "shriek") {
        wail(ac, { freq: 980, length: 1.4, volume: 0.17, shake: 16 });
        wail(ac, { freq: 1370, length: 1.2, volume: 0.09, at: 0.05, shake: 19 });
    } else if (kind === "coo") {
        wail(ac, { freq: 300, length: 0.3, volume: 0.06, shake: 5 });
        wail(ac, { freq: 420, length: 0.45, volume: 0.06, at: 0.3, shake: 5 });
    } else if (kind === "croak") {
        // "kva": a few very fast rough pulses, the second croak a little higher
        for (const [from, pitch] of [[0, 1], [0.24, 1.18]]) {
            for (let i = 0; i < 6; i++) tone(ac, { freq: 190 * pitch, to: 120 * pitch, at: from + i * 0.022, length: 0.03, volume: 0.09, type: "square" });
        }
    } else if (kind === "squeak") {
        tone(ac, { freq: 2600, to: 3900, length: 0.07, volume: 0.05 });
        tone(ac, { freq: 3300, to: 2500, at: 0.09, length: 0.08, volume: 0.04 });
    } else if (kind === "squelch") {
        hiss(ac, { length: 0.18, volume: 0.14, filter: "lowpass", freq: 900, to: 180 });
        tone(ac, { freq: 260, to: 90, length: 0.16, volume: 0.09 });
    } else if (kind === "plop") {
        tone(ac, { freq: 520, to: 130, length: 0.13, volume: 0.13 });
        tone(ac, { freq: 180, to: 520, at: 0.11, length: 0.09, volume: 0.08 });
    } else if (kind === "chime") {
        [1175, 1568, 2349].forEach((freq, i) => tone(ac, { freq, at: i * 0.06, length: 0.5, volume: 0.045, type: "triangle" }));
    } else if (kind === "whoosh") {
        hiss(ac, { length: 0.28, volume: 0.09, freq: 600, to: 2800 });
    } else if (kind === "tick") {
        tone(ac, { freq: 1900, to: 1300, length: 0.04, volume: 0.07, type: "triangle" });
        hiss(ac, { length: 0.03, volume: 0.05, freq: 5000 });
    } else if (kind === "sizzle") {
        hiss(ac, { length: 0.5, volume: 0.07, filter: "highpass", freq: 3500, to: 6000 });
    } else if (kind === "wrong") {
        tone(ac, { freq: 170, to: 70, length: 0.3, volume: 0.13, type: "sawtooth" });
        hiss(ac, { length: 0.35, volume: 0.07, filter: "lowpass", freq: 700, to: 150 });
    } else if (kind === "boom") {
        hiss(ac, { length: 0.9, volume: 0.35, filter: "lowpass", freq: 2500, to: 60 });
        tone(ac, { freq: 110, to: 30, length: 0.7, volume: 0.25 });
    } else if (score >= 45) {
        // magic: a rising whoosh and a run of bells, fuller the better the cast
        hiss(ac, { length: 0.6, volume: 0.07, freq: 500, to: 4000 });
        const notes = score >= 90 ? [523, 659, 784, 1047, 1319, 1568] : score >= 70 ? [523, 659, 784, 1047] : [523, 622];
        notes.forEach((freq, i) => {
            tone(ac, { freq, at: 0.1 + i * 0.09, length: 0.9, volume: 0.07, type: "triangle" });
            tone(ac, { freq: freq * 2.01, at: 0.1 + i * 0.09, length: 0.5, volume: 0.02 });
        });
    } else {
        hiss(ac, { length: 0.7, volume: 0.16, filter: "lowpass", freq: 1800, to: 120 });
        tone(ac, { freq: 220, to: 55, length: 0.55, volume: 0.12, type: "sawtooth" });
    }
}

// each ingredient lands with a voice of its own
const INGREDIENT_SOUNDS = {
    "Жабья икра": "croak",
    "Крылья мыши": "squeak",
    "Слизни": "squelch",
    "Грибы": "plop",
    "Лунный камень": "chime",
    "Перья": "whoosh",
    "Иглы": "tick",
    "Паслён": "sizzle",
};

// One canvas over the cauldron: a single fire licking its belly, embers, and magic above the mouth.
// Flame particles are added together ("lighter"), so they melt into one body of fire.
function heatMagic(canvas, state) {
    const W = 220, H = 250;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = W * ratio;
    canvas.height = H * ratio;
    const g = canvas.getContext("2d");
    g.scale(ratio, ratio);

    const sprite = (inner, outer) => {
        const c = document.createElement("canvas");
        c.width = c.height = 64;
        const x = c.getContext("2d");
        const grad = x.createRadialGradient(32, 32, 0, 32, 32, 32);
        grad.addColorStop(0, inner);
        grad.addColorStop(0.45, outer);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        x.fillStyle = grad;
        x.fillRect(0, 0, 64, 64);
        return c;
    };
    const red = sprite("rgba(255,120,30,.85)", "rgba(215,45,5,.45)");
    const gold = sprite("rgba(255,215,110,.9)", "rgba(255,135,20,.5)");
    const white = sprite("rgba(255,240,190,.8)", "rgba(255,180,50,.4)");
    const colors = ["#c9a6ff", "#7affe0", "#ffe27a", "#ff9ae8", "#9fd0ff"];
    const pick = () => colors[Math.floor(Math.random() * colors.length)];
    const rnd = (a, b) => a + Math.random() * (b - a);

    let flames = [], embers = [], motes = [], bubbles = [], stars = [], rings = [];
    let power = 0.45, last = performance.now(), owed = 0, ended = false, time = 0;

    const star = (x, y, r, color, alpha) => {
        g.globalAlpha = alpha;
        g.fillStyle = color;
        g.shadowColor = color;
        g.shadowBlur = 10;
        g.beginPath();
        for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4;
            const d = i % 2 ? r * 0.3 : r;
            g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
        }
        g.fill();
        g.shadowBlur = 0;
    };

    const frame = (now) => {
        if (!canvas.isConnected) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        time += dt;
        const { heating, good, burning, result } = state();
        power += ((heating ? 1 : 0.5) - power) * Math.min(1, dt * 6);

        // the cauldron gurgles harder and the wood cracks more as the fire grows
        if (!ended && Math.random() < dt * (3 + 13 * power)) sound("bubble");
        if (!ended && Math.random() < dt * (2 + 9 * power)) sound("crackle");
        if (!ended && good && Math.random() < dt * 5) sound("sparkle");

        // the finish: a bloom of stars for a good brew, a dull puff for a spoiled one
        if (result !== null && !ended) {
            ended = true;
            sound("cast", result);
            const fine = result >= 70;
            rings.push({ r: 12, life: 1, color: fine ? "#ffe27a" : "#6b625c" });
            for (let i = 0; i < (result >= 90 ? 70 : fine ? 45 : 16); i++) {
                const a = rnd(0, Math.PI * 2), v = rnd(30, fine ? 150 : 60);
                stars.push({ x: 110, y: 112, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, r: rnd(3, 8), life: rnd(0.7, 1.5), color: fine ? pick() : "#5a524d" });
            }
        }

        // fire: born along a wide base, pulled towards the middle as it rises, tallest in the centre
        owed += dt * (130 + 130 * power);
        while (owed >= 1) {
            owed--;
            const off = (Math.random() + Math.random() + Math.random()) / 1.5 - 1; // -1..1, dense in the middle
            const tall = 1 - Math.abs(off) * 0.6;
            flames.push({ x: 110 + off * 56, y: 232 + rnd(-3, 4), vx: -off * 34, vy: -rnd(70, 118) * (0.55 + power) * tall, size: rnd(20, 32) * (0.75 + power * 0.35), age: 0, max: rnd(0.35, 0.6) * (0.8 + power * 0.25) });
        }
        if (Math.random() < dt * (5 + 18 * power)) embers.push({ x: 110 + rnd(-48, 48), y: 224, vy: -rnd(40, 100), phase: rnd(0, 6), life: rnd(0.7, 1.6) });
        if (Math.random() < dt * (good ? 16 : 3)) motes.push({ a: rnd(0, 6.3), r: rnd(20, 62), y: 112, vy: -rnd(16, 40), spin: rnd(1.5, 3.5), size: rnd(2.5, 6), life: 1.6, color: good ? pick() : "#b9b2d8" });
        if (Math.random() < dt * (3 + 14 * power)) bubbles.push({ x: 110 + rnd(-40, 40), y: 107 + rnd(-4, 6), r: 1, max: rnd(3, 7), life: 0.8 });

        g.clearRect(0, 0, W, H);
        g.globalCompositeOperation = "lighter";

        // light thrown on the floor and on the brew
        const glow = (x, y, rx, ry, color, alpha) => {
            g.save();
            g.translate(x, y);
            g.scale(1, ry / rx);
            const grad = g.createRadialGradient(0, 0, 0, 0, 0, rx);
            grad.addColorStop(0, color);
            grad.addColorStop(1, "rgba(0,0,0,0)");
            g.globalAlpha = alpha;
            g.fillStyle = grad;
            g.fillRect(-rx, -rx, rx * 2, rx * 2);
            g.restore();
        };
        glow(110, 234, 105, 26, "rgb(255,110,20)", 0.35 + 0.3 * power + 0.05 * Math.sin(time * 17));
        const brew = burning ? "rgb(255,70,30)" : good ? `hsl(${(time * 90) % 360}, 90%, 65%)` : "rgb(110,190,150)";
        glow(110, 108, 56, 17, brew, good ? 0.9 : 0.5);
        if (good) glow(110, 80, 70, 70, brew, 0.22);

        flames = flames.filter((p) => (p.age += dt) < p.max);
        for (const p of flames) {
            p.x += (p.vx + Math.sin(time * 9 + p.y * 0.09) * 16) * dt;
            p.y += p.vy * dt;
            const k = p.age / p.max;
            const size = p.size * (1 - k * 0.75);
            g.globalAlpha = Math.min(1, k * 6) * (1 - k) * 0.48;
            g.drawImage(k < 0.14 ? white : k < 0.45 ? gold : red, p.x - size / 2, p.y - size * 0.75, size, size * 1.5);
        }

        embers = embers.filter((e) => (e.life -= dt) > 0);
        for (const e of embers) {
            e.y += e.vy * dt;
            e.x += Math.sin(time * 4 + e.phase) * 22 * dt;
            g.globalAlpha = Math.min(1, e.life);
            g.fillStyle = "#ffd27a";
            g.fillRect(e.x, e.y, 2, 2);
        }

        motes = motes.filter((m) => (m.life -= dt) > 0);
        for (const m of motes) {
            m.a += m.spin * dt;
            m.y += m.vy * dt;
            star(110 + Math.cos(m.a) * m.r, m.y + Math.sin(m.a) * 9, m.size, m.color, Math.min(1, m.life) * 0.95);
        }

        bubbles = bubbles.filter((b) => (b.life -= dt) > 0);
        for (const b of bubbles) {
            b.r = Math.min(b.max, b.r + dt * 9);
            b.y -= dt * 7;
            g.globalAlpha = b.life;
            g.strokeStyle = brew;
            g.lineWidth = 1.4;
            g.beginPath();
            g.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            g.stroke();
        }

        rings = rings.filter((r) => (r.life -= dt * 1.2) > 0);
        for (const r of rings) {
            r.r += dt * 130;
            g.globalAlpha = r.life;
            g.strokeStyle = r.color;
            g.lineWidth = 4 * r.life;
            g.beginPath();
            g.ellipse(110, 112, r.r, r.r * 0.6, 0, 0, Math.PI * 2);
            g.stroke();
        }
        stars = stars.filter((p) => (p.life -= dt) > 0);
        for (const p of stars) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 70 * dt;
            star(p.x, p.y, p.r, p.color, Math.min(1, p.life));
        }

        g.globalAlpha = 1;
        g.globalCompositeOperation = "source-over";
        requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
}

function startHeatPhase(stage, field, ingredientScore, done) {
    const baseMid = 63 + Math.random() * 8;
    const baseWidth = 18;
    let mid = baseMid, width = baseWidth;
    let low = mid - width / 2, high = mid + width / 2;
    const needZone = 4; // seconds that must be spent in the target band
    const maxTime = 12;
    // the fire misbehaves: it leaps up, the band shrinks or starts to wander
    let quirk = null, quirkLeft = 0, quirkTime = 0, calm = 1.1, lastQuirk = "";
    let temp = 25 + Math.random() * 10;
    let inZone = 0, heating = false, frame = 0, last = performance.now(), smokeTimer = 0;
    const started = last;
    stage.innerHTML = `
        <div class="hp_recipe">${L("Держи огонь в нужной полосе, пока зелье не возьмётся.", "Keep the fire in the marked band until the brew sets.")}</div>
        <div class="hp_heat_stage">
            <div class="hp_heat_cauldron">
                <div class="hp_heat_smoke"></div>
                <div class="hp_cauldron hp_img_pot"></div>
                <canvas class="hp_magic_fx"></canvas>
            </div>
            <div class="hp_heat_side">
                <div class="hp_heat"><div class="hp_heat_zone" style="bottom:${low}%; height:${high - low}%"></div><div class="hp_heat_fill"></div></div>
                <div class="hp_heat_warn" aria-live="polite"></div>
                <button type="button" class="hp_flame">🔥</button>
            </div>
        </div>`;
    const fillEl = stage.querySelector(".hp_heat_fill");
    const flame = stage.querySelector(".hp_flame");
    const smokeEl = stage.querySelector(".hp_heat_smoke");
    const zoneEl = stage.querySelector(".hp_heat_zone");
    const gauge = stage.querySelector(".hp_heat");
    const warnEl = stage.querySelector(".hp_heat_warn");
    let result = null;

    const startQuirk = () => {
        const kinds = ["surge", "narrow", "drift"].filter((k) => k !== lastQuirk);
        quirk = lastQuirk = kinds[Math.floor(Math.random() * kinds.length)];
        quirkTime = 0;
        quirkLeft = { surge: 0.8, narrow: 2, drift: 2.4 }[quirk];
        warnEl.textContent = {
            surge: L("Огонь вспыхнул!", "The fire flares!"),
            narrow: L("Зелье капризничает!", "The brew turns fussy!"),
            drift: L("Жар гуляет!", "The heat wanders!"),
        }[quirk];
        gauge.classList.add(`hp_quirk_${quirk}`);
        if (quirk === "surge") {
            temp = Math.min(100, temp + 22 + Math.random() * 10);
            burstFX(gauge, 75);
            sound("whoosh");
        } else sound("sizzle");
    };
    const stopQuirk = () => {
        gauge.classList.remove(`hp_quirk_${quirk}`);
        warnEl.textContent = "";
        quirk = null;
        calm = 0.6 + Math.random() * 0.7;
    };
    const moveZone = (dt) => {
        if (quirk) {
            quirkTime += dt;
            quirkLeft -= dt;
            if (quirkLeft <= 0) stopQuirk();
        } else if ((calm -= dt) <= 0) startQuirk();
        const wantMid = quirk === "drift" ? baseMid - 6 + Math.sin(quirkTime * 3.2) * 20 : baseMid;
        const wantWidth = quirk === "narrow" ? 9 : baseWidth;
        const ease = Math.min(1, dt * 7);
        mid += (wantMid - mid) * ease;
        width += (wantWidth - width) * ease;
        low = mid - width / 2;
        high = mid + width / 2;
        zoneEl.style.bottom = `${low}%`;
        zoneEl.style.height = `${width}%`;
    };
    heatMagic(stage.querySelector(".hp_magic_fx"), () => ({
        heating: heating && result === null,
        good: result === null ? temp >= low && temp <= high : result >= 70,
        burning: temp > high,
        result,
    }));
    const press = (on) => () => { heating = on; flame.classList.toggle("hp_flame_on", on); };
    const on = press(true), off = press(false);
    flame.addEventListener("pointerdown", on);
    flame.addEventListener("pointerup", off);
    flame.addEventListener("pointerleave", off);
    flame.addEventListener("pointercancel", off);
    const finishHeat = () => {
        cancelAnimationFrame(frame);
        if (quirk) stopQuirk();
        const heatScore = Math.min(100, (inZone / needZone) * 100);
        const total = ingredientScore * 0.6 + heatScore * 0.4;
        result = total;
        burstFX(field.isConnected ? field : stage, total);
        done(total);
    };
    const tick = (now) => {
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        temp = Math.max(0, Math.min(100, temp + (heating ? 40 : -24) * dt));
        moveZone(dt);
        const good = temp >= low && temp <= high;
        const burning = temp > high;
        if (good) inZone += dt;
        fillEl.style.height = `${temp}%`;
        fillEl.classList.toggle("hp_heat_good", good);
        // smoke tells the story even without looking at the gauge: pale steam while
        // it's still cold, colour-shifting "magic" smoke in the right zone, black
        // soot if it's scorching
        smokeTimer -= dt;
        if (smokeTimer <= 0) {
            smokeTimer = burning ? 0.18 : 0.32;
            spawnWisp(smokeEl, good ? "magic" : burning ? "black" : "steam");
        }
        if (inZone >= needZone || (now - started) / 1000 >= maxTime) return finishHeat();
        frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
}

function mandrakeGame() {
    return openGame(L("Мандрагора", "Mandrake"), L("Зажми листья и тяни вверх ровно. Дёрнешь резко, она заорёт. На всё 6 секунд.", "Hold the leaves and pull up steadily. Yank and it screams. You have 6 seconds."), 6, (stage, done) => {
        stage.innerHTML = `
            <div class="hp_meter"><i></i></div>
            <div class="hp_bed"><div class="hp_tray hp_img_tray"></div><div class="hp_plant hp_img_calm"></div><div class="hp_tray hp_front hp_img_tray"></div></div>`;
        const bed = stage.querySelector(".hp_bed");
        const plant = stage.querySelector(".hp_plant");
        const meter = stage.querySelector(".hp_meter i");
        let pulled = 0, noise = 0, held = null, over = false, rustled = 0, cried = 0;
        const finishWith = (value) => {
            if (over) return;
            over = true;
            if (noise >= 100) sound("shriek");
            else if (value >= 45) {
                sound("plop");
                sound("coo");
            } else sound("scream");
            burstFX(bed, value);
            done(value);
        };
        const rim = bed.clientWidth * (251 / 760) * 0.72; // height of the planter's front wall
        plant.style.bottom = `${rim - 130}px`;
        plant.style.clipPath = "inset(0 0 128px 0)";
        const show = () => {
            plant.style.transform = `translateY(${-pulled}px)`;
            meter.style.width = `${Math.min(100, noise)}%`;
            plant.style.clipPath = `inset(0 0 ${Math.max(0, 128 - pulled)}px 0)`;
            plant.classList.toggle("hp_angry", noise > 50);
            plant.classList.toggle("hp_img_scream", noise > 50);
            plant.classList.toggle("hp_img_calm", noise <= 50);
        };
        bed.addEventListener("pointerdown", (e) => {
            bed.setPointerCapture(e.pointerId);
            held = { y: e.clientY, time: performance.now() };
            if (!over) sound("soil");
        });
        bed.addEventListener("pointermove", (e) => {
            if (!held) return;
            const now = performance.now();
            if (now - held.time < 60) return;
            const up = held.y - e.clientY;
            const speed = (up / (now - held.time)) * 1000; // px per second
            held = { y: e.clientY, time: now };
            if (up <= 0) return;
            if (speed > 70) noise += (speed - 70) * 0.12;
            pulled = Math.min(140, pulled + up);
            if (!over && now - rustled > 170) {
                rustled = now;
                sound("soil");
            }
            // it grumbles when disturbed and screams once it is angry
            if (!over && noise > 12 && noise < 100 && now - cried > (noise > 50 ? 450 : 900)) {
                cried = now;
                sound(noise > 50 ? "scream" : "whimper");
            }
            show();
            if (noise >= 100) finishWith(0);
            else if (pulled >= 140) finishWith(100 - noise);
        });
        const release = () => { held = null; };
        bed.addEventListener("pointerup", release);
        bed.addEventListener("pointercancel", release);
        const limit = setTimeout(() => finishWith((pulled / 140) * 40), 6000);
        return () => clearTimeout(limit);
    });
}

// Which class game a message asks for, if any
function findGame(text) {
    const t = String(text || "").toLowerCase();
    const acts = (verbs, thing) => t.split(/[.!?\n]+/).some((part) => verbs.test(part) && thing.test(part));
    if (acts(/смотр|наблюда|навожу|настраива|ищу|черчу|изуча|look|gaz|observ|adjust|aim|chart/, /созвезди|телескоп|constellation|telescope/)) return { kind: "stars" };
    if (acts(/выдерг|выдерн|тян|тащ|пересажив|вытаск|вытащ|хвата/, /мандрагор/)) return { kind: "herb" };
    if (acts(/варю|варить|сварить|сварю|начина|приступ|бросаю|кидаю|добавля|помешива|готовлю/, /зель|котёл|котел|котл|бальзам|амортенц|напиток/)) {
        return { kind: "potion", recipe: RECIPES.find(([, p]) => new RegExp(p).test(t)) || RECIPES[Math.floor(Math.random() * RECIPES.length)] };
    }
    if (acts(/pull|drag|repot|tug|yank|grab/, /mandrake/)) return { kind: "herb" };
    if (acts(/brew|start|begin|add|stir|throw|drop|prepar|mak/, /potion|cauldron|draught|amortentia/)) {
        const english = RECIPES.find(([name]) => t.includes(EN[name].toLowerCase()));
        return { kind: "potion", recipe: english || RECIPES[Math.floor(Math.random() * RECIPES.length)] };
    }
    return null;
}

// ---------- Astronomy ----------

// [ru, en, stars around (0,0), lines between them]
const CONSTELLATIONS = [
    ["Большая Медведица", "Ursa Major", [[-85,-35],[-50,-40],[-22,-22],[8,-8],[15,28],[70,40],[82,2]], [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3]]],
    ["Кассиопея", "Cassiopeia", [[-80,-25],[-42,30],[0,-5],[40,35],[78,-35]], [[0,1],[1,2],[2,3],[3,4]]],
    ["Орион", "Orion", [[-45,-70],[42,-62],[-18,5],[0,0],[18,-6],[-38,72],[48,64]], [[0,2],[1,4],[2,3],[3,4],[2,5],[4,6],[0,1]]],
    ["Лебедь", "Cygnus", [[0,-75],[0,-25],[0,70],[-70,-5],[-35,-22],[38,-30],[74,-48]], [[0,1],[1,2],[3,4],[4,1],[1,5],[5,6]]],
    ["Лев", "Leo", [[-80,30],[-35,-5],[25,0],[40,-40],[65,-60],[80,-35],[30,35]], [[0,1],[1,2],[2,3],[3,4],[4,5],[2,6],[6,0]]],
    ["Лира", "Lyra", [[-5,-75],[-18,-25],[28,-15],[-28,60],[18,70]], [[0,1],[0,2],[1,2],[1,3],[2,4],[3,4]]],
    ["Малая Медведица", "Ursa Minor", [[-75,-60],[-45,-30],[-15,-10],[12,15],[20,55],[68,65],[62,22]],[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3]]],
    ["Большой Пёс", "Canis Major", [[-10,-65],[-50,-45],[0,-25],[35,0],[20,45],[60,70],[-40,55]],[[1,0],[0,2],[2,3],[3,4],[4,5],[4,6]]],
    ["Близнецы", "Gemini", [[-45,-75],[5,-78],[-52,-20],[2,-22],[-65,45],[-28,60],[12,55],[52,40]],[[0,1],[0,2],[2,4],[2,5],[1,3],[3,6],[3,7]]],
    ["Скорпион", "Scorpius", [[55,-75],[72,-52],[40,-40],[10,-15],[-10,20],[-20,55],[-48,68],[-72,50],[-60,28]],[[0,2],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8]]],
    ["Телец", "Taurus", [[-80,-65],[-75,-15],[-10,0],[15,22],[38,40],[75,65],[5,-10]],[[0,6],[6,2],[1,2],[2,3],[3,4],[4,5]]],
    ["Пегас", "Pegasus", [[-20,-40],[50,-35],[55,35],[-15,30],[-55,50],[-80,20],[75,-70]],[[0,1],[1,2],[2,3],[3,0],[3,4],[4,5],[1,6]]],
    ["Орёл", "Aquila", [[0,-60],[12,-40],[-12,-75],[-5,0],[-65,-10],[60,20],[10,70]],[[2,0],[0,1],[0,3],[3,4],[3,5],[3,6]]],
    ["Дракон", "Draco", [[-70,-40],[-45,-65],[-25,-48],[-50,-25],[-10,-5],[30,-30],[60,0],[45,45],[-5,55],[-50,70]],[[0,1],[1,2],[2,3],[3,0],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9]]],
    ["Персей", "Perseus", [[-5,-75],[10,-45],[0,-15],[-35,5],[-55,40],[-40,70],[35,0],[55,35],[40,65]],[[0,1],[1,2],[2,3],[3,4],[4,5],[1,6],[6,7],[7,8]]],
    ["Южный Крест", "Crux", [[0,-75],[8,75],[-55,-5],[50,-20],[22,22]],[[0,1],[2,3]]],
    ["Волопас", "Boötes", [[0,75],[-35,15],[-40,-35],[-5,-75],[35,-45],[30,5],[55,60]],[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[0,6]]],
    ["Андромеда", "Andromeda", [[-80,40],[-35,15],[5,-5],[70,-40],[-45,-20],[-55,-55],[10,30]],[[0,1],[1,2],[2,3],[1,4],[4,5],[1,6]]],
];

function starGame() {
    const [ru, en, base, edges] = CONSTELLATIONS[Math.floor(Math.random() * CONSTELLATIONS.length)];
    const seconds = 60;
    const hint = L(`Наведи телескоп: наложи «${ru}» на бледные звёзды так, чтобы загорелись все до одной (есть и лишние). Тащи фигуру, крути за круглую ручку, растягивай и сжимай за квадратную.`,
        `Lay "${en}" over the faint stars so that every star lights up (some are decoys). Drag the figure, turn it with the round handle, stretch and squeeze it with the square one.`);
    return openGame(L("Астрономия", "Astronomy"), hint, seconds, (stage, done) => {
        const rnd = (a, b) => a + Math.random() * (b - a);
        const halfW = Math.max(...base.map((p) => Math.abs(p[0])));
        const halfH = Math.max(...base.map((p) => Math.abs(p[1])));
        const target = base.map(([x, y]) => ({ x: 150 + x, y: 150 + y }));
        const decoys = [];
        for (let tries = 0; decoys.length < 4 && tries < 300; tries++) {
            const p = { x: rnd(45, 255), y: rnd(45, 255) };
            if ([...target, ...decoys].every((q) => Math.hypot(p.x - q.x, p.y - q.y) > 28)) decoys.push(p);
        }
        const state = { x: rnd(110, 190), y: rnd(110, 190), angle: rnd(1, 2.4) * (Math.random() < 0.5 ? -1 : 1), sx: rnd(0.55, 1.35), sy: rnd(0.55, 1.35) };
        const dust = Array.from({ length: 45 }, () => `<circle class="hp_dust" cx="${rnd(0, 300)}" cy="${rnd(0, 300)}" r="${rnd(0.5, 1.6)}" style="animation-delay:${-rnd(0, 3)}s"/>`).join("");
        // the handles sit at a random side every time, so they say nothing about which way is up
        const kx = Math.random() < 0.5 ? -1 : 1, ky = Math.random() < 0.5 ? -1 : 1;
        const turnAt = Math.atan2(-ky, -kx) + rnd(-0.9, 0.9);
        stage.innerHTML = `<div class="hp_chart"><svg viewBox="45 45 210 210">
            ${edges.map(([a, b]) => `<line x1="${target[a].x}" y1="${target[a].y}" x2="${target[b].x}" y2="${target[b].y}"/>`).join("")}
            ${target.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="7"/>`).join("")}</svg>
            <span>${L("Образец из учебника: вот так она и должна лежать на небе", "Textbook chart: this is how it should lie in the sky")}</span></div>
            <svg class="hp_sky" viewBox="0 0 300 300">${dust}
            ${[...target, ...decoys].map((p) => `<circle class="hp_ghost_star" cx="${p.x}" cy="${p.y}" r="8"/>`).join("")}
            ${edges.map(() => `<line class="hp_edge"/>`).join("")}
            <line class="hp_stem"/>${base.map(() => `<path class="hp_star" d="M0-10L2.5-2.5L10 0L2.5 2.5L0 10L-2.5 2.5L-10 0L-2.5-2.5Z"/>`).join("")}
            <circle class="hp_handle" data-h="turn" r="11"/><rect class="hp_handle" data-h="size" width="20" height="20" rx="4"/></svg>`;
        const svg = stage.querySelector(".hp_sky");
        const lines = svg.querySelectorAll(".hp_edge");
        const stars = svg.querySelectorAll(".hp_star");
        const turn = svg.querySelector('[data-h="turn"]');
        const size = svg.querySelector('[data-h="size"]');
        const stem = svg.querySelector(".hp_stem");
        const opened = performance.now();
        let drag = null, error = 99, placed = 0, matched = false, held = null, solved = false, litBefore = 0;

        const place = (x, y) => {
            const cos = Math.cos(state.angle), sin = Math.sin(state.angle);
            return { x: state.x + x * cos - y * sin, y: state.y + x * sin + y * cos };
        };
        const nearest = (p, list) => Math.min(...list.map((q) => Math.hypot(p.x - q.x, p.y - q.y)));
        const draw = () => {
            const now = base.map(([x, y]) => place(x * state.sx, y * state.sy));
            lines.forEach((line, i) => {
                const [a, b] = edges[i];
                Object.entries({ x1: now[a].x, y1: now[a].y, x2: now[b].x, y2: now[b].y }).forEach(([k, v]) => line.setAttribute(k, v));
            });
            let lit = 0;
            stars.forEach((star, i) => {
                const on = nearest(now[i], target) < 6;
                lit += on;
                star.classList.toggle("hp_lit", on);
                star.setAttribute("transform", `translate(${now[i].x} ${now[i].y})`);
            });
            if (lit > litBefore) sound("sparkle");
            litBefore = lit;
            placed = lit / now.length;
            // every single star has to sit on its own place, an average is not enough
            matched = lit === now.length && target.every((p) => nearest(p, now) < 6);
            error = (now.reduce((sum, p) => sum + nearest(p, target), 0) + target.reduce((sum, p) => sum + nearest(p, now), 0)) / (now.length * 2);
            const reach = Math.max(halfW * state.sx, halfH * state.sy) + 22;
            const top = place(Math.cos(turnAt) * reach, Math.sin(turnAt) * reach);
            const root = place(Math.cos(turnAt) * (reach - 22), Math.sin(turnAt) * (reach - 22));
            const corner = place(kx * (halfW * state.sx + 14), ky * (halfH * state.sy + 14));
            turn.setAttribute("cx", top.x);
            turn.setAttribute("cy", top.y);
            size.setAttribute("x", corner.x - 10);
            size.setAttribute("y", corner.y - 10);
            Object.entries({ x1: root.x, y1: root.y, x2: top.x, y2: top.y }).forEach(([k, v]) => stem.setAttribute(k, v));
        };
        const point = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
        const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
        svg.addEventListener("pointerdown", (e) => {
            const p = point(e);
            svg.setPointerCapture(e.pointerId);
            drag = { what: e.target.dataset?.h || "move", dx: state.x - p.x, dy: state.y - p.y };
        });
        svg.addEventListener("pointermove", (e) => {
            if (!drag || solved) return;
            const p = point(e);
            const x = p.x - state.x, y = p.y - state.y;
            if (drag.what === "turn") state.angle = Math.atan2(y, x) - turnAt;
            else if (drag.what === "size") {
                const cos = Math.cos(state.angle), sin = Math.sin(state.angle);
                state.sx = clamp((kx * (x * cos + y * sin) - 14) / halfW, 0.4, 1.7);
                state.sy = clamp((ky * (y * cos - x * sin) - 14) / halfH, 0.4, 1.7);
            } else {
                state.x = clamp(p.x + drag.dx, 50, 250);
                state.y = clamp(p.y + drag.dy, 50, 250);
            }
            draw();
        });
        svg.addEventListener("pointerup", () => { drag = null; });

        // solved: hold the figure on the stars for half a second; the sooner, the better
        const check = setInterval(() => {
            if (solved) return;
            const spent = (performance.now() - opened) / 1000;
            if (matched) held ??= spent;
            else held = null;
            if (held !== null && spent - held >= 0.5) {
                solved = true;
                svg.classList.add("hp_solved");
                const score = Math.round(100 - Math.max(0, held - 10) * 1.1 - Math.max(0, error - 2) * 3);
                const box = stage.closest("#hp_quiz_box");
                if (box) elementFX(box, spellElement("Люмос"), "great");
                burstFX(stage, score);
                done(score);
            } else if (spent >= seconds) {
                done(placed * 55); // unfinished is never a success
                // time is up: lock the sky and show where the figure belonged
                solved = true;
                Object.assign(state, { x: 150, y: 150, angle: 0, sx: 1, sy: 1 });
                svg.classList.add("hp_answer");
                draw();
            }
        }, 100);
        draw();
        return () => clearInterval(check);
    });
}

async function playGame(game) {
    const potion = game.kind === "potion";
    const score = await (potion ? potionGame(game.recipe) : game.kind === "stars" ? starGame() : mandrakeGame());
    if (score === null) return null;
    const what = potion
        ? L(`варит «${game.recipe[0]}»`, `brews "${T(game.recipe[0])}"`)
        : game.kind === "stars" ? L("наблюдает за созвездиями на астрономии", "charts the constellations in Astronomy")
        : L("выдёргивает мандрагору", "pulls up a Mandrake");
    const tail = mishap(game.kind, score);
    return { score, text: L(`{{user}} ${what}: результат ${score}%, ${gameGrade(score)}. ${tail} Опиши исход именно так, не называя цифр.`, `{{user}} ${what}: result ${score}%, ${gameGrade(score)}. ${tail} Describe exactly this outcome without naming numbers.`) };
}

// ---------- Wand ----------

const PROMPT_KEY = "house_points_tracker";

const WOODS = {
    "Остролист": "защищает владельца и помогает тем, кому приходится бороться с гневом и порывистостью",
    "Тис": "даёт власть над опасной и сильной магией, не терпит посредственности",
    "Ива": "сильна в исцелении, тянется к тем, в ком есть скрытая неуверенность и большой потенциал",
    "Дуб": "надёжна в беде, требует от хозяина мужества и верности",
    "Виноградная лоза": "выбирает тех, кто ищет большую цель, и тонко чувствует скрытые глубины",
    "Боярышник": "противоречива: хороша и в исцелении, и в проклятиях",
    "Ясень": "привязана к одному хозяину и слабеет в чужих руках",
    "Вишня": "редкая и смертоносно сильная, требует самообладания",
    "Бузина": "крайне редкая, считается несчастливой и признаёт только незаурядных",
    "Орех": "чутко отражает настроение хозяина и тяжело переносит смену владельца",
};

const CORES = {
    "Перо феникса": "самостоятельна, привыкает долго, способна на самый широкий круг чар",
    "Сердечная жила дракона": "даёт самые мощные заклинания, быстро учится, но с норовом",
    "Волос единорога": "стабильна и верна, плохо поддаётся тёмной магии",
};

const FLEXES = ["жёсткая", "негнущаяся", "слегка упругая", "упругая", "гибкая", "очень гибкая"];

const WAND_QUESTIONS = [
    { text: "Олливандер спрашивает: что ты чаще всего защищаешь?", options: [
        ["Людей, которых люблю", { wood: "Остролист" }],
        ["Свою свободу и свои планы", { wood: "Тис" }],
        ["Тех, кому сейчас плохо", { wood: "Ива" }],
        ["Своё слово", { wood: "Дуб" }],
        ["То, что пока никто не замечает", { wood: "Виноградная лоза" }],
    ] },
    { text: "Что о тебе чаще всего не понимают?", options: [
        ["Во мне уживаются две противоположности", { wood: "Боярышник" }],
        ["Если уж выбираю, то насовсем", { wood: "Ясень" }],
        ["Спокойствие даётся мне усилием", { wood: "Вишня" }],
        ["Мне тесно в обычных рамках", { wood: "Бузина" }],
        ["Я всё чувствую острее, чем показываю", { wood: "Орех" }],
    ] },
    { text: "Первый взмах. Чего ты ждёшь от палочки?", options: [
        ["Чтобы умела всё, даже если придётся её уговаривать", { core: "Перо феникса" }],
        ["Силы, и побольше", { core: "Сердечная жила дракона" }],
        ["Чтобы никогда не подвела", { core: "Волос единорога" }],
    ] },
    { text: "Как ты реагируешь, когда всё идёт не по плану?", options: [
        ["Стою на своём", { flex: "негнущаяся" }],
        ["Держу позицию, но слушаю", { flex: "слегка упругая" }],
        ["Подстраиваюсь на ходу", { flex: "гибкая" }],
    ] },
];

function esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function defaultTrait(wood, core) {
    return [WOODS[wood], CORES[core]].filter(Boolean).join("; "); // stored in Russian, shown through translateTrait
}

function getModal() {
    let modal = document.getElementById("hp_quiz_modal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "hp_quiz_modal";
        document.body.appendChild(modal);
    }
    return modal;
}

function openWandMenu() {
    const wand = getChatData().wand;
    const modal = getModal();
    const card = wand ? `
        <div class="hp_wand_card">
            <b>${esc(T(wand.wood))}, ${esc(T(wand.core).toLowerCase())}</b>
            <div>${esc(wand.length)} ${L("дюймов", "inches")}, ${esc(T(wand.flex))}</div>
            <p>${esc(translateTrait(wand.trait))}</p>
        </div>` : "";
    modal.innerHTML = `
        <div id="hp_quiz_box">
            <div id="hp_quiz_title">${L("Волшебная палочка", "Wand")}</div>
            ${card || `<div id="hp_quiz_question">${L("Палочки пока нет. Пусть её подберёт Олливандер, или опиши свою.", "No wand yet. Let Ollivander choose one, or describe your own.")}</div>`}
            <div id="hp_quiz_options">
                <button class="hp_quiz_opt" id="hp_wand_test">${L("Подобрать у Олливандера", "Visit Ollivander")}</button>
                <button class="hp_quiz_opt" id="hp_wand_edit">${wand ? L("Изменить", "Edit") : L("Указать самой", "Describe my own")}</button>
                ${wand ? `<button class="hp_quiz_opt" id="hp_wand_remove">${L("Убрать палочку", "Remove wand")}</button>` : ""}
            </div>
            <button id="hp_quiz_cancel">${L("Закрыть", "Close")}</button>
        </div>`;
    document.getElementById("hp_wand_test").addEventListener("click", () => wandStep(0, {}));
    document.getElementById("hp_wand_edit").addEventListener("click", openWandForm);
    document.getElementById("hp_wand_remove")?.addEventListener("click", () => {
        getChatData().wand = null;
        savePoints();
        openWandMenu();
    });
    document.getElementById("hp_quiz_cancel").addEventListener("click", closeQuizModal);
}

function wandStep(step, result) {
    if (step >= WAND_QUESTIONS.length) {
        const lengths = ["9¾", "10", "10¼", "10¾", "11", "11½", "12", "12¼", "13", "13½"];
        result.length = lengths[Math.floor(Math.random() * lengths.length)];
        result.trait = defaultTrait(result.wood, result.core);
        getChatData().wand = result;
        savePoints();
        openWandMenu();
        return;
    }
    const q = WAND_QUESTIONS[step];
    const modal = getModal();
    modal.innerHTML = `
        <div id="hp_quiz_box">
            <div id="hp_quiz_title">${L("У Олливандера", "At Ollivander's")}, ${step + 1} ${L("из", "of")} ${WAND_QUESTIONS.length}</div>
            <div id="hp_quiz_question">${T(q.text)}</div>
            <div id="hp_quiz_options">
                ${q.options.map(([text], i) => `<button class="hp_quiz_opt" data-idx="${i}">${T(text)}</button>`).join("")}
            </div>
            <button id="hp_quiz_cancel">${L("Отмена", "Cancel")}</button>
        </div>`;
    modal.querySelectorAll(".hp_quiz_opt").forEach((btn) => {
        btn.addEventListener("click", () => wandStep(step + 1, { ...result, ...q.options[btn.dataset.idx][1] }));
    });
    document.getElementById("hp_quiz_cancel").addEventListener("click", closeQuizModal);
}

function openWandForm() {
    const w = getChatData().wand || { wood: "", core: "", length: "11", flex: "упругая", trait: "" };
    const list = (id, items) => `<datalist id="${id}">${items.map((i) => `<option value="${T(i)}"></option>`).join("")}</datalist>`;
    const modal = getModal();
    modal.innerHTML = `
        <div id="hp_quiz_box">
            <div id="hp_quiz_title">${L("Своя палочка", "Your own wand")}</div>
            <label>${L("Древесина", "Wood")}<input id="hp_w_wood" list="hp_l_wood" value="${esc(T(w.wood))}" placeholder="${L("выбери или впиши свою", "pick one or type your own")}" /></label>
            <label>${L("Сердцевина", "Core")}<input id="hp_w_core" list="hp_l_core" value="${esc(T(w.core))}" placeholder="${L("выбери или впиши свою", "pick one or type your own")}" /></label>
            <label>${L("Длина в дюймах", "Length in inches")}<input id="hp_w_length" value="${esc(w.length)}" /></label>
            <label>${L("Гибкость", "Flexibility")}<input id="hp_w_flex" list="hp_l_flex" value="${esc(T(w.flex))}" /></label>
            <label>${L("Особенность", "Trait")}<textarea id="hp_w_trait" rows="4" placeholder="${L("Например: искрит, когда хозяйка врёт. Если оставить пустым, подставится по древесине и сердцевине", "E.g. sparks when its owner lies. Leave empty to fill it from the wood and core")}">${esc(translateTrait(w.trait))}</textarea></label>
            ${list("hp_l_wood", Object.keys(WOODS))}${list("hp_l_core", Object.keys(CORES))}${list("hp_l_flex", FLEXES)}
            <div class="hp_actions">
                <button id="hp_w_save">${L("Сохранить палочку", "Save wand")}</button>
                <button id="hp_quiz_cancel">${L("Отмена", "Cancel")}</button>
            </div>
        </div>`;
    document.getElementById("hp_w_save").addEventListener("click", () => {
        const val = (id) => document.getElementById(id).value.trim();
        const wood = untranslate(val("hp_w_wood"));
        const core = untranslate(val("hp_w_core"));
        if (!wood || !core) {
            document.getElementById(wood ? "hp_w_core" : "hp_w_wood").focus();
            return;
        }
        getChatData().wand = {
            wood, core,
            length: val("hp_w_length") || "11",
            flex: untranslate(val("hp_w_flex") || T("упругая")),
            trait: val("hp_w_trait").split("; ").map(untranslate).join("; ") || defaultTrait(wood, core),
        };
        savePoints();
        openWandMenu();
    });
    document.getElementById("hp_quiz_cancel").addEventListener("click", openWandMenu);
}

// Tell the model about the character's house, year and wand
function updatePrompt() {
    if (!isEnabled()) return;
    const settings = ensureSettings();
    const data = getChatData();
    const lines = [];
    if (settings.inject !== false) {
        const w = data.wand;
        const t = timetableStatus(data);
        const given = (data.awards || []).map((a) => `${T(HOUSE_LABELS[a.house])} ${a.value > 0 ? "+" : ""}${a.value}`);
        const era = data.year ? eraLines(data.year).join(". ") : "";
        if (isEn()) {
            if (data.assignedHouse) lines.push(`{{user}}'s house: ${T(HOUSE_LABELS[data.assignedHouse])}.`);
            lines.push(roleLine(data));
            if (data.year) lines.push(`Time period: the ${data.year}/${data.year + 1} school year. ${era}. Follow this strictly: do not bring into the scene students who are not at Hogwarts at this time.`);
            lines.push(`In-game time: ${formatTime(data.time)}. On the timetable now: ${t.now}. Next: ${t.next}.`);
            lines.push("House points are awarded to and taken from any of the four houses, not only {{user}}'s: follow what NPCs of every house do in the story (answering in class, breaking rules, helping another student, a brave deed and so on), not only {{user}}. When a professor or prefect awards or takes points, whatever the house and whoever's actions, you must add the matching tag at the end of the reply: [GRYFFINDOR +10], [SLYTHERIN -5], [RAVENCLAW +10] or [HUFFLEPUFF +5]. One reply may carry several tags if several houses gain or lose points at once. Show how those around react: the house cheers or protests, rivals gloat or scowl, particular students may comment aloud.");
            if (given.length) lines.push(`These points are already counted in recent replies: ${given.join(", ")}. If a character repeats or recalls them, do not add a tag.`);
            lines.push("If noticeably much time passed in the scene, add a tag with the new time at the end of the reply, as [TIME Tue 14:30].");
            if (w) lines.push(`{{user}}'s wand: ${T(w.wood)}, ${T(w.core)}, ${w.length} inches, ${T(w.flex)}. Trait: ${translateTrait(w.trait)}.`);
            if (data.pendingEvent) lines.push(`A story event for the coming scene (unfold it naturally right now, do not announce it separately, show how the characters around react): ${T(data.pendingEvent)}`);
        } else {
        if (data.assignedHouse) lines.push(`Факультет {{user}}: ${T(HOUSE_LABELS[data.assignedHouse])}.`);
        lines.push(roleLine(data));
        if (data.year) lines.push(`Время действия: ${data.year}/${data.year + 1} учебный год. ${era}. Строго соблюдай это: не выводи в сцену учеников, которых в это время нет в Хогвартсе.`);
        lines.push(`Игровое время: ${formatTime(data.time)}. Сейчас по расписанию: ${t.now}. Дальше: ${t.next}.`);
        lines.push("Баллы факультетов начисляются и снимаются любому из четырёх факультетов, а не только факультету {{user}}: отслеживай по ходу сюжета действия NPC любого факультета (ответ у доски, нарушение правил, помощь другому ученику, геройский поступок и т.д.), а не только действия {{user}}. Когда преподаватель или староста начисляет или снимает баллы — неважно, какому факультету и за чьи действия, — обязательно добавь в конце ответа соответствующий тег: [GRYFFINDOR +10], [SLYTHERIN -5], [RAVENCLAW +10] или [HUFFLEPUFF +5]. За один ответ можно добавить несколько тегов, если баллы получают/теряют сразу несколько факультетов. Обязательно покажи, как на это реагируют окружающие: свой факультет радуется или возмущается, соперники злорадствуют или мрачнеют, конкретные ученики могут прокомментировать вслух, — а не просто сухой факт начисления.");
        if (given.length) lines.push(`Эти баллы уже учтены в недавних ответах: ${given.join(", ")}. Если персонаж повторяет или напоминает о них, тег не добавляй.`);
        lines.push("Если в сцене прошло заметно много времени, добавь в конце ответа тег с новым временем в формате [TIME Вт 14:30].");
        if (w) lines.push(`Палочка {{user}}: ${w.wood}, ${w.core}, ${w.length} дюймов, ${w.flex}. Особенность: ${w.trait}.`);
        if (data.pendingEvent) lines.push(`Сюжетный ивент на ближайшую сцену (естественно разверни его прямо сейчас, не объявляй отдельным сообщением, покажи, как на него реагируют окружающие персонажи): ${data.pendingEvent}`);
        }
    }
    getContext().setExtensionPrompt(PROMPT_KEY, lines.join("\n"), 1, 4);
}

// ---------- Timetable ----------

const DAYS_RU = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const DAYS_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAY_PATTERN = [...DAYS_RU, ...DAYS_EN].join("|");
const dayName = (i) => L(DAYS_RU[i], DAYS_EN[i]);
// either language is accepted, whatever is selected now
const dayIndex = (name) => [DAYS_RU, DAYS_EN].map((list) => list.findIndex((d) => d.toLowerCase() === name.toLowerCase())).find((i) => i >= 0);
const LESSON_MIN = 60;
const TIME_REGEX = new RegExp(`\\[\\s*TIME\\s+(${DAY_PATTERN})\\s+([01]?\\d|2[0-3]):([0-5]\\d)\\s*\\]`, "gi");
const MEALS = [["Завтрак", 480, 540], ["Обед", 750, 840], ["Ужин", 1140, 1200]];

// ---------- Who the player is ----------

const ROLES = { student: ["Ученик", "Student"], professor: ["Профессор", "Professor"], head: ["Директор", "Headmaster"], staff: ["Работник замка", "Castle staff"] };
// [ru, en, first year, last year]
const SUBJECTS = [
    ["Трансфигурация", "Transfiguration", 1, 7], ["Заклинания", "Charms", 1, 7], ["Зельеварение", "Potions", 1, 7],
    ["Защита от Тёмных искусств", "Defence Against the Dark Arts", 1, 7], ["Травология", "Herbology", 1, 7],
    ["История магии", "History of Magic", 1, 7], ["Астрономия", "Astronomy", 1, 7], ["Полёты на метле", "Flying", 1, 1],
    ["Уход за магическими существами", "Care of Magical Creatures", 3, 7], ["Прорицания", "Divination", 3, 7],
    ["Древние руны", "Ancient Runes", 3, 7], ["Нумерология", "Arithmancy", 3, 7], ["Маггловедение", "Muggle Studies", 3, 7],
    ["Трансгрессия", "Apparition", 6, 6],
];
const roleOf = (data) => (ROLES[data.role] ? data.role : "student");
const roleName = (data) => L(...ROLES[roleOf(data)]);
const subjectNames = (data) => SUBJECTS.filter(([ru]) => data.subjects?.includes(ru)).map(([ru, en]) => L(ru, en));

// what the model is told about who {{user}} is
function roleLine(data) {
    const role = roleOf(data);
    if (role === "student") return L(`Курс {{user}}: ${data.course}.`, `{{user}}'s year: ${data.course}.`);
    const who = {
        professor: L(`{{user}} — взрослый, профессор Хогвартса, преподаёт: ${subjectNames(data).join(", ")}. Уроки в расписании {{user}} ведёт сам(а). К {{user}} обращаются «профессор», {{user}} может присуждать и снимать баллы.`,
            `{{user}} is an adult, a Hogwarts professor teaching ${subjectNames(data).join(", ")}. {{user}} teaches the lessons on the timetable, is addressed as "Professor" and may award and take points.`),
        head: L("{{user}} — взрослый, директор Хогвартса: руководит школой и преподавателями, принимает решения, может присуждать и снимать баллы.",
            "{{user}} is an adult, the Headmaster or Headmistress of Hogwarts: runs the school and its staff, makes the decisions, may award and take points."),
        staff: L(`{{user}} — взрослый, работает в замке (${data.job || "сотрудник"}). Не учится и не преподаёт, баллы не присуждает и не снимает.`,
            `{{user}} is an adult working at the castle (${data.job || "staff"}). Neither studies nor teaches, and cannot award or take points.`),
    }[role];
    return `${who} ${L("Не считай {{user}} учеником; факультет {{user}}, если указан, — тот, где {{user}} учился раньше. Ивенты подстраивай под эту роль.",
        "Never treat {{user}} as a student; the house, if given, is the one {{user}} once belonged to. Adapt events to this role.")}`;
}

function teacherSchedule(data) {
    const S = ["09:00", "10:15", "11:30", "14:00", "15:15"];
    const mine = SUBJECTS.filter(([ru]) => data.subjects?.includes(ru));
    const line = (d, time, ru, en, year) => `${dayName(d)} ${time} ${L(ru, en)}, ${L(`${year} курс`, `year ${year}`)}`;
    const lessons = [], night = [];
    for (let round = 0; round < 2; round++) {
        for (let year = 1; year <= 7; year++) {
            for (const subject of mine) {
                const [ru, , from, to] = subject;
                if (year < from || year > to) continue;
                if (ru !== "Астрономия") lessons.push([subject, year]);
                else if (!round && year <= 5) night.push([subject, year]);
            }
        }
    }
    // mornings first, spread over the week
    const slots = [0, 2, 3, 1, 4].flatMap((i) => [0, 2, 4, 1, 3].map((d) => [d, i]));
    return [
        ...lessons.slice(0, slots.length).map(([[ru, en], year], n) => line(slots[n][0], S[slots[n][1]], ru, en, year)),
        ...night.map(([[ru, en], year], d) => line(d, "23:00", ru, en, year)),
    ].join("\n");
}

function defaultSchedule(data) {
    const role = roleOf(data);
    if (role === "professor") return teacherSchedule(data);
    if (role !== "student") {
        const duties = role === "head"
            ? [["09:00", L("Почта из Министерства", "Ministry post")], ["11:30", L("Приём в кабинете", "Office hours")], ["15:15", L("Обход замка", "Walk round the castle")]]
            : [["09:00", L("Утренние обязанности", "Morning duties")], ["14:00", L("Дела по замку", "Work about the castle")], ["21:00", L("Вечерний обход", "Evening rounds")]];
        const week = [0, 1, 2, 3, 4].flatMap((d) => duties.map(([time, name]) => `${dayName(d)} ${time} ${name}`));
        if (role === "head") week.push(`${dayName(4)} 17:00 ${L("Педсовет", "Staff meeting")}`);
        return week.join("\n");
    }
    const course = data.course;
    const S = ["09:00", "10:15", "11:30", "14:00", "15:15"];
    const [Tr, Z, P, D, H, I, M, R, F] = isEn()
        ? ["Transfiguration", "Charms", "Potions", "Defence Against the Dark Arts", "Herbology", "History of Magic", "Care of Magical Creatures", "Divination", "Flying"]
        : ["Трансфигурация", "Заклинания", "Зельеварение", "Защита от Тёмных искусств", "Травология", "История магии", "Уход за магическими существами", "Прорицания", "Полёты на метле"];
    let week;
    if (course <= 2) week = [[Tr, Z, I, H], [P, P, D], [Z, H, Tr, course === 1 ? F : I], [D, Tr, I], [P, Z, H]];
    else if (course <= 5) week = [[Tr, Z, I, M, R], [P, P, D], [Z, H, Tr, R], [D, Tr, I, M], [P, Z, H]];
    else week = [[Tr, "", Z, D], [P, P, "", H], ["", Z, Tr], [D, D, "", P], [Tr, "", H, Z]];
    const lines = [];
    week.forEach((day, d) => day.forEach((name, i) => name && lines.push(`${dayName(d)} ${S[i]} ${name}`)));
    lines.push(L("Ср 23:00 Астрономия", "Wed 23:00 Astronomy"));
    if (course === 6) lines.push(L("Сб 10:15 Трансгрессия", "Sat 10:15 Apparition"));
    return lines.join("\n");
}

// Lines are "09:00 Subject" under a day heading; the older "Mon 09:00 Subject" still works
const DAY_NAMES = [
    ["понедельник", "вторник", "среда", "четверг", "пятница", "суббота", "воскресенье"],
    ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
];

function parseSchedule(text) {
    let heading = -1;
    return text.split("\n").map((line) => {
        const title = line.replace(/[^а-яёa-z]/gi, "").toLowerCase();
        const named = DAY_NAMES.map((list) => list.indexOf(title)).find((i) => i >= 0);
        if (named !== undefined) {
            heading = named;
            return null;
        }
        const m = line.trim().match(new RegExp(`^(?:(${DAY_PATTERN})\\s+)?([01]?\\d|2[0-3])[:.]([0-5]\\d)\\s+(.+)$`, "i"));
        const day = m?.[1] ? dayIndex(m[1]) : heading;
        if (!m || day < 0) return null;
        return { at: day * 1440 + Number(m[2]) * 60 + Number(m[3]), name: m[4] };
    }).filter(Boolean).sort((a, b) => a.at - b.at);
}

// The editor's view: grouped by day, in time order
function formatSchedule(text) {
    const lessons = parseSchedule(text);
    // a line that cannot be read would be lost on regrouping, so leave such a text as typed
    const headings = DAY_NAMES.flat();
    const written = text.split("\n").filter((line) => line.trim() && !headings.includes(line.replace(/[^а-яёa-z]/gi, "").toLowerCase()));
    if (written.length !== lessons.length) return text;
    const names = DAY_NAMES[isEn() ? 1 : 0];
    return names.map((name, d) => {
        const day = lessons.filter((l) => Math.floor(l.at / 1440) === d);
        if (!day.length) return "";
        const rows = day.map((l) => `${formatTime(l.at).split(" ")[1]} ${l.name}`);
        return [`— ${name[0].toUpperCase()}${name.slice(1)} —`, ...rows].join("\n");
    }).filter(Boolean).join("\n\n");
}

// data.time is minutes since Monday 00:00
function formatTime(t) {
    const hh = String(Math.floor((t % 1440) / 60)).padStart(2, "0");
    const mm = String(t % 60).padStart(2, "0");
    return `${dayName(Math.floor(t / 1440))} ${hh}:${mm}`;
}

function formatSpan(min) {
    const d = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60), m = min % 60;
    return [d && `${d} ${L("д", "d")}`, h && `${h} ${L("ч", "h")}`, !d && m && `${m} ${L("мин", "min")}`].filter(Boolean).join(" ");
}

function timetableStatus(data) {
    const lessons = parseSchedule(data.schedule ?? defaultSchedule(data));
    const t = data.time;
    const day = t % 1440;
    const current = lessons.find((l) => t >= l.at && t < l.at + LESSON_MIN);
    const meal = MEALS.find(([, from, to]) => day >= from && day < to);
    let now;
    if (current) now = `${current.name}, ${L("ещё", "left:")} ${formatSpan(current.at + LESSON_MIN - t)}`;
    else if (meal) now = T(meal[0]);
    else if (day >= 1320 || day < 420) now = L("Ночь, отбой", "Night, lights out");
    else now = L("Свободное время", "Free time");
    const next = lessons.find((l) => l.at > t) || lessons[0];
    const wait = next ? (next.at - t + 10080) % 10080 : 0;
    return { now, next: next ? `${next.name} ${L("через", "in")} ${formatSpan(wait || 10080)}` : L("уроков нет", "no lessons") };
}

function shiftTime(minutes) {
    const data = getChatData();
    data.time = (data.time + minutes + 10080) % 10080;
    savePoints();
}

function openTimetable() {
    const data = getChatData();
    const modal = getModal();
    modal.innerHTML = `
        <div id="hp_quiz_box">
            <div id="hp_quiz_title">${L("Расписание", "Timetable")}, ${roleOf(data) === "student" ? L(`${data.course} курс`, `year ${data.course}`) : roleName(data).toLowerCase()}</div>
            <label>${L("Сейчас в игре", "In-game time now")}<input id="hp_t_now" value="${formatTime(data.time)}" /></label>
            <label>${L("Сколько времени проходит за ответ бота", "Time passing per bot reply")}<select id="hp_t_mode">
                <option value="auto" ${isTimeAuto() ? "selected" : ""}>${L("Авто: следить за сюжетом", "Auto: follow the story")}</option>
                <option value="fixed" ${isTimeAuto() ? "" : "selected"}>${L("Своё число минут", "My own number of minutes")}</option>
            </select></label>
            <label id="hp_t_step_row" ${isTimeAuto() ? "hidden" : ""}>${L("Минут за один ответ", "Minutes per reply")}<input id="hp_t_step" type="number" min="0" max="240" value="${data.step}" /></label>
            <label>${L("Уроки по дням, по одному в строке: время, предмет", "Lessons by day, one per line: time, subject")}<textarea id="hp_t_list" rows="16">${esc(formatSchedule(data.schedule ?? defaultSchedule(data)))}</textarea></label>
            <div class="hp_actions">
                <button id="hp_t_save">${L("Сохранить", "Save")}</button>
                <button id="hp_t_default">${L("Вернуть стандартное", "Restore default")}</button>
                <button id="hp_quiz_cancel">${L("Отмена", "Cancel")}</button>
            </div>
        </div>`;
    document.getElementById("hp_t_mode").addEventListener("change", (e) => {
        document.getElementById("hp_t_step_row").hidden = e.target.value === "auto";
    });
    document.getElementById("hp_t_save").addEventListener("click", () => {
        const fresh = getChatData();
        const now = parseSchedule(document.getElementById("hp_t_now").value + " x")[0];
        if (!now) {
            document.getElementById("hp_t_now").focus();
            return;
        }
        const list = document.getElementById("hp_t_list").value.trim();
        ensureSettings().timeMode = document.getElementById("hp_t_mode").value;
        fresh.time = now.at;
        fresh.step = Math.max(0, parseInt(document.getElementById("hp_t_step").value, 10) || 0);
        fresh.schedule = list === formatSchedule(defaultSchedule(fresh)) ? null : list;
        savePoints();
        closeQuizModal();
    });
    document.getElementById("hp_t_default").addEventListener("click", () => {
        document.getElementById("hp_t_list").value = formatSchedule(defaultSchedule(getChatData()));
    });
    document.getElementById("hp_quiz_cancel").addEventListener("click", closeQuizModal);
}

// ---------- Points written in plain words ----------

const NUMBER_WORDS = { "пять": 5, "десять": 10, "пятнадцать": 15, "двадцать": 20, "тридцать": 30, "сорок": 40, "пятьдесят": 50 };

// "Десять очков Гриффиндору!", "минус 5 баллов со Слизерина"; used when the bot wrote no tag
function pointsFromText(text, ownHouse) {
    const stems = { gryffindor: "гриффиндор", slytherin: "слизерин", ravenclaw: "когтевр", hufflepuff: "пуффенд" };
    const found = [];
    for (const sentence of String(text || "").toLowerCase().split(/[.!?…\n]+/)) {
        const m = sentence.match(new RegExp(`(\\d{1,3}|${Object.keys(NUMBER_WORDS).join("|")})\\s+(?:очк|балл)`));
        if (!m || /если|мог бы|могла бы/.test(sentence)) continue;
        const house = HOUSES.find((h) => sentence.includes(stems[h])) || (/ваш\S* факультет|тво\S+ факультет/.test(sentence) ? ownHouse : null);
        if (!house) continue;
        const minus = /снима|сниму|снят|минус|вычит|вычт|лиша|теря|штраф/.test(sentence);
        const value = Number(m[1]) || NUMBER_WORDS[m[1]];
        found.push([house, minus ? -value : value]);
    }
    return [...found, ...englishPoints(text, ownHouse)];
}

const ENGLISH_NUMBERS = { five: 5, ten: 10, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50 };

// "Ten points to Gryffindor!", "Slytherin loses 5 points"
function englishPoints(text, ownHouse) {
    const found = [];
    const amount = new RegExp(`\\b(\\d{1,3}|${Object.keys(ENGLISH_NUMBERS).join("|")})\\s+(?:more\\s+)?(?:house\\s+)?points?\\b`);
    for (const sentence of String(text || "").toLowerCase().split(/[.!?…\n]+/)) {
        const m = sentence.match(amount);
        if (!m || /\bif\b|would have|could have/.test(sentence)) continue;
        const house = HOUSES.find((h) => sentence.includes(h)) || (/your house/.test(sentence) ? ownHouse : null);
        if (!house) continue;
        const minus = /\bfrom\b|\blos|\btak|\btook\b|deduct|minus|dock|penal/.test(sentence);
        const value = Number(m[1]) || ENGLISH_NUMBERS[m[1]];
        found.push([house, minus ? -value : value]);
    }
    return found;
}

// ---------- Panel ----------

// Recolor SillyTavern to match the house (styles are in style.css)
// Top bar: [drawer id, HP name, what is inside, 24x24 line icon]
const NAV = [
    ["ai-config-button", "Зелья", "настройки ИИ", "M7 4h10M8 4v3C4 9 3 13 5 17c1 2 3 3 7 3s6-1 7-3c2-4 1-8-3-10V4M5 12h14M8 20l-1 2M16 20l1 2"],
    ["sys-settings-button", "Совятня", "подключение", "M6 4l3 3h6l3-3v10c0 4-3 6-6 6s-6-2-6-6zM9 11h.1M15 11h.1M12 13v2"],
    ["advanced-formatting-button", "Пергамент", "формат", "M6 3h12v15a3 3 0 01-3 3H5a3 3 0 01-3-3v-2h11v2a3 3 0 003 3M6 3v13M9 8h6M9 12h6"],
    ["WI-SP-button", "Библиотека", "лорбуки", "M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"],
    ["user-settings-button", "Гостиная", "интерфейс", "M7 11V6a5 5 0 0110 0v5M4 11h3v3h10v-3h3v7H4zM6 18v3M18 18v3"],
    ["backgrounds-button", "Окна замка", "фоны", "M5 21V10a7 7 0 0114 0v11zM12 3v18M5 13h14"],
    ["extensions-settings-button", "Выручай-комната", "расширения", "M4 21V7l8-4 8 4v14M8 21v-9a4 4 0 018 0v9M13.5 15h.1M2 21h20"],
    ["persona-management-button", "Оборотное", "персоны", "M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3M8 15h8"],
    ["rightNavHolder", "Портреты", "персонажи", "M5 3h14v18H5zM12 7a3 3 0 110 6 3 3 0 010-6zM8 18c1-4 7-4 8 0"],
];

function buildNav() {
    // SillyTavern closes open panels on any mousedown that is not exactly on the icon, then the click reopens them.
    // Stopping the mousedown on the whole button lets the same click close the panel.
    document.querySelectorAll("#top-settings-holder .drawer-toggle:not([data-hp-toggle])").forEach((toggle) => {
        toggle.dataset.hpToggle = "1";
        ["mousedown", "touchstart"].forEach((type) => toggle.addEventListener(type, (e) => { if (isEnabled()) e.stopPropagation(); }, { passive: true }));
    });
    for (const [id, name, hint, path] of NAV) {
        const toggle = document.querySelector(`#${id} .drawer-toggle`);
        if (!toggle || toggle.querySelector(".hp_nav")) continue;
        const label = document.createElement("span");
        label.className = "hp_nav";
        label.title = `${T(name)}: ${T(hint)}`;
        label.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg><b>${T(name)}</b>`;
        toggle.appendChild(label);
    }
}

function themeMode() {
    const t = ensureSettings().theme;
    if (t === false || t === "off") return "off";
    return "colors";
}

function applyTheme() {
    const house = getChatData().assignedHouse;
    const mode = themeMode();
    const root = document.documentElement;
    HOUSES.forEach((h) => root.classList.toggle(`hp_theme_${h}`, mode !== "off" && h === house));
    root.classList.toggle("hp_names", !!ensureSettings().names);
    buildNav();
}

// Little house animals under the hourglasses
const HOUSE_ICONS = {
    gryffindor: '<path d="M16 2l4 3 5-1 1 5 4 3-2 5 1 5-5 2-3 5-5-2-5 2-3-5-5-2 1-5-2-5 4-3 1-5 5 1z"/><path d="M10 12l1-3 3 1.5h4l3-1.5 1 3v5c0 4-3 7-6 7s-6-3-6-7z"/><path d="M13 15h.1M19 15h.1M14 19l2 1.5 2-1.5M16 20.5V22"/>',
    slytherin: '<path d="M20 8C17 3 7 4 7 10s17 5 17 13-13 9-18 4c3 1 12 2 13-3s-16-5-16-14S14-.5 22 4"/><path d="M22 4c3-1 6 1 6 3s-3 4-6 3l-2-2z"/><path d="M24 6.5h.1M28 8l3 1m-1-.3l1 2.3"/>',
    ravenclaw: '<path d="M16 12c-2-5-7-8-14-8 1 3 2 4 4 5-2 0-3 0-4-.5 1 3 3 4.500 5 5-1.500 0-2.500 0-3.500-.3 2 3.500 5 4.500 9 4l-3 9 6.500-4 6.500 4-3-9c4 .5 7-.5 9-4-1 .3-2 .3-3.500.3 2-.5 4-2 5-5-1 .5-2 .5-4 .5 2-1 3-2 4-5-7 0-12 3-14 8z"/><path d="M13.500 10c0-4 5-5 6-2l-3 1"/>',
    hufflepuff: '<path d="M8 8C3 4 2 10 6 12c-2 4-1 8 2 11l8 7 8-7c3-3 4-7 2-11 4-2 3-8-2-4-5-3-11-3-16 0z"/><path d="M12 8c-3 5-3 10 0 15M20 8c3 5 3 10 0 15M11 16h.1M21 16h.1M14 26h4l-2 2z"/>',
};

// A Great Hall style hourglass; level is 0..1 of the lower bulb
function hourglass(id, level) {
    const glass = "M9 8H35C35 28 24.5 35 24.5 44S35 60 35 80H9C9 60 19.5 53 19.5 44S9 28 9 8Z";
    const top = 80 - 33 * level;
    const gems = level > 0 ? `<g clip-path="url(#hp_clip_${id})">
            <path class="hp_fill" d="M7 80V${top + 3}Q22 ${top - 4} 37 ${top + 3}V80Z"/>
            <path class="hp_facet" d="M13 ${top + 8}l3 3-3 3-3-3zM25 ${top + 4}l3 3-3 3-3-3zM30 ${top + 14}l3 3-3 3-3-3zM19 ${top + 17}l3 3-3 3-3-3z"/>
        </g>` : "";
    return `<svg class="hp_hourglass" viewBox="0 0 44 88" aria-hidden="true">
        <clipPath id="hp_clip_${id}"><path d="${glass}"/></clipPath>
        <path class="hp_glassbody" d="${glass}"/>${gems}
        <path class="hp_shine" d="M13 12C13 24 17 30 20 35M13 76C13 68 15 63 18 59"/>
        <path class="hp_brass" d="M5 3H39V8H5zM5 80H39V85H5z"/>
        <path class="hp_post" d="M6 8V80M38 8V80"/>
    </svg>`;
}

function renderPanel() {
    if (!isEnabled()) return;
    applyTheme();
    updatePrompt();
    setInfoPrompt();
    const panel = document.getElementById("house_points_panel");
    if (!panel) return;
    const data = getChatData();
    const house = data.assignedHouse;
    const max = Math.max(50, ...HOUSES.map((h) => data.points[h]));

    const glasses = HOUSES.map((h) => `
        <div class="hp_glass${h === house ? " hp_mine" : ""}" style="--gem:${HOUSE_GEMS[h]}" title="${T(HOUSE_LABELS[h])}">
            ${hourglass(h, Math.max(0, Math.min(1, data.points[h] / max)))}
            <span class="hp-score">${data.points[h]}</span>
            <svg class="hp-beast" viewBox="0 0 32 32" role="img" aria-label="${T(HOUSE_LABELS[h])}">${HOUSE_ICONS[h]}</svg>
        </div>`).join("");

    const wand = data.wand;
    const tt = timetableStatus(data);
    panel.innerHTML = `
        <div id="hp_glasses">${glasses}</div>
        <div class="hp_line">
            <span>${house ? T(HOUSE_LABELS[house]) : L("Факультет не выбран", "No house yet")}</span>
            <span><button id="hp_resort" title="${L("Тест Шляпы", "Sorting quiz")}">🎩</button><button id="hp_manual" title="${L("Выбрать факультет вручную", "Choose a house by hand")}">✎</button></span>
        </div>
        <div class="hp_line">
            <span>${roleOf(data) === "student"
                ? `${L(`Ученик, ${data.course} курс`, `Student, year ${data.course}`)} <small>${data.courseMode === "trio" ? L("как у трио", "same as the trio") : L("свой", "custom")}</small>`
                : `${roleName(data)}<small class="hp_trait">${esc(roleOf(data) === "professor" ? subjectNames(data).join(", ") : roleOf(data) === "staff" ? data.job || "" : "")}</small>`}</span>
            <button id="hp_course_edit" title="${L("Кто ты в замке", "Your role")}">✎</button>
        </div>
        <div class="hp_line">
            <span>${wand ? `${esc(T(wand.wood))}, ${esc(T(wand.core).toLowerCase())}` : L("Палочка не выбрана", "No wand yet")}${wand ? `<small class="hp_trait">${esc(translateTrait(wand.trait))}</small>` : ""}</span>
            <button id="hp_wand" title="${L("Волшебная палочка", "Wand")}">🪄</button>
        </div>
        <div class="hp_line">
            <span>${formatTime(data.time)}: ${esc(tt.now)}<small class="hp_trait">${esc(tt.next)}</small></span>
            <button id="hp_timetable" title="${L("Расписание", "Timetable")}">📜</button>
        </div>
        <div class="hp_actions">
            <button data-shift="15">+15 ${L("мин", "min")}</button><button data-shift="60">+1 ${L("ч", "h")}</button><button data-shift="1440">+1 ${L("день", "day")}</button>
        </div>
        ${autoControls()}
        <div class="hp_line">
            <span>${data.year ? `${data.year}/${data.year + 1} ${L("год", "")}` : L("Эпоха не указана", "Era not set")}</span>
            <button id="hp_era" title="${L("Время действия", "Era")}">⏳</button>
        </div>
        <div class="hp_actions"><button id="hp_points_start">${L("Стартовые баллы", "Starting points")}</button><button id="hp_event_roll">🎲 ${L("Ивент", "Event")}</button></div>
        <label class="hp_check"><input type="checkbox" id="hp_events_auto" ${ensureSettings().eventsAuto ? "checked" : ""} /> ${L("Авто-ивенты (сами, раз в случайное число постов)", "Auto events (every random number of posts)")}</label>
        ${data.pendingEvent ? `<div class="hp_status">${L("Ивент ждёт своей сцены", "Event waiting for its scene")}: ${esc(T(data.pendingEvent))}</div>` : ""}
        <label class="hp_check"><input type="checkbox" id="hp_sound" ${ensureSettings().sound !== false ? "checked" : ""} /> ${L("Звуки магии и котла", "Spell and cauldron sounds")}</label>
        <label class="hp_check"><input type="checkbox" id="hp_infoblock" ${ensureSettings().infoblock ? "checked" : ""} /> ${L("Инфоблок под ответами", "Infoblock under replies")}</label>
        <label class="hp_check"><input type="checkbox" id="hp_spells" ${ensureSettings().spells !== false ? "checked" : ""} /> ${L("Мини-игры по ходу ролевой", "Mini-games during the roleplay")}</label>
        <div class="hp_games">
            <div class="hp_modes">
                <button data-mode="play" class="${ensureSettings().gameMode !== "train" ? "hp_on" : ""}">${L("В ролевой", "For the story")}</button>
                <button data-mode="train" class="${ensureSettings().gameMode === "train" ? "hp_on" : ""}">${L("Тренировка", "Practice")}</button>
            </div>
            <small>${ensureSettings().gameMode === "train" ? L("Просто урок: результат никуда не идёт.", "Just a lesson: the result goes nowhere.") : L("Результат попадёт в ролевую со следующим сообщением.", "The result goes into the story with your next message.")}</small>
            <div class="hp_spell_row">
                <select id="hp_cast_name">${SPELLS.map(([n], i) => [T(n), i]).sort((a, b) => a[0].localeCompare(b[0])).map(([n, i]) => `<option value="${i}">${n}</option>`).join("")}</select>
                <button id="hp_cast">${L("Колдовать", "Cast")}</button>
            </div>
            <div class="hp_tiles">
                <button data-game="potion">${L("Зелья", "Potions")}</button>
                <button data-game="herb">${L("Мандрагора", "Mandrake")}</button>
                <button data-game="stars">${L("Астрономия", "Astronomy")}</button>
                <button id="hp_practice">${L("Случайные чары", "Random spell")}</button>
            </div>
        </div>
        ${data.spell?.pending ? `<div class="hp_status">${data.spell.name ? T(data.spell.name) : L("Урок", "Class")}: ${data.spell.score}%. ${L("Теперь отправь сообщение.", "Now send your message.")}</div>` : ""}
        <label class="hp_check">${L("Тема", "Theme")}</label>
        <select id="hp_theme">${[["colors", L("Цвета факультета", "House colours")], ["off", L("Без перекраски", "No recolouring")]]
            .map(([v, label]) => `<option value="${v}" ${themeMode() === v ? "selected" : ""}>${label}</option>`).join("")}</select>
        <label class="hp_check"><input type="checkbox" id="hp_names" ${ensureSettings().names ? "checked" : ""} /> ${L("Хогвартские названия сверху", "Hogwarts names on the top bar")}</label>
        <label class="hp_check"><input type="checkbox" id="hp_inject" ${ensureSettings().inject !== false ? "checked" : ""} /> ${L("Бот знает факультет, палочку и расписание", "The bot knows your house, wand and timetable")}</label>
    `;

    document.getElementById("hp_resort").addEventListener("click", startQuiz);
    document.getElementById("hp_manual").addEventListener("click", openManualSelect);
    document.getElementById("hp_course_edit").addEventListener("click", openCourseSelect);
    document.getElementById("hp_wand").addEventListener("click", openWandMenu);
    document.getElementById("hp_timetable").addEventListener("click", openTimetable);
    panel.querySelectorAll("[data-shift]").forEach((b) => b.addEventListener("click", () => shiftTime(Number(b.dataset.shift))));
    bindAutoControls();
    document.getElementById("hp_era").addEventListener("click", openEraSelect);
    document.getElementById("hp_points_start").addEventListener("click", openPointsStart);
    document.getElementById("hp_event_roll").addEventListener("click", openEventRoll);
    document.getElementById("hp_events_auto").addEventListener("change", (e) => {
        ensureSettings().eventsAuto = e.target.checked;
        savePoints();
    });
    document.getElementById("hp_sound").addEventListener("change", (e) => {
        ensureSettings().sound = e.target.checked;
        saveSettingsDebounced();
    });
    document.getElementById("hp_infoblock").addEventListener("change", (e) => setInfoblock(e.target.checked));
    document.getElementById("hp_spells").addEventListener("change", (e) => {
        ensureSettings().spells = e.target.checked;
        savePoints();
        setSpellPrompt();
    });
    document.getElementById("hp_cast").addEventListener("click", async () => {
        const spell = SPELLS[document.getElementById("hp_cast_name").value];
        const score = await traceSpell(spell);
        if (score === null || ensureSettings().gameMode === "train") return;
        getChatData().spell = { name: spell[0], score, mishap: mishap("spell", score), pending: true };
        setSpellPrompt();
        savePoints();
    });
    panel.querySelectorAll("[data-game]").forEach((button) => button.addEventListener("click", async () => {
        const recipe = RECIPES[Math.floor(Math.random() * RECIPES.length)];
        const result = await playGame({ kind: button.dataset.game, recipe });
        if (!result || ensureSettings().gameMode === "train") return;
        getChatData().spell = { ...result, pending: true };
        setSpellPrompt();
        savePoints();
    }));
    document.getElementById("hp_practice").addEventListener("click", async () => {
        const spell = SPELLS[Math.floor(Math.random() * SPELLS.length)];
        const score = await traceSpell(spell);
        if (score === null || ensureSettings().gameMode === "train") return;
        getChatData().spell = { name: spell[0], score, mishap: mishap("spell", score), pending: true };
        setSpellPrompt();
        savePoints();
    });
    panel.querySelectorAll("[data-mode]").forEach((button) => button.addEventListener("click", () => {
        ensureSettings().gameMode = button.dataset.mode;
        saveSettingsDebounced();
        renderPanel();
    }));
    document.getElementById("hp_names").addEventListener("change", (e) => {
        ensureSettings().names = e.target.checked;
        savePoints();
    });
    document.getElementById("hp_theme").addEventListener("change", (e) => {
        ensureSettings().theme = e.target.value;
        savePoints();
    });
    document.getElementById("hp_inject").addEventListener("change", (e) => {
        ensureSettings().inject = e.target.checked;
        savePoints();
    });
}

function setCollapsed(collapsed) {
    document.getElementById("house_points_wrapper").classList.toggle("hp_collapsed", collapsed);
    document.getElementById("hp_toggle").textContent = collapsed ? "▸" : "▾";
}

function createPanel() {
    if (!isEnabled()) return;
    if (document.getElementById("house_points_wrapper")) return;

    const wrapper = document.createElement("div");
    wrapper.id = "house_points_wrapper";
    wrapper.innerHTML = `
        <button id="house_points_header">${L("Баллы факультетов", "House Points")} <small>${VERSION}</small> <span id="hp_toggle">▾</span></button>
        <div id="house_points_panel"></div>
        <div id="house_points_controls">
            <button id="hp_reset">${L("Сбросить баллы", "Reset points")}</button>
        </div>
    `;
    document.body.appendChild(wrapper);
    ensureSettings().collapsed ??= window.innerWidth < 700;
    setCollapsed(!!ensureSettings().collapsed);

    document.getElementById("house_points_header").addEventListener("click", () => {
        const settings = ensureSettings();
        settings.collapsed = !settings.collapsed;
        setCollapsed(settings.collapsed);
        saveSettingsDebounced();
    });

    document.getElementById("hp_reset").addEventListener("click", () => {
        if (!confirm(L("Сбросить баллы факультетов для этого чата? (распределение сохранится)", "Reset house points for this chat? (your sorting is kept)"))) return;
        const data = getChatData();
        data.points = emptyScore();
        data.lastAuto = null;
        data.awards = [];
        savePoints();
    });

    renderPanel();
}

// ---------- Manual house selection ----------

function openManualSelect() {
    let modal = document.getElementById("hp_quiz_modal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "hp_quiz_modal";
        document.body.appendChild(modal);
    }

    modal.innerHTML = `
        <div id="hp_quiz_box">
            <div id="hp_quiz_title">${L("Задать факультет вручную", "Set your house")}</div>
            <div id="hp_quiz_question">${L("Выбери факультет напрямую, без теста (например, если он уже известен по сюжету):", "Pick a house without the quiz (for example, if the story has already decided it):")}</div>
            <div id="hp_quiz_options">
                ${HOUSES.map((h) => `<button class="hp_quiz_opt" data-house="${h}" style="border-left:4px solid ${HOUSE_COLORS[h]}">${T(HOUSE_LABELS[h])}</button>`).join("")}
            </div>
            <button id="hp_quiz_cancel">${L("Отмена", "Cancel")}</button>
        </div>
    `;
    modal.querySelectorAll(".hp_quiz_opt").forEach((btn) => {
        btn.addEventListener("click", () => {
            const data = getChatData();
            data.assignedHouse = btn.dataset.house;
            data.autoPromptShown = true;
            savePoints();
            closeQuizModal();
        });
    });
    document.getElementById("hp_quiz_cancel").addEventListener("click", closeQuizModal);
}

// ---------- Course / year selection ----------

function trioCourse() {
    const year = getChatData().year;
    return year ? year - 1990 : TRIO_COURSE;
}

function setRole(role, extra = {}) {
    const data = getChatData();
    // another role means another week, so a hand-edited timetable no longer fits
    if (roleOf(data) !== role || extra.subjects) data.schedule = null;
    Object.assign(data, extra, { role });
    savePoints();
    closeQuizModal();
}

function openCourseSelect() {
    const data = getChatData();
    const modal = getModal();
    modal.innerHTML = `
        <div id="hp_quiz_box">
            <div id="hp_quiz_title">${L("Кто ты в замке?", "Who are you at the castle?")}</div>
            <div id="hp_quiz_options">${Object.entries(ROLES).map(([id, name]) => `<button class="hp_quiz_opt" data-role="${id}">${L(...name)}</button>`).join("")}</div>
            <div class="hp_role_more"></div>
            <button id="hp_quiz_cancel">${L("Отмена", "Cancel")}</button>
        </div>`;
    const more = modal.querySelector(".hp_role_more");
    modal.querySelectorAll("[data-role]").forEach((button) => button.addEventListener("click", () => {
        const role = button.dataset.role;
        if (role === "student") return openYearSelect();
        if (role === "head") return setRole(role);
        if (role === "staff") {
            more.innerHTML = `<input id="hp_job" placeholder="${L("Должность: лесничий, завхоз, библиотекарь…", "Post: gamekeeper, caretaker, librarian…")}" value="${esc(data.job || "")}" /><button id="hp_role_save">${L("Задать", "Set")}</button>`;
            more.querySelector("#hp_role_save").addEventListener("click", () => setRole(role, { job: more.querySelector("#hp_job").value.trim() }));
            return;
        }
        more.innerHTML = `<div>${L("Что преподаёшь?", "What do you teach?")}</div>
            <div class="hp_subjects">${SUBJECTS.map(([ru, en]) => `<button type="button" data-subject="${ru}" aria-pressed="${!!data.subjects?.includes(ru)}">${L(ru, en)}</button>`).join("")}</div>
            <button id="hp_role_save">${L("Задать", "Set")}</button>`;
        more.querySelectorAll("[data-subject]").forEach((chip) => chip.addEventListener("click", () => {
            chip.setAttribute("aria-pressed", chip.getAttribute("aria-pressed") !== "true");
        }));
        more.querySelector("#hp_role_save").addEventListener("click", () => {
            const subjects = [...more.querySelectorAll('[data-subject][aria-pressed="true"]')].map((chip) => chip.dataset.subject);
            if (subjects.length) setRole(role, { subjects });
        });
    }));
    modal.querySelector("#hp_quiz_cancel").addEventListener("click", closeQuizModal);
}

function openYearSelect() {
    let modal = document.getElementById("hp_quiz_modal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "hp_quiz_modal";
        document.body.appendChild(modal);
    }

    modal.innerHTML = `
        <div id="hp_quiz_box">
            <div id="hp_quiz_title">${L("Курс обучения", "School year")}</div>
            <div id="hp_quiz_question">${L("Выбери, какой курс идёт в этом чате:", "Choose the year for this chat:")}</div>
            <div id="hp_quiz_options">
                <button class="hp_quiz_opt" id="hp_course_trio">${L("Как у золотой троицы", "Same as the Golden Trio")} (${L(`${trioCourse()} курс`, `year ${trioCourse()}`)})</button>
                <button class="hp_quiz_opt" id="hp_course_custom_toggle">${L("Свой курс", "Custom year")}</button>
            </div>
            <div id="hp_course_custom_row" style="display:none;">
                <input id="hp_course_input" type="number" min="1" max="7" placeholder="1-7" />
                <button id="hp_course_custom_confirm">${L("Задать", "Set")}</button>
            </div>
            <button id="hp_quiz_cancel">${L("Отмена", "Cancel")}</button>
        </div>
    `;

    if (trioCourse() < 1 || trioCourse() > 7) document.getElementById("hp_course_trio").remove();
    document.getElementById("hp_course_trio")?.addEventListener("click", () => {
        const data = getChatData();
        if (roleOf(data) !== "student") data.schedule = null;
        data.role = "student";
        data.course = trioCourse();
        data.courseMode = "trio";
        savePoints();
        closeQuizModal();
    });

    document.getElementById("hp_course_custom_toggle").addEventListener("click", () => {
        document.getElementById("hp_course_custom_row").style.display = "flex";
    });

    document.getElementById("hp_course_custom_confirm").addEventListener("click", () => {
        const input = document.getElementById("hp_course_input");
        const value = parseInt(input.value, 10);
        if (!Number.isInteger(value) || value < 1 || value > 7) {
            input.style.borderColor = "#c0392b";
            return;
        }
        const data = getChatData();
        if (roleOf(data) !== "student") data.schedule = null;
        data.role = "student";
        data.course = value;
        data.courseMode = "custom";
        savePoints();
        closeQuizModal();
    });

    document.getElementById("hp_quiz_cancel").addEventListener("click", closeQuizModal);
}

// ---------- Auto-prompt on a fresh, unsorted chat ----------

function maybeAutoStartQuiz() {
    if (!isEnabled()) return;
    const data = getChatData();
    if (data.assignedHouse || data.autoPromptShown) return;
    if (document.getElementById("hp_quiz_modal")) return; // something is already open

    data.autoPromptShown = true;
    saveSettingsDebounced();

    setTimeout(() => {
        // re-check: the user may have manually sorted in the meantime
        const freshData = getChatData();
        if (isEnabled() && !freshData.assignedHouse) {
            startQuiz();
        }
    }, 900);
}

// ---------- Sorting Hat quiz ----------

let quizState = null;

function closeQuizModal() {
    const modal = document.getElementById("hp_quiz_modal");
    if (modal) modal.remove();
    quizState = null;
}

function startQuiz() {
    const deck = shuffle(QUIZ_QUESTIONS).map((q) => ({ text: q.text, options: shuffle(q.options) }));
    quizState = { step: 0, scores: emptyScore(), deck, total: QUIZ_LENGTH };
    renderQuizModal();
}

function renderQuizModal() {
    let modal = document.getElementById("hp_quiz_modal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "hp_quiz_modal";
        document.body.appendChild(modal);
    }

    if (quizState.step < quizState.total) {
        const q = quizState.deck[quizState.step];
        modal.innerHTML = `
            <div id="hp_quiz_box">
                <div id="hp_quiz_title">${L("Распределяющая Шляпа — вопрос", "The Sorting Hat, question")} ${quizState.step + 1} ${L("из", "of")} ${quizState.total}</div>
                <div id="hp_quiz_question">${T(q.text)}</div>
                <div id="hp_quiz_options">
                    ${q.options.map((opt, idx) => `<button class="hp_quiz_opt" data-idx="${idx}">${T(opt.text)}</button>`).join("")}
                </div>
                <button id="hp_quiz_cancel">${L("Отмена", "Cancel")}</button>
            </div>
        `;
        modal.querySelectorAll(".hp_quiz_opt").forEach((btn) => {
            btn.addEventListener("click", () => {
                const idx = parseInt(btn.dataset.idx, 10);
                const weights = q.options[idx].weights;
                Object.keys(weights).forEach((house) => {
                    quizState.scores[house] = (quizState.scores[house] || 0) + weights[house];
                });
                quizState.step += 1;
                renderQuizModal();
            });
        });
        document.getElementById("hp_quiz_cancel").addEventListener("click", closeQuizModal);
        return;
    }

    const maxScore = Math.max(...HOUSES.map((h) => quizState.scores[h]));
    const topHouses = HOUSES.filter((h) => quizState.scores[h] === maxScore);

    // a tie: the Hat asks one more question, and picks by itself if the deck runs out
    if (topHouses.length > 1 && quizState.total < quizState.deck.length) {
        quizState.total += 1;
        renderQuizModal();
        return;
    }
    revealHouse(shuffle(topHouses)[0]);
}

function revealHouse(house) {
    const data = getChatData();
    data.assignedHouse = house;
    savePoints();

    const modal = document.getElementById("hp_quiz_modal");
    modal.innerHTML = `
        <div id="hp_quiz_box" style="border-color:${HOUSE_COLORS[house]}">
            <div id="hp_quiz_title">${L("Решение Шляпы", "The Hat decides")}</div>
            <div id="hp_quiz_reveal">${T(HOUSE_REVEAL_TEXT[house])}</div>
            <button id="hp_quiz_close">${L("Дальше", "Next")}</button>
        </div>
    `;
    document.getElementById("hp_quiz_close").addEventListener("click", openPointsStart);
}

jQuery(async () => {
    ensureSettings();
    createSwitch();
    createPanel();
    maybeAutoStartQuiz();
    document.addEventListener("pointermove", wandTrail, { passive: true });

    eventSource.on(event_types.CHARACTER_MESSAGE_RENDERED, (messageId) => {
        extractInfo(messageId);
        onMessageRendered(messageId);
        stampInfo(messageId);
    });
    // cards are not part of the message, so they are drawn again whenever the chat is redrawn
    for (const type of ["CHAT_CHANGED", "MESSAGE_SWIPED", "MESSAGE_UPDATED", "MESSAGE_EDITED", "MESSAGE_DELETED", "MORE_MESSAGES_LOADED"]) {
        if (event_types[type]) eventSource.on(event_types[type], () => setTimeout(renderAllInfo, 100));
    }
    setTimeout(renderAllInfo, 500);

    eventSource.on(event_types.MESSAGE_SENT, onUserSpell);
    eventSource.on(event_types.GENERATION_STARTED, onGenerationStarted);
    eventSource.on(event_types.CHARACTER_MESSAGE_RENDERED, onNpcSpell);
    eventSource.on(event_types.CHAT_CHANGED, () => {
        renderPanel();
        maybeAutoStartQuiz();
    });
});
