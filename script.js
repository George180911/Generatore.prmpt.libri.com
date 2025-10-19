let data = {}; // Struttura dati: { capitolo: [sottocapitoli] }

window.onload = function() {
    // Carica dati da localStorage
    const savedBookName = localStorage.getItem('bookname');
    if (savedBookName) {
        document.getElementById('bookname').value = savedBookName;
    }

    const savedData = JSON.parse(localStorage.getItem('chaptersWithSub') || '{}');
    if (Object.keys(savedData).length > 0) {
        data = savedData;
        populateChapterList();
    }

    // Sincronizza selezioni salvate
    const savedChapter = localStorage.getItem('selectedChapter');
    const savedSubchapter = localStorage.getItem('selectedSubchapter');

    // Eventi
    const bookInput = document.getElementById('bookname');
    const chapterSelect = document.getElementById('chapterList');
    const subchapterSelect = document.getElementById('subchapterList');
    const wordsInput = document.getElementById('words');

    bookInput.addEventListener('input', () => {
        localStorage.setItem('bookname', bookInput.value);
        updatePreviewPrompt();
    });

    document.getElementById('parseBtn').addEventListener('click', () => {
        const rawText = document.getElementById('chapterInputArea').value.trim();
        parseChapters(rawText);
        saveData();
        populateChapterList();

        // Aggiorna selezione se precedente salvata esiste
        if (savedChapter && data[savedChapter]) {
            chapterSelect.value = savedChapter;
            populateSubchapterList(savedChapter);
            if (savedSubchapter && data[savedChapter].includes(savedSubchapter)) {
                subchapterSelect.value = savedSubchapter;
            }
        } else {
            chapterSelect.selectedIndex = 0;
            populateSubchapterList(chapterSelect.value);
        }
        updatePreviewPrompt();
    });

    chapterSelect.addEventListener('change', () => {
        const selectedChapter = chapterSelect.value;
        localStorage.setItem('selectedChapter', selectedChapter);
        populateSubchapterList(selectedChapter);
        updatePreviewPrompt();
    });

    subchapterSelect.addEventListener('change', () => {
        localStorage.setItem('selectedSubchapter', subchapterSelect.value);
        updatePreviewPrompt();
    });

    wordsInput.addEventListener('input', updatePreviewPrompt);

    // Seleziona valori salvati all'avvio
    if (savedChapter && data[savedChapter]) {
        chapterSelect.value = savedChapter;
        populateSubchapterList(savedChapter);
        if (savedSubchapter && data[savedChapter].includes(savedSubchapter)) {
            subchapterSelect.value = savedSubchapter;
        }
    } else if(chapterSelect.options.length > 0) {
        chapterSelect.selectedIndex = 0;
        populateSubchapterList(chapterSelect.value);
    }
    updatePreviewPrompt();
};

function parseChapters(text) {
    data = {}; // Reset dati

    if (!text) return;

    let lines = text.split('\n');
    let currentChapter = null;

    for (let line of lines) {
        line = line.trim();
        if (!line) continue;

        // Considera il formato "Chapter <numero>" case insensitive
        if (/^Chapter\s+\d+/i.test(line)) {
            currentChapter = line;
            data[currentChapter] = [];
        }
        else if (currentChapter) {
            data[currentChapter].push(line);
        }
    }
}

function populateChapterList() {
    const chapterList = document.getElementById('chapterList');
    chapterList.innerHTML = '';

    for (let chapter in data) {
        let option = document.createElement('option');
        option.value = chapter;
        option.textContent = chapter;
        chapterList.appendChild(option);
    }
}

function populateSubchapterList(chapter = '') {
    const subList = document.getElementById('subchapterList');
    subList.innerHTML = '';

    if (!chapter || !data[chapter]) return;

    for (let sub of data[chapter]) {
        let option = document.createElement('option');
        option.value = sub;
        option.textContent = sub;
        subList.appendChild(option);
    }
    if(subList.options.length > 0) subList.selectedIndex = 0;
}

function saveData() {
    localStorage.setItem('chaptersWithSub', JSON.stringify(data));
}

function generatePrompt() {
    const bookname = document.getElementById('bookname').value.trim();
    const chapter = document.getElementById('chapterList').value.trim();
    const subchapter = document.getElementById('subchapterList').value.trim();
    const words = document.getElementById('words').value.trim();

    clearValidationMessage();

    if (!bookname) {
        showValidationMessage('Per favore, inserisci il nome del libro.');
        return;
    }
    if (!chapter) {
        showValidationMessage('Per favore, seleziona un capitolo.');
        return;
    }
    if (!subchapter) {
        showValidationMessage('Per favore, seleziona un sottocapitolo.');
        return;
    }
    if (!words || isNaN(words) || words < 10) {
        showValidationMessage('Per favore, inserisci un numero minimo di parole valido (almeno 10).');
        return;
    }

    const prompt = composePrompt(bookname, chapter, subchapter, words);
    document.getElementById('output').value = prompt;
}

function composePrompt(bookname, chapter, subchapter, words) {
    return `Nel libro "${bookname}", voglio che tu sia il miglior scrittore del mercato americano e scriva il sottocapitolo "${subchapter}" del capitolo "${chapter}". ` +
        `Utilizzate almeno ${words} parole per punto! Non dovete essere ripetitivi, non dovete essere meccanici, ` +
        `assumete un linguaggio che abbia uno stile accessibile, umano e autentico. Evitare gli elenchi puntati. ` +
        `Usate i sottotitoli, se necessario, per rendere il testo più chiaro e pulito. ` +
        `Evitare di citare argomenti trattati in altri capitoli o che saranno trattati in altri capitoli. ` +
        `Vi ho chiesto di usare ${words} parole per scrivere il il sottocapitolo "${subchapter}" del capitolo "${chapter}"; ` +
        `se avete bisogno di esempi per raggiungere il numero richiesto, potete usarli solo se hanno un senso logico e completano il punto. ` +
        `Impegnati anche a superare il rilevatore di IAT.`;
}

function updatePreviewPrompt() {
    const bookname = document.getElementById('bookname').value.trim();
    const chapter = document.getElementById('chapterList').value.trim();
    const subchapter = document.getElementById('subchapterList').value.trim();
    const words = document.getElementById('words').value.trim();

    if (bookname && chapter && subchapter && words && !isNaN(words) && words >= 10) {
        const preview = composePrompt(bookname, chapter, subchapter, words);
        document.getElementById('output').value = preview;
        clearValidationMessage();
    } else {
        document.getElementById('output').value = '';
    }
}

function showValidationMessage(msg) {
    let messageElem = document.getElementById('validationMessage');
    if (!messageElem) {
        messageElem = document.createElement('div');
        messageElem.id = 'validationMessage';
        messageElem.style.color = 'red';
        messageElem.style.marginTop = '0.5rem';
        document.getElementById('output').parentNode.insertBefore(messageElem, document.getElementById('output'));
    }
    messageElem.textContent = msg;
}

function clearValidationMessage() {
    const messageElem = document.getElementById('validationMessage');
    if (messageElem) {
        messageElem.textContent = '';
    }
}
