import { extension_settings, getContext } from "../../../extensions.js";
import { saveSettingsDebounced, eventSource, event_types } from "../../../../script.js";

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

const HOUSE_REVEAL_TEXT = {
    gryffindor: "Храбрость, что не ведает сомнений... Тебе одна дорога — в ГРИФФИНДОР!",
    slytherin: "Хитрый ум, ясная цель, никаких лишних сантиментов... Твой дом — СЛИЗЕРИН!",
    ravenclaw: "Разум, что ищет не власти, а понимания... Добро пожаловать в КОГТЕВРАН!",
    hufflepuff: "Верность, что не меняется от выгоды... Таким, как ты, рады в ПУФФЕНДУЕ!",
};

const HOUSE_TIEBREAK_OPTION = {
    gryffindor: "Встретить испытание лицом к лицу, не отступая",
    slytherin: "Найти обходной путь, который даст преимущество",
    ravenclaw: "Сначала разобраться, в чём вообще суть испытания",
    hufflepuff: "Пройти испытание так, чтобы никто не пострадал",
};

// Matches: [GRYFFINDOR+10]  [Slytherin -5]  [RAVENCLAW: +15]  [hufflepuff:-3]
const TAG_REGEX = /\[\s*(gryffindor|slytherin|ravenclaw|hufflepuff)\s*:?\s*([+-]\s*\d+)\s*\]/gi;

// Matches the setting from the lorebook: golden trio on their penultimate (6th) year
const TRIO_COURSE = 6;

const QUIZ_QUESTIONS = [
    {
        text: "Тебя разбудили ночью криком «Пожар!» в соседней комнате. Твои действия?",
        options: [
            { text: "Бросаюсь туда немедленно, разбираться буду потом", weights: { gryffindor: 3 } },
            { text: "Сначала соображаю, чем и как тушить, чтобы не навредить сильнее", weights: { ravenclaw: 2, slytherin: 1 } },
            { text: "Поднимаю всех соседей и организую порядок эвакуации", weights: { hufflepuff: 3 } },
            { text: "Замечаю, что все отвлечены, и думаю, как это обратить себе на пользу", weights: { slytherin: 3 } },
        ],
    },
    {
        text: "Тебе предложили отличную возможность, но она требует нарушить одно важное правило. Что делаешь?",
        options: [
            { text: "Нарушаю не раздумывая, если цель того стоит", weights: { gryffindor: 2, slytherin: 1 } },
            { text: "Ищу способ добиться того же результата, не нарушая правил", weights: { hufflepuff: 2, ravenclaw: 1 } },
            { text: "Взвешиваю, что получу и чем рискую, прежде чем решать", weights: { slytherin: 3 } },
            { text: "Отказываюсь — правила есть правила", weights: { hufflepuff: 3 } },
        ],
    },
    {
        text: "Что тебя сильнее всего мотивирует в учёбе и делах?",
        options: [
            { text: "Доказать, что я могу то, что считается невозможным", weights: { gryffindor: 3 } },
            { text: "Понять, как всё устроено, просто потому что интересно", weights: { ravenclaw: 3 } },
            { text: "Добиться признанного статуса и влияния", weights: { slytherin: 3 } },
            { text: "Быть полезным тем, кто рядом", weights: { hufflepuff: 3 } },
        ],
    },
    {
        text: "Друг совершил серьёзную ошибку и просит прикрыть его перед преподавателем. Твоя реакция?",
        options: [
            { text: "Прикрываю — разберёмся между собой, чужих в это не впутываем", weights: { gryffindor: 1, slytherin: 2 } },
            { text: "Помогаю ему признаться и пройти через последствия вместе", weights: { hufflepuff: 3 } },
            { text: "Сначала узнаю все детали истории, потом решаю", weights: { ravenclaw: 3 } },
            { text: "Прикрою, но запомню это как его должок передо мной", weights: { slytherin: 3 } },
        ],
    },
    {
        text: "В библиотеке ты находишь книгу с явно опасными тёмными заклинаниями. Что делаешь?",
        options: [
            { text: "Сдаю преподавателю — ей тут не место", weights: { hufflepuff: 2, gryffindor: 1 } },
            { text: "Внимательно изучаю её из чистого любопытства, аккуратно", weights: { ravenclaw: 3 } },
            { text: "Забираю себе — такое знание однажды может пригодиться", weights: { slytherin: 3 } },
            { text: "Пробую одно из заклинаний прямо там же, рискуя", weights: { gryffindor: 3 } },
        ],
    },
    {
        text: "Как ты реагируешь, если тебя публично унизили при всех?",
        options: [
            { text: "Отвечаю сразу и открыто, при свидетелях", weights: { gryffindor: 3 } },
            { text: "Молча строю план, как ответить так, чтобы это запомнили надолго", weights: { slytherin: 3 } },
            { text: "Разбираюсь, что вообще произошло и почему, прежде чем реагировать", weights: { ravenclaw: 3 } },
            { text: "Ухожу — не вижу смысла в публичном конфликте", weights: { hufflepuff: 3 } },
        ],
    },
];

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
    return settings.chats[chatId];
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

