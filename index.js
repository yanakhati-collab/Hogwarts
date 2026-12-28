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

const HOUSE_GEMS = {
    gryffindor: "#c2283a",
    slytherin: "#2f9e62",
    ravenclaw: "#3d6fd1",
    hufflepuff: "#e8b72e",
};

const HOUSE_SHORT = { gryffindor: "Гриф", slytherin: "Слиз", ravenclaw: "Когт", hufflepuff: "Пуфф" };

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
    return [WOODS[wood], CORES[core]].filter(Boolean).join("; ");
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
            <b>${esc(wand.wood)}, ${esc(wand.core.toLowerCase())}</b>
            <div>${esc(wand.length)} дюймов, ${esc(wand.flex)}</div>
            <p>${esc(wand.trait)}</p>
        </div>` : "";
    modal.innerHTML = `
        <div id="hp_quiz_box">
            <div id="hp_quiz_title">Волшебная палочка</div>
            ${card || `<div id="hp_quiz_question">Палочки пока нет. Пусть её подберёт Олливандер, или опиши свою.</div>`}
            <div id="hp_quiz_options">
                <button class="hp_quiz_opt" id="hp_wand_test">Подобрать у Олливандера</button>
                <button class="hp_quiz_opt" id="hp_wand_edit">${wand ? "Изменить" : "Указать самой"}</button>
                ${wand ? `<button class="hp_quiz_opt" id="hp_wand_remove">Убрать палочку</button>` : ""}
            </div>
            <button id="hp_quiz_cancel">Закрыть</button>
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
            <div id="hp_quiz_title">У Олливандера, ${step + 1} из ${WAND_QUESTIONS.length}</div>
            <div id="hp_quiz_question">${q.text}</div>
            <div id="hp_quiz_options">
                ${q.options.map(([text], i) => `<button class="hp_quiz_opt" data-idx="${i}">${text}</button>`).join("")}
            </div>
            <button id="hp_quiz_cancel">Отмена</button>
        </div>`;
    modal.querySelectorAll(".hp_quiz_opt").forEach((btn) => {
        btn.addEventListener("click", () => wandStep(step + 1, { ...result, ...q.options[btn.dataset.idx][1] }));
    });
    document.getElementById("hp_quiz_cancel").addEventListener("click", closeQuizModal);
}

function openWandForm() {
    const w = getChatData().wand || { wood: "", core: "", length: "11", flex: "упругая", trait: "" };
    const list = (id, items) => `<datalist id="${id}">${items.map((i) => `<option value="${i}"></option>`).join("")}</datalist>`;
    const modal = getModal();
    modal.innerHTML = `
        <div id="hp_quiz_box">
            <div id="hp_quiz_title">Своя палочка</div>
            <label>Древесина<input id="hp_w_wood" list="hp_l_wood" value="${esc(w.wood)}" placeholder="выбери или впиши свою" /></label>
            <label>Сердцевина<input id="hp_w_core" list="hp_l_core" value="${esc(w.core)}" placeholder="выбери или впиши свою" /></label>
            <label>Длина в дюймах<input id="hp_w_length" value="${esc(w.length)}" /></label>
            <label>Гибкость<input id="hp_w_flex" list="hp_l_flex" value="${esc(w.flex)}" /></label>
            <label>Особенность<textarea id="hp_w_trait" rows="4" placeholder="Например: искрит, когда хозяйка врёт. Если оставить пустым, подставится по древесине и сердцевине">${esc(w.trait)}</textarea></label>
            ${list("hp_l_wood", Object.keys(WOODS))}${list("hp_l_core", Object.keys(CORES))}${list("hp_l_flex", FLEXES)}
            <div class="hp_actions">
                <button id="hp_w_save">Сохранить палочку</button>
                <button id="hp_quiz_cancel">Отмена</button>
            </div>
        </div>`;
    document.getElementById("hp_w_save").addEventListener("click", () => {
        const val = (id) => document.getElementById(id).value.trim();
        const wood = val("hp_w_wood");
        const core = val("hp_w_core");
        if (!wood || !core) {
            document.getElementById(wood ? "hp_w_core" : "hp_w_wood").focus();
            return;
        }
        getChatData().wand = {
            wood, core,
            length: val("hp_w_length") || "11",
            flex: val("hp_w_flex") || "упругая",
            trait: val("hp_w_trait") || defaultTrait(wood, core),
        };
        savePoints();
        openWandMenu();
    });
    document.getElementById("hp_quiz_cancel").addEventListener("click", openWandMenu);
}

// Tell the model about the character's house, year and wand
function updatePrompt() {
    const settings = ensureSettings();
    const data = getChatData();
    const lines = [];
    if (settings.inject !== false) {
        if (data.assignedHouse) lines.push(`Факультет {{user}}: ${HOUSE_LABELS[data.assignedHouse]}.`);
        lines.push(`Курс: ${data.course}.`);
        const w = data.wand;
        if (w) lines.push(`Палочка {{user}}: ${w.wood}, ${w.core}, ${w.length} дюймов, ${w.flex}. Особенность: ${w.trait}.`);
    }
    getContext().setExtensionPrompt(PROMPT_KEY, lines.join("\n"), 1, 4);
}

// ---------- Panel ----------

function renderPanel() {
    updatePrompt();
    const panel = document.getElementById("house_points_panel");
    if (!panel) return;
    const data = getChatData();
    const house = data.assignedHouse;
    const max = Math.max(50, ...HOUSES.map((h) => data.points[h]));

    const glasses = HOUSES.map((h) => {
        const fill = Math.max(0, Math.min(100, (data.points[h] / max) * 100));
        return `
        <div class="hp_glass${h === house ? " hp_mine" : ""}" style="--gem:${HOUSE_GEMS[h]}" title="${HOUSE_LABELS[h]}">
            <span class="hp-score">${data.points[h]}</span>
            <div class="hp_tube"><div class="hp_gems" style="height:${fill}%"></div></div>
            <span class="hp-name">${HOUSE_SHORT[h]}</span>
        </div>`;
    }).join("");

    const wand = data.wand;
    panel.innerHTML = `
        <div id="hp_glasses">${glasses}</div>
        <div class="hp_line">
            <span>${house ? HOUSE_LABELS[house] : "Факультет не выбран"}</span>
            <span><button id="hp_resort" title="Тест Шляпы">🎩</button><button id="hp_manual" title="Выбрать факультет вручную">✎</button></span>
        </div>
        <div class="hp_line">
            <span>${data.course} курс <small>${data.courseMode === "trio" ? "как у трио" : "свой"}</small></span>
            <button id="hp_course_edit" title="Изменить курс">✎</button>
        </div>
        <div class="hp_line">
            <span>${wand ? `${esc(wand.wood)}, ${esc(wand.core.toLowerCase())}` : "Палочка не выбрана"}${wand ? `<small class="hp_trait">${esc(wand.trait)}</small>` : ""}</span>
            <button id="hp_wand" title="Волшебная палочка">🪄</button>
        </div>
        <label class="hp_check"><input type="checkbox" id="hp_inject" ${ensureSettings().inject !== false ? "checked" : ""} /> Бот знает факультет, курс и палочку</label>
    `;

    document.getElementById("hp_resort").addEventListener("click", startQuiz);
    document.getElementById("hp_manual").addEventListener("click", openManualSelect);
    document.getElementById("hp_course_edit").addEventListener("click", openCourseSelect);
    document.getElementById("hp_wand").addEventListener("click", openWandMenu);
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
    if (document.getElementById("house_points_wrapper")) return;

    const wrapper = document.createElement("div");
    wrapper.id = "house_points_wrapper";
    wrapper.innerHTML = `
        <button id="house_points_header">Баллы факультетов <span id="hp_toggle">▾</span></button>
        <div id="house_points_panel"></div>
        <div id="house_points_controls">
            <button id="hp_reset">Сбросить баллы</button>
        </div>
    `;
    document.body.appendChild(wrapper);
    setCollapsed(!!ensureSettings().collapsed);

    document.getElementById("house_points_header").addEventListener("click", () => {
        const settings = ensureSettings();
        settings.collapsed = !settings.collapsed;
        setCollapsed(settings.collapsed);
        saveSettingsDebounced();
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
            <div id="hp_quiz_title">Задать факультет вручную</div>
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
            <div id="hp_quiz_title">Курс обучения</div>
            <div id="hp_quiz_question">Выбери, какой курс идёт в этом чате:</div>
            <div id="hp_quiz_options">
                <button class="hp_quiz_opt" id="hp_course_trio">Как у основной троицы (${TRIO_COURSE} курс)</button>
                <button class="hp_quiz_opt" id="hp_course_custom_toggle">Свой курс</button>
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
                <div id="hp_quiz_title">Сортировочная Шляпа — вопрос ${quizState.step + 1} из ${QUIZ_QUESTIONS.length}</div>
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
            <div id="hp_quiz_title">Шляпа колеблется...</div>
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
            <div id="hp_quiz_title">Решение Шляпы</div>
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