function stripAndApplyTags(messageText) {
    let found = false;
    const cleaned = messageText.replace(TAG_REGEX, (match, house, deltaStr) => {
        found = true;
        const delta = parseInt(deltaStr.replace(/\s+/g, ""), 10);
        applyDelta(house.toLowerCase(), delta);
        return "";
    });
    return { cleaned: cleaned.replace(/[ \t]+\n/g, "\n").trim(), found };
}

function onMessageRendered(messageId) {
    const context = getContext();
    const message = context.chat[messageId];
    if (!message || message.is_user) return;
    if (message.extra && message.extra.house_points_processed) return;
    if (typeof message.mes !== "string") return;

    const { cleaned, found } = stripAndApplyTags(message.mes);
    if (!found) return;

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

// ---------- Panel ----------

function renderPanel() {
    const panel = document.getElementById("house_points_panel");
    if (!panel) return;
    const data = getChatData();

    const houseBanner = data.assignedHouse
        ? `<div class="hp-assigned" style="border-left-color:${HOUSE_COLORS[data.assignedHouse]}">
               Твой факультет: <b>${HOUSE_LABELS[data.assignedHouse]}</b>
               <button id="hp_resort" title="Пройти тест заново">🎩</button>
               <button id="hp_manual" title="Задать вручную">✍</button>
           </div>`
        : `<div class="hp-assigned hp-unsorted">
               Факультет не определён
               <button id="hp_resort">🎩 Тест</button>
               <button id="hp_manual">✍ Вручную</button>
           </div>`;

    const courseBanner = `
        <div class="hp-assigned">
            Курс: <b>${data.course}</b> <span class="hp-course-mode">${data.courseMode === "trio" ? "(как у трио)" : "(свой)"}</span>
            <button id="hp_course_edit" title="Изменить курс">✎</button>
        </div>
    `;

    const rows = HOUSES.map((h) => `
        <div class="hp-row" style="border-left-color:${HOUSE_COLORS[h]}">
            <span class="hp-name">${HOUSE_LABELS[h]}</span>
            <span class="hp-score">${data.points[h]}</span>
        </div>
    `).join("");

    panel.innerHTML = houseBanner + courseBanner + rows;

    const resortBtn = document.getElementById("hp_resort");
    if (resortBtn) {
        resortBtn.addEventListener("click", () => startQuiz());
    }

    const manualBtn = document.getElementById("hp_manual");
    if (manualBtn) {
        manualBtn.addEventListener("click", () => openManualSelect());
    }

    const courseBtn = document.getElementById("hp_course_edit");
    if (courseBtn) {
        courseBtn.addEventListener("click", () => openCourseSelect());
    }
}

function createPanel() {
    if (document.getElementById("house_points_wrapper")) return;

    const wrapper = document.createElement("div");
    wrapper.id = "house_points_wrapper";
    wrapper.innerHTML = `
        <div id="house_points_header">🏆 Баллы факультетов <span id="hp_toggle">▾</span></div>
        <div id="house_points_panel"></div>
        <div id="house_points_controls">
            <button id="hp_reset">Сбросить баллы</button>
        </div>
    `;
    document.body.appendChild(wrapper);

    document.getElementById("house_points_header").addEventListener("click", () => {
        const panel = document.getElementById("house_points_panel");
        const controls = document.getElementById("house_points_controls");
        const collapsed = panel.style.display === "none";
        panel.style.display = collapsed ? "flex" : "none";
        controls.style.display = collapsed ? "block" : "none";
        document.getElementById("hp_toggle").textContent = collapsed ? "▾" : "▸";
    });

    document.getElementById("hp_reset").addEventListener("click", () => {
        if (!confirm("Сбросить баллы факультетов для этого чата? (распределение сохранится)")) return;
        const data = getChatData();
        data.points = emptyScore();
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
            <div id="hp_quiz_title">✍ Задать факультет вручную</div>
            <div id="hp_quiz_question">Выбери факультет напрямую, без теста (например, если он уже известен по сюжету):</div>
            <div id="hp_quiz_options">
                ${HOUSES.map((h) => `<button class="hp_quiz_opt" data-house="${h}" style="border-left:4px solid ${HOUSE_COLORS[h]}">${HOUSE_LABELS[h]}</button>`).join("")}
            </div>
            <button id="hp_quiz_cancel">Отмена</button>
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

function openCourseSelect() {
    let modal = document.getElementById("hp_quiz_modal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "hp_quiz_modal";
        document.body.appendChild(modal);
    }

    modal.innerHTML = `
        <div id="hp_quiz_box">
            <div id="hp_quiz_title">✎ Курс обучения</div>
            <div id="hp_quiz_question">Выбери, какой курс идёт в этом чате:</div>
            <div id="hp_quiz_options">
                <button id="hp_course_trio">Как у основной троицы (${TRIO_COURSE} курс)</button>
                <button id="hp_course_custom_toggle">Свой курс</button>
            </div>
            <div id="hp_course_custom_row" style="display:none;">
                <input id="hp_course_input" type="number" min="1" max="7" placeholder="1-7" />
                <button id="hp_course_custom_confirm">Задать</button>
            </div>
            <button id="hp_quiz_cancel">Отмена</button>
        </div>
    `;

    document.getElementById("hp_course_trio").addEventListener("click", () => {
        const data = getChatData();
        data.course = TRIO_COURSE;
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
        data.course = value;
        data.courseMode = "custom";
        savePoints();
        closeQuizModal();
    });

    document.getElementById("hp_quiz_cancel").addEventListener("click", closeQuizModal);
}

// ---------- Auto-prompt on a fresh, unsorted chat ----------

function maybeAutoStartQuiz() {
    const data = getChatData();
    if (data.assignedHouse || data.autoPromptShown) return;
    if (document.getElementById("hp_quiz_modal")) return; // something is already open

    data.autoPromptShown = true;
    saveSettingsDebounced();

    setTimeout(() => {
        // re-check: the user may have manually sorted in the meantime
        const freshData = getChatData();
        if (!freshData.assignedHouse) {
            startQuiz();
        }
    }, 900);
}

// ---------- Sorting quiz ----------

let quizState = null;

function closeQuizModal() {
    const modal = document.getElementById("hp_quiz_modal");
    if (modal) modal.remove();
    quizState = null;
}

function startQuiz() {
    quizState = { step: 0, scores: emptyScore(), tiebreakRound: 0 };
    renderQuizModal();
}

function renderQuizModal() {
    let modal = document.getElementById("hp_quiz_modal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "hp_quiz_modal";
        document.body.appendChild(modal);
    }

    if (quizState.step < QUIZ_QUESTIONS.length) {
        const q = QUIZ_QUESTIONS[quizState.step];
        modal.innerHTML = `
            <div id="hp_quiz_box">
                <div id="hp_quiz_title">🎩 Сортировочная Шляпа — вопрос ${quizState.step + 1} из ${QUIZ_QUESTIONS.length}</div>
                <div id="hp_quiz_question">${q.text}</div>
                <div id="hp_quiz_options">
                    ${q.options.map((opt, idx) => `<button class="hp_quiz_opt" data-idx="${idx}">${opt.text}</button>`).join("")}
                </div>
                <button id="hp_quiz_cancel">Отмена</button>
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

    if (topHouses.length === 1) {
        revealHouse(topHouses[0]);
        return;
    }

    quizState.tiebreakRound += 1;
    if (quizState.tiebreakRound > 3) {
        revealHouse(topHouses[0]);
        return;
    }

    modal.innerHTML = `
        <div id="hp_quiz_box">
            <div id="hp_quiz_title">🎩 Шляпа колеблется...</div>
            <div id="hp_quiz_question">Непросто... Последний вопрос: как ты встретишь по-настоящему сложное испытание?</div>
            <div id="hp_quiz_options">
                ${topHouses.map((h) => `<button class="hp_quiz_opt" data-house="${h}">${HOUSE_TIEBREAK_OPTION[h]}</button>`).join("")}
            </div>
            <button id="hp_quiz_cancel">Отмена</button>
        </div>
    `;
    modal.querySelectorAll(".hp_quiz_opt").forEach((btn) => {
        btn.addEventListener("click", () => {
            const chosenHouse = btn.dataset.house;
            quizState.scores[chosenHouse] += 1;
            renderQuizModal();
        });
    });
    document.getElementById("hp_quiz_cancel").addEventListener("click", closeQuizModal);
}

function revealHouse(house) {
    const data = getChatData();
    data.assignedHouse = house;
    savePoints();

    const modal = document.getElementById("hp_quiz_modal");
    modal.innerHTML = `
        <div id="hp_quiz_box" style="border-color:${HOUSE_COLORS[house]}">
            <div id="hp_quiz_title">🎩 Решение Шляпы</div>
            <div id="hp_quiz_reveal">${HOUSE_REVEAL_TEXT[house]}</div>
            <button id="hp_quiz_close">Закрыть</button>
        </div>
    `;
    document.getElementById("hp_quiz_close").addEventListener("click", closeQuizModal);
}

jQuery(async () => {
    ensureSettings();
    createPanel();
    maybeAutoStartQuiz();

    eventSource.on(event_types.CHARACTER_MESSAGE_RENDERED, (messageId) => {
        onMessageRendered(messageId);
    });

    eventSource.on(event_types.CHAT_CHANGED, () => {
        renderPanel();
        maybeAutoStartQuiz();
    });
});
