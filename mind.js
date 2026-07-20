// Powered by WANG CONG 2026.7.18

window.MINDMAP_CONFIG = {
    // 工具栏整体参数
    ui: {
        toolbarWidth: '136px', // 稍微放宽一点，适配 "(最宽)" 文字
        formatBtnBg: '#0dcaf0',
        formatBtnText: '#212529',
        // 打印组面板与上方及下方元素的额外间距
        printGroupMarginTop: '8px',
        printGroupMarginBottom: '8px',
        //双击编辑文本框的坐标偏移量 (向右为正，向下为正)
        editBoxOffsetX: 15,
        editBoxOffsetY: 10
    },
    // 排版断句算法使用的特殊符号字典 
    symbols: {
        punctuations: "。！？.!?，；、,;：:",
        // 强制视为断句间隔的词语
        words: ["和", "或者", "或", "and", "or"],
        // 新增：强制作为整体处理的连接符，遇到这些符号绝对不会断开
        connectors: "-/&_—",
        // 新增：成对字符，作为一个整体词元。无常规断点时才允许从内部间隔符断开
        pairs: ["()", "（）", "[]", "【】", "{}", "《》", "\"\"", "“”", "''", "‘’"]
    }
};

window.formatInputState = {}; 
window.manualFormatStates = {};
window.isManualPrintOrientation = false;

document.addEventListener('DOMContentLoaded', () => {
    const css = `
        body, html { margin: 0; padding: 0; width: 100vw; height: 100vh; overflow: hidden; background-color: #f8f9fa; font-family: sans-serif; }
        #mindmap-svg { width: 100%; height: 100vh; position: absolute; top:0; left:0; z-index: 1;}
        .markmap-node circle { r: 3.2px !important; transform: scale(0.8); transform-origin: center; transform-box: fill-box; }
        .markmap-node { cursor: pointer; transition: opacity 0.2s; }
        .markmap-node:hover text { fill: #ff4d4f !important; font-weight: bold; }
        b, strong { font-weight: bold !important; }
        i, em { font-style: italic !important; }
        #toolbar, #toolbar * { box-sizing: border-box; }
        #toolbar { position: fixed; top: 5px; right: 5px; z-index: 999; display: flex; flex-direction: column; gap: 4px; width: ${window.MINDMAP_CONFIG.ui.toolbarWidth}; max-height: 98vh; overflow: hidden; }
        #dynamic-format-container { display: flex; flex-direction: column; gap: 4px; overflow-y: auto; flex: 1; min-height: 0; padding-right: 2px; margin-right: -2px; }
        #dynamic-format-container::-webkit-scrollbar { width: 4px; }
        #dynamic-format-container::-webkit-scrollbar-thumb { background: #ccc; border-radius: 4px; }
        .history-controls { display: flex; gap: 5px; width: 100%; flex-shrink: 0; }
        .btn { background-color: #007bff; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 12px; font-weight: bold; box-shadow: 0 4px 6px rgba(0,0,0,0.1); padding: 0; display: flex; align-items: center; justify-content: center; transition: all 0.2s; }
        .btn:hover:not(:disabled) { background-color: #0056b3; transform: translateY(-1px); }
        .btn:disabled { opacity: 0.6; cursor: wait; }
        #restore-btn { flex: 1; height: 28px; }
        .icon-btn { width: 28px; height: 28px; flex-shrink: 0; border-radius: 50%; background-color: #fff; border: 1px solid #ddd; cursor: pointer; display: flex; justify-content: center; align-items: center; box-shadow: 0 4px 6px rgba(0,0,0,0.08); color: #555; padding: 0; }
        .icon-btn:hover:not(:disabled) { border-color: #007bff; color: #007bff; }
        .icon-btn svg { width: 14px; height: 14px; pointer-events: none; display: block; }
        .icon-btn:disabled { opacity: 0.3; cursor: not-allowed; background-color: #fafafa; }
        .print-panel { display: flex; flex-direction: column; gap: 5px; background: #fff; padding: 6px; border-radius: 6px; box-shadow: 0 4px 8px rgba(0,0,0,0.1); border: 1px solid #ddd; width: 100%; flex-shrink: 0; }
        .print-row { display: flex; gap: 5px; width: 100%; }
        .print-row > * { flex: 1; height: 26px; }
        input::-webkit-outer-spin-button, input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
        input[type=number] { -moz-appearance: textfield; }
        .scale-wrapper { display: flex; align-items: center; border: 1px solid #ccc; border-radius: 4px; background: #fff; overflow: hidden; }
        .scale-wrapper:focus-within { border-color: #007bff; }
        .scale-wrapper input { flex: 1; width: 100%; border: none; outline: none; text-align: center; font-size: 12px; padding: 0; background: transparent; }
        .scale-wrapper span { font-size: 12px; font-weight: bold; color: #555; padding-right: 2px; }
        .branch-reset-btn { cursor: pointer; transition: opacity 0.2s; }
        .branch-reset-btn:hover { opacity: 0.7; }
        .adjust-btn { background: transparent; border: none; cursor: pointer; color: #0d6efd; font-weight: bold; font-size: 15px; width: 22px; height: 22px; padding: 0; display: flex; align-items: center; justify-content: center; transition: all 0.15s; font-family: "Microsoft YaHei", sans-serif; line-height: 1; }
        .adjust-btn:hover { background-color: #e9ecef !important; border-radius: 3px; transform: scale(1.15); }
        .adjust-btn:active { transform: scale(0.9); }
        .narrow-btn { padding-right: 3px !important; }
        .widen-btn { padding-left: 3px !important; }
        .print-action-btn { background-color: #198754; border-radius: 4px; font-size: 12px; }
        .print-action-btn:hover { background-color: #157347; }
        .print-toggle { border: 1px solid #ccc; background: #f8f9fa; cursor: pointer; border-radius: 4px; color: #555; transition: all 0.2s; font-size: 11px; display: flex; justify-content: center; align-items: center; padding: 0; }
        .print-toggle.active { background: #0d6efd; color: white; border-color: #0d6efd; font-weight: bold; }
        .gray-btn-style { background-color: #f1f3f5 !important; color: #495057 !important; border: 1px solid #ced4da !important; font-weight: normal !important; border-radius: 4px !important; }
        .gray-btn-style:hover:not(:disabled) { background-color: #e2e6ea !important; color: #212529 !important; }
        .rich-btn { height: 26px; padding: 0 8px; background: #fff; border: 2px solid #ced4da; border-radius: 4px; cursor: pointer; font-weight: bold; color: #6c757d; font-size: 13px; transition: all 0.15s; outline: none; box-shadow: 0 4px 8px rgba(0,0,0,0.1); white-space: nowrap; }
        .rich-btn:hover { border-color: #adb5bd; color: #495057; background: #f8f9fa; }
        .rich-btn.active.hl-btn { background: #ffe5e5; border-color: #dc3545; color: #dc3545; box-shadow: 0 4px 12px rgba(220, 53, 69, 0.3); }
        .rich-btn.active.italic-btn { background: #e7f1ff; border-color: #0d6efd; color: #0d6efd; box-shadow: 0 4px 12px rgba(13, 110, 253, 0.2); }
        @keyframes blinkFlash { 0%, 100% { opacity: 1; } 50% { opacity: 0.1; } }
        .blink-red { animation: blinkFlash 0.15s ease-in-out 1; } .blink-red text { fill: #dc3545 !important; font-weight: bold; } .blink-red path, .blink-red line, .blink-red circle { stroke: #dc3545 !important; }
        .blink-green { animation: blinkFlash 0.15s ease-in-out 1; } .blink-green text { fill: #198754 !important; font-weight: bold; } .blink-green path, .blink-green line, .blink-green circle { stroke: #198754 !important; }
    `;
    document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
    
    document.body.insertAdjacentHTML('beforeend', `
        <div id="toolbar">
            <div class="history-controls">
                <button class="btn" id="restore-btn">重置</button>
                <button class="icon-btn" id="undo-btn" disabled><svg viewBox="0 0 24 24"><path fill="currentColor" d="M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C20.71 11.03 16.98 8 12.5 8z"/></svg></button>
                <button class="icon-btn" id="redo-btn" disabled><svg viewBox="0 0 24 24"><path fill="currentColor" d="M11.5 8c-4.48 0-8.21 3.03-9.57 7.22l2.37.78c1.05-3.19 4.06-5.5 7.6-5.5 1.95 0 3.73.72 5.12 1.88L13.4 16h9V7l-3.6 3.6c-1.84-1.61-4.24-2.6-6.9-2.6z"/></svg></button>
            </div>
            <button class="btn" id="change-color-btn" style="min-height: 28px; width: 100%; flex-shrink: 0;">更换配色方案</button>
            <div class="print-panel" style="margin-top: ${window.MINDMAP_CONFIG.ui.printGroupMarginTop}; margin-bottom: ${window.MINDMAP_CONFIG.ui.printGroupMarginBottom};">
                <div class="print-row">
                    <button class="btn print-action-btn" id="print-btn">打印</button>
                    <div class="scale-wrapper">
                        <input type="number" id="print-scale" value="100">
                        <span>%</span>
                    </div>
                </div>
                <div class="print-row">
                    <button class="print-toggle active" id="btn-portrait">纵向</button>
                    <button class="print-toggle" id="btn-landscape">横向</button>
                </div>
                <div class="print-row" style="margin-top: 2px;">
                    <button class="btn gray-btn-style" id="save-png-btn">导出PNG</button>
                    <div class="scale-wrapper">
                        <input type="number" id="png-scale" value="1" step="0.5">
                        <span>倍</span>
                    </div>
                </div>
            </div>
            <div id="dynamic-format-container"></div>
        </div>
        <svg id="mindmap-svg"></svg>
    `);

    function loadScript(src) {
        return new Promise((resolve) => {
            const s = document.createElement('script');
            s.src = src;
            s.onload = () => resolve(true);
            s.onerror = () => resolve(false);
            document.head.appendChild(s);
        });
    }

    async function boot() {
        const d3Ok   = await loadScript('https://fastly.jsdelivr.net/npm/d3@7');
        const viewOk = await loadScript('https://fastly.jsdelivr.net/npm/markmap-view@0.16');
        const libOk  = await loadScript('https://fastly.jsdelivr.net/npm/markmap-lib@0.16');

        if (d3Ok && viewOk && libOk) {
            runMindMapLogic();
        }
    }
    boot();
});

function runMindMapLogic() {
    const mdEl = document.getElementById('md');
    if(!mdEl) return; 
    
    const colorSchemes = [
        ['#1f77b4', '#d62728', '#2ca02c', '#9467bd', '#ff7f0e', '#e377c2', '#8c564b', '#17becf'],
        ['#e6194B', '#3cb44b', '#4363d8', '#f58231', '#911eb4', '#42d4f4', '#f032e6', '#a9a9a9'],
        ['#FF3B30', '#34C759', '#007AFF', '#FF9500', '#AF52DE', '#FF2D55', '#5AC8FA', '#8B4513'],
        ['#F94144', '#90BE6D', '#F3722C', '#577590', '#F8961E', '#43AA8B', '#277DA1', '#6D597A'],
        ['#8A2BE2', '#00FF7F', '#FF4500', '#1E90FF', '#FF1493', '#00CED1', '#CD5C5C', '#32CD32'],
        ['#E76F51', '#2A9D8F', '#F4A261', '#264653', '#84A59D', '#F28482'],
        ['#e41a1c', '#4daf4a', '#377eb8', '#ff7f00', '#984ea3', '#a65628', '#f781bf']
    ];
    
    let currentSchemeIndex = parseInt(localStorage.getItem('mindmap_global_color_index') || '0', 10);
    if (isNaN(currentSchemeIndex) || currentSchemeIndex >= colorSchemes.length) currentSchemeIndex = 0;
    
    let currentColorScale = d3.scaleOrdinal(colorSchemes[currentSchemeIndex]);
    
    const customColorFn = (node) => {
        const data = node.data || node;
        if (data._branchColorIndex !== undefined && data._branchColorIndex !== null) {
            return currentColorScale(data._branchColorIndex);
        }
        return '#212529'; 
    };

    const markdownText = mdEl.value.trim().replace(/<br\s*\/?>/gi, ' ');
    
    const generateHash = (str) => {
        let hash = 0; for (let i = 0; i < str.length; i++) { hash = (hash << 5) - hash + str.charCodeAt(i); hash |= 0; }
        return 'markmap_state_' + hash;
    };
    const STORAGE_KEY = generateHash(markdownText);
    
    const { Transformer, Markmap, deriveOptions } = window.markmap;
    const transformer = new Transformer();
    const svgEl = document.getElementById('mindmap-svg');
    const mm = Markmap.create(svgEl, { duration: 0 });
    
    setTimeout(() => { d3.select(svgEl).on('dblclick.zoom', null); }, 200);
    
    let rootData = null, originalRootData = null, idCounter = 0;
    let historyStack = [], currentHistoryIndex = -1;
    let isAnimating = false, isDragging = false, mouseDownPos = { x: 0, y: 0 };
    
    svgEl.addEventListener('mousedown', (e) => { mouseDownPos = { x: e.clientX, y: e.clientY }; isDragging = false; }, true);
    svgEl.addEventListener('mouseup', (e) => { if (Math.abs(e.clientX - mouseDownPos.x) > 5 || Math.abs(e.clientY - mouseDownPos.y) > 5) isDragging = true; }, true);
    
    function prepareData(node, parent = null, branchColorIndex = null) {
        if (!node._id) node._id = ++idCounter; else if (node._id > idCounter) idCounter = node._id;
        node._parent = parent;
        node._branchColorIndex = branchColorIndex; 
        
        const children = node.children || node._children;
        if (children) {
            children.forEach((child, i) => {
                const nextColorIndex = (parent === null) ? i : branchColorIndex;
                prepareData(child, node, nextColorIndex);
            });
        }
    }
    
    function stripParent(node) {
        const n = { ...node }; 
        delete n._parent;
        delete n._branchColorIndex; 
        if (n.children) n.children = n.children.map(stripParent);
        if (n._children) n._children = n._children.map(stripParent);
        return n;
    }
    
    function getIds(node, set = new Set()) {
        if (!node) return set; set.add(node._id);
        const children = node.children || node._children; if (children) children.forEach(c => getIds(c, set)); return set;
    }
    
    function updateLevel2Numbering(nodeTarget) {
        if (!nodeTarget || !nodeTarget.children) return;
        const cn = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二", "十三", "十四", "十五"];
        nodeTarget.children.forEach((child, i) => {
            const num = (cn[i] || (i + 1)) + "、";
            if (/^[一二三四五六七八九十]+、/.test(child.content)) { child.content = child.content.replace(/^[一二三四五六七八九十]+、/, num); }
        });
    }
    
    function refreshButtons() {
        document.getElementById('undo-btn').disabled = currentHistoryIndex <= 0;
        document.getElementById('redo-btn').disabled = currentHistoryIndex >= historyStack.length - 1;
    }
    
    function saveActionState() {
        const stateStr = JSON.stringify(stripParent(rootData));
        if (currentHistoryIndex < historyStack.length - 1) historyStack = historyStack.slice(0, currentHistoryIndex + 1);
        if (historyStack.length === 0 || historyStack[currentHistoryIndex] !== stateStr) { historyStack.push(stateStr); currentHistoryIndex++; }
        localStorage.setItem(STORAGE_KEY, stateStr); 
        refreshButtons();
    }

    const AUTO_BR_HTML = '<br class="autobr">';
    const AUTO_BR_REGEX = /<br\s+class=["']?autobr["']?\s*\/?>/gi;
    const ALL_BR_REGEX = /<br[^>]*>/gi;

    const cleanAutoBr = (html) => html ? html.replace(AUTO_BR_REGEX, '') : "";

    const getCharLen = (str) => {
        let len = 0;
        for (let i = 0; i < str.length; i++) { len += str.charCodeAt(i) > 255 ? 2 : 1; }
        return len;
    };

    const textToLines = (html) => {
        if (!html) return [];
        let text = html.replace(ALL_BR_REGEX, '\n').replace(/<[^>]+>/g, '');
        return text.split('\n');
    };

    const getMaxVisualLineLen = (html) => {
        let lines = textToLines(html);
        return lines.length > 0 ? Math.max(...lines.map(l => getCharLen(l))) : 0;
    };

    const getMaxRawLen = (html) => {
        let cleaned = cleanAutoBr(html);
        let lines = textToLines(cleaned);
        return lines.length > 0 ? Math.max(...lines.map(l => getCharLen(l))) : 0;
    };

    const getBreaks = (str) => {
        const { punctuations, words, pairs } = window.MINDMAP_CONFIG.symbols;
        let breaks = [];
        let nestStack = [];

        const getPairInfo = (c) => {
            if (!pairs) return null;
            for (let p of pairs) {
                if (p.length === 2) {
                    if (c === p[0] && c === p[1]) return { type: 'same', char: c };
                    if (c === p[0]) return { type: 'open', close: p[1] };
                    if (c === p[1]) return { type: 'close', open: p[0] };
                }
            }
            return null;
        };

        for (let i = 0; i < str.length; i++) {
            let char = str[i];
            let next = i < str.length - 1 ? str[i+1] : '';

            let pInfo = getPairInfo(char);
            if (pInfo) {
                if (pInfo.type === 'same') {
                    if (nestStack.length > 0 && nestStack[nestStack.length-1] === char) nestStack.pop();
                    else nestStack.push(char);
                } else if (pInfo.type === 'open') {
                    nestStack.push(pInfo.close);
                } else if (pInfo.type === 'close') {
                    if (nestStack.length > 0 && nestStack[nestStack.length-1] === char) nestStack.pop();
                }
            }

            let isBreak = false;
            if ((punctuations + " \t").includes(char)) {
                isBreak = true;
            }
            
            if (!isBreak && words && words.length > 0) {
                let sub = str.substring(0, i + 1);
                for (let w of words) {
                    let lowerWord = w.toLowerCase();
                    if (sub.toLowerCase().endsWith(lowerWord)) {
                        let isAllLetters = /^[a-z]+$/.test(lowerWord);
                        if (isAllLetters) {
                            let len = w.length;
                            let before = (i >= len) ? str[i - len] : ' ';
                            if (!/[a-zA-Z]/.test(before) && !/[a-zA-Z]/.test(next)) {
                                isBreak = true;
                                break;
                            }
                        } else {
                            isBreak = true;
                            break;
                        }
                    }
                }
            }
            
            if (isBreak) {
                breaks.push({ index: i + 1, level: nestStack.length === 0 ? 1 : 2 });
            }
        }
        return breaks;
    };

    const findBestBreakPure = (chunk, nextChar) => {
        let tempStr = chunk + nextChar;
        let breaks = getBreaks(tempStr);
        
        let l1 = -1, l2 = -1;
        breaks.forEach(b => {
            if (b.index <= chunk.length) {
                if (b.level === 1) l1 = Math.max(l1, b.index);
                else l2 = Math.max(l2, b.index);
            }
        });
        
        if (l1 !== -1) return l1;
        if (l2 !== -1) return l2;
        return chunk.length;
    };

    const getAllValidBreaks = (html) => {
        let cleaned = cleanAutoBr(html);
        let lines = textToLines(cleaned);
        let allBreaks = new Set();
        
        lines.forEach(line => {
            let breaks = getBreaks(line);
            let breakIdxSet = new Set(breaks.map(b => b.index));
            let visualLen = 0;
            
            for (let i = 0; i < line.length; i++) {
                visualLen += line.charCodeAt(i) > 255 ? 2 : 1;
                if (i === line.length - 1 || breakIdxSet.has(i + 1)) {
                    allBreaks.add(visualLen);
                }
            }
        });
        return [...allBreaks].sort((a,b)=>a-b);
    };

    const wrapTextHTMLSafe = (htmlStr, limit) => {
        if (!htmlStr) return "";
        let cleaned = cleanAutoBr(htmlStr);
        if (limit === null) return cleaned; 

        let fragments = cleaned.split(ALL_BR_REGEX);
        
        const splitRawAtPureIndex = (rawStr, pureIndex) => {
            let pureCount = 0;
            let i = 0;
            for (; i < rawStr.length; i++) {
                if (pureCount === pureIndex) break;
                if (rawStr[i] === '<') {
                    while (i < rawStr.length && rawStr[i] !== '>') i++;
                } else {
                    pureCount++;
                }
            }
            return {
                before: rawStr.substring(0, i),
                after: rawStr.substring(i)
            };
        };
        
        const wrapFragment = (rawHtml) => {
            let result = "";
            let currentVisualLength = 0;
            
            let chunkRaw = "";
            let chunkPure = "";
            
            for (let i = 0; i < rawHtml.length; i++) {
                if (rawHtml[i] === '<') {
                    let tag = "";
                    while (i < rawHtml.length && rawHtml[i] !== '>') {
                        tag += rawHtml[i]; i++;
                    }
                    tag += '>';
                    chunkRaw += tag;
                    continue;
                }

                let char = rawHtml[i];
                let charLen = char.charCodeAt(0) > 255 ? 2 : 1;

                if (currentVisualLength + charLen > limit && currentVisualLength > 0) {
                    let breakIdxPure = findBestBreakPure(chunkPure, char);
                    
                    if (breakIdxPure > 0 && breakIdxPure < chunkPure.length) {
                        let splitRaw = splitRawAtPureIndex(chunkRaw, breakIdxPure);
                        result += splitRaw.before + AUTO_BR_HTML;
                        chunkRaw = splitRaw.after + char;
                        chunkPure = chunkPure.substring(breakIdxPure) + char;
                        currentVisualLength = getCharLen(chunkPure);
                    } else {
                        result += chunkRaw + AUTO_BR_HTML;
                        chunkRaw = char;
                        chunkPure = char;
                        currentVisualLength = charLen;
                    }
                } else {
                    chunkRaw += char;
                    chunkPure += char;
                    currentVisualLength += charLen;
                }
            }
            result += chunkRaw;
            return result;
        };

        return fragments.map(frag => wrapFragment(frag)).join('<br>');
    };

    const calculateNextLimit = (nodes, action) => {
        let current_max = 0;
        let absoluteMaxRaw = 0;

        nodes.forEach(node => {
            let maxRaw = getMaxRawLen(node.content);
            if (maxRaw > absoluteMaxRaw) absoluteMaxRaw = maxRaw;

            let l = getMaxVisualLineLen(node.content);
            if (l > current_max) current_max = l;
        });

        if (action === 'narrow') {
            let candidates = [];
            nodes.forEach(node => {
                let l = getMaxVisualLineLen(node.content);
                if (l >= current_max - 2) {
                    let breaks = getAllValidBreaks(node.content);
                    let validBreaks = breaks.filter(b => b < l);
                    if (validBreaks.length > 0) candidates.push(Math.max(...validBreaks));
                }
            });
            return candidates.length > 0 ? Math.max(...candidates) : Math.max(2, current_max - 2);

        } else if (action === 'widen') {
            let candidates = [];
            nodes.forEach(node => {
                let l = getMaxVisualLineLen(node.content);
                let rawLen = getMaxRawLen(node.content); 
                if (l >= current_max - 2 && rawLen > l) {
                    let breaks = getAllValidBreaks(node.content);
                    let validBreaks = breaks.filter(b => b > l);
                    if (validBreaks.length > 0) candidates.push(Math.min(...validBreaks));
                }
            });
            
            if (candidates.length > 0) {
                let minWiden = Math.min(...candidates);
                return minWiden >= absoluteMaxRaw ? null : minWiden;
            }
            return null;
        }
        return null;
    };

    function adjustBranchFormat(branchId, depth, action) {
        if (isAnimating) return;

        const targetRootData = JSON.parse(JSON.stringify(stripParent(rootData)));
        let targetBranch = null;
        let startDepth = 2;
        if (targetRootData._id === branchId) {
            targetBranch = targetRootData;
            startDepth = 1;
        } else if (targetRootData.children) {
            targetBranch = targetRootData.children.find(c => c._id === branchId);
        }
        if (!targetBranch) return;

        const targetNodes = [];
        const traverse = (node, currentDepth) => {
            if (currentDepth === depth) targetNodes.push(node);
            else if (currentDepth < depth) {
                let children = node.children || node._children;
                if (children) children.forEach(c => traverse(c, currentDepth + 1));
            }
        };
        traverse(targetBranch, startDepth);
        if (targetNodes.length === 0) return;

        if (!window.formatInputState[branchId]) window.formatInputState[branchId] = {};
        window.formatInputState[branchId][depth] = calculateNextLimit(targetNodes, action);
        
        if (!window.manualFormatStates) window.manualFormatStates = {};
        if (!window.manualFormatStates[branchId]) window.manualFormatStates[branchId] = {};
        window.manualFormatStates[branchId][depth] = true;

        executeFormatBranch(branchId);
    }
    
    function getWidestBranchId() {
        let widestId = null;
        let maxRightEdge = -Infinity;
        
        try {
            const svgEl = document.getElementById('mindmap-svg');
            const nodes = svgEl.querySelectorAll('.markmap-node');
            
            if (nodes.length > 0) {
                nodes.forEach(node => {
                    const d3Node = d3.select(node).datum();
                    if (d3Node && d3Node.depth > 0) {
                        let branch = d3Node;
                        while (branch.depth > 1 && branch.parent) {
                            branch = branch.parent;
                        }
                        const branchId = branch.data._id;
                        
                        let textWidth = 0;
                        try {
                            textWidth = node.getBBox().width;
                        } catch(e) {}
                        
                        const rightEdge = (d3Node.y || 0) + (textWidth || 0);
                        
                        if (rightEdge > maxRightEdge) {
                            maxRightEdge = rightEdge;
                            widestId = branchId;
                        }
                    }
                });
            }
        } catch(e) {}
        
        if (widestId === null && rootData && rootData.children) {
            let maxScore = -1;
            rootData.children.forEach(branch => {
                let branchMaxScore = 0;
                const traverse = (node, depth) => {
                    const visualLen = getMaxVisualLineLen(node.content);
                    const score = depth * 40 + visualLen * 14; 
                    if (score > branchMaxScore) branchMaxScore = score;
                    const children = node.children || node._children;
                    if (children) children.forEach(c => traverse(c, depth + 1));
                };
                traverse(branch, 1);
                if (branchMaxScore > maxScore) {
                    maxScore = branchMaxScore;
                    widestId = branch._id;
                }
            });
        }
        
        if (widestId === null && rootData && rootData.children && rootData.children.length > 0) {
            widestId = rootData.children[0]._id;
        }
        
        return widestId;
    }

    function updateDynamicFormatUI() {
        const container = document.getElementById('dynamic-format-container');
        if (!container) return;
        container.innerHTML = ''; 
        
        if (!rootData) return;
        
        const cnNum = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二", "十三", "十四", "十五"];
        const { ui } = window.MINDMAP_CONFIG;

        let currentRatio = 1;
        try {
            const svgEl = document.getElementById('mindmap-svg');
            const gEl = svgEl.querySelector('g');
            if (gEl) {
                const bbox = gEl.getBBox();
                if (bbox.height > 0) {
                    currentRatio = bbox.width / bbox.height;
                }
            }
        } catch(e) {}

        const isLandscape = currentRatio >= 1;
        const targetRatio = isLandscape ? 1.414 : 0.707;
        
        if (!window.isManualPrintOrientation) {
            const btnP = document.getElementById('btn-portrait');
            const btnL = document.getElementById('btn-landscape');
            if (btnP && btnL) {
                if (isLandscape) {
                    btnL.classList.add('active');
                    btnP.classList.remove('active');
                } else {
                    btnP.classList.add('active');
                    btnL.classList.remove('active');
                }
            }
        }
        
        const minRatio = targetRatio - 0.5;
        const maxRatio = targetRatio + 0.5;
        let percent = ((currentRatio - minRatio) / (maxRatio - minRatio)) * 100;
        
        percent = Math.max(4, Math.min(96, percent));

        const sliderPanel = document.createElement('div');
        sliderPanel.className = 'print-panel';
        sliderPanel.style.marginTop = '0px';
        sliderPanel.style.marginBottom = '2px';
        sliderPanel.style.padding = '8px 10px 16px 10px';
        sliderPanel.style.backgroundColor = '#fff'; 
        
        sliderPanel.innerHTML = `
            <div style="position: relative; height: 35px; width: 100%; margin-top: 5px;">
                <div style="position: absolute; top: 16px; left: 0; width: 100%; height: 2px; background: #333;"></div>
                <div style="position: absolute; top: 16px; left: 50%; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center;">
                    <div style="width: 2px; height: 8px; background: #333;"></div>
                    <span style="font-size: 10px; color: #333; margin-top: 2px; font-weight: bold;">${targetRatio.toFixed(3)}</span>
                </div>
                <div style="position: absolute; bottom: 19px; left: ${percent}%; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; transition: left 0.3s ease-out;">
                    <span style="font-size: 10px; color: #0d6efd; margin-bottom: 2px; font-weight: bold; white-space: nowrap;">${currentRatio.toFixed(3)}</span>
                    <div style="width: 2px; height: 8px; background: #0d6efd;"></div>
                </div>
            </div>
        `;
        container.appendChild(sliderPanel);

        const rootId = rootData._id;
        if (!window.formatInputState[rootId]) window.formatInputState[rootId] = {};
        if (!window.formatInputState[rootId].hasOwnProperty(1)) { window.formatInputState[rootId][1] = null; }

        const rootPanel = document.createElement('div');
        rootPanel.className = 'print-panel';
        rootPanel.style.marginTop = '0px';
        rootPanel.style.backgroundColor = '#f8f9fa'; 
        rootPanel.innerHTML = `
            <div class="print-row" style="margin-top: 2px;">
                <div class="scale-wrapper" style="display: flex; align-items: center; justify-content: space-between; width: 100%; padding: 2px 6px; border: 1px solid #ccc; border-radius: 4px; background: #fff;">
                    <span class="branch-reset-btn" data-id="${rootId}" style="font-size: 12px; font-weight: bold; color: #333; padding: 2px 4px; border-radius: 3px;">根点</span>
                    <div style="display: flex; gap: 8px; align-items: center;">
                        <button class="adjust-btn narrow-btn" data-id="${rootId}" data-depth="1">《</button>
                        <button class="adjust-btn widen-btn" data-id="${rootId}" data-depth="1">》</button>
                    </div>
                </div>
            </div>
        `;
        container.appendChild(rootPanel);

        const widestBranchId = getWidestBranchId();

        if (rootData.children) {
            rootData.children.forEach((child, i) => {
                const id = child._id;
                
                if (id !== widestBranchId) return;

                let depthStats = {}; 
                const traverseDepth = (node, currentDepth) => {
                    let len = getMaxVisualLineLen(node.content);
                    if (!depthStats[currentDepth] || len > depthStats[currentDepth]) {
                        depthStats[currentDepth] = len;
                    }
                    const children = node.children || node._children;
                    if (children && children.length > 0) {
                        children.forEach(c => traverseDepth(c, currentDepth + 1));
                    }
                };
                
                traverseDepth(child, 2); 
                
                if (!window.formatInputState[id]) window.formatInputState[id] = {};
                for (let d in depthStats) {
                    if (!window.formatInputState[id].hasOwnProperty(d)) { window.formatInputState[id][d] = null; }
                }
                for (let d in window.formatInputState[id]) {
                    if (!depthStats.hasOwnProperty(d)) { delete window.formatInputState[id][d]; }
                }
                
                const state = window.formatInputState[id];
                let prefix = cnNum[i + 1] || (i + 1);
                
                let btnBg = ui.formatBtnBg;
                let btnColor = ui.formatBtnText;
                try {
                    const nodeG = d3.selectAll('.markmap-node').filter(d => d && d.data && d.data._id === id).node();
                    if (nodeG) {
                        const circle = nodeG.querySelector('circle');
                        if (circle) {
                            const stroke = circle.getAttribute('stroke') || window.getComputedStyle(circle).stroke;
                            if (stroke && stroke !== 'none') {
                                btnBg = stroke;
                                btnColor = '#ffffff'; 
                            }
                        }
                    }
                } catch(e) {}
                
                const panel = document.createElement('div');
                panel.className = 'print-panel';
                panel.style.marginTop = '0px';
                
                let inputsHtml = '';
                const depths = Object.keys(state).map(Number).sort((a,b)=>a-b);
                depths.forEach(depth => {
                    let levelName = cnNum[depth] ? cnNum[depth] + "级" : depth + "级";
                    inputsHtml += `
                        <div class="print-row" style="margin-top: 2px;">
                            <div class="scale-wrapper" style="display: flex; align-items: center; justify-content: space-between; width: 100%; padding: 2px 6px; border: 1px solid #ccc; border-radius: 4px; background: #fff;">
                                <span style="font-size: 11px; font-weight: bold; color: #555;">${levelName}</span>
                                <div style="display: flex; gap: 8px; align-items: center;">
                                    <button class="adjust-btn narrow-btn" style="color: ${btnBg};" data-id="${id}" data-depth="${depth}">《</button>
                                    <button class="adjust-btn widen-btn" style="color: ${btnBg};" data-id="${id}" data-depth="${depth}">》</button>
                                </div>
                            </div>
                        </div>
                    `;
                });
                
                panel.innerHTML = `
                    <div class="branch-reset-btn" data-id="${id}" style="font-size: 12px; font-weight: bold; color: ${btnColor}; background: ${btnBg}; padding: 3px 6px; border-radius: 4px; text-align: center; margin-bottom: 2px;">
                        ${prefix} 分支 (最宽)
                    </div>
                    ${inputsHtml}
                `;
                container.appendChild(panel);
            });
        }

        container.querySelectorAll('.branch-reset-btn').forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.stopPropagation();
                const id = parseInt(this.getAttribute('data-id'));
                if (window.formatInputState[id]) {
                    for (let d in window.formatInputState[id]) {
                        window.formatInputState[id][d] = null;
                    }
                }
                if (window.manualFormatStates && window.manualFormatStates[id]) {
                    delete window.manualFormatStates[id];
                }
                executeFormatBranch(id);
            });
        });

        container.querySelectorAll('.adjust-btn[data-id]').forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.stopPropagation();
                const id = parseInt(this.getAttribute('data-id'));
                const depth = parseInt(this.getAttribute('data-depth'));
                const action = this.classList.contains('narrow-btn') ? 'narrow' : 'widen';
                adjustBranchFormat(id, depth, action);
            });
        });
    }

    function commitState(targetRootData, isNewAction, shouldFit = true) { 
        rootData = targetRootData; 
        if (isNewAction) saveActionState(); 
        mm.setData(rootData); 
        if (shouldFit) mm.fit(); 
        
        setTimeout(() => updateDynamicFormatUI(), 10);
    }
    
    function applyStateChange(targetRootData, isNewAction = true, shouldFit = true) {
        if (isAnimating) return;
        prepareData(targetRootData); updateLevel2Numbering(targetRootData);
        const currentIds = getIds(rootData), targetIds = getIds(targetRootData);
        const deletedIds = new Set([...currentIds].filter(x => !targetIds.has(x)));
        const addedIds = new Set([...targetIds].filter(x => !currentIds.has(x)));
        
        if (deletedIds.size > 0) {
            isAnimating = true; 
            const delNodes = d3.selectAll('.markmap-node').filter(d => d && d.data && deletedIds.has(d.data._id)); 
            delNodes.classed('blink-red', true);
            setTimeout(() => { 
                delNodes.classed('blink-red', false); 
                commitState(targetRootData, isNewAction, shouldFit);
                if (addedIds.size > 0) { 
                    setTimeout(() => { 
                        const newNodes = d3.selectAll('.markmap-node').filter(d => d && d.data && addedIds.has(d.data._id)); 
                        newNodes.classed('blink-green', true); 
                        setTimeout(() => { newNodes.classed('blink-green', false); isAnimating = false; }, 150); 
                    }, 50); 
                } else {
                    isAnimating = false;
                }
            }, 150);
        } else {
            commitState(targetRootData, isNewAction, shouldFit);
            if (addedIds.size > 0) { 
                isAnimating = true; 
                setTimeout(() => { 
                    const newNodes = d3.selectAll('.markmap-node').filter(d => d && d.data && addedIds.has(d.data._id)); 
                    newNodes.classed('blink-green', true); 
                    setTimeout(() => { newNodes.classed('blink-green', false); isAnimating = false; }, 150); 
                }, 50); 
            } else {
                isAnimating = false;
            }
        }
    }
    
    document.getElementById('undo-btn').addEventListener('click', () => { 
        if (currentHistoryIndex > 0 && !isAnimating) { 
            window.formatInputState = {}; window.manualFormatStates = {};
            applyStateChange(JSON.parse(historyStack[--currentHistoryIndex]), false, false); 
            localStorage.setItem(STORAGE_KEY, historyStack[currentHistoryIndex]); 
            refreshButtons();
        }
    });
    
    document.getElementById('redo-btn').addEventListener('click', () => { 
        if (currentHistoryIndex < historyStack.length - 1 && !isAnimating) { 
            window.formatInputState = {}; window.manualFormatStates = {};
            applyStateChange(JSON.parse(historyStack[++currentHistoryIndex]), false, false); 
            localStorage.setItem(STORAGE_KEY, historyStack[currentHistoryIndex]); 
            refreshButtons();
        }
    });
    
    const { root, frontmatter } = transformer.transform(markdownText);
    
    mm.setOptions({ 
        duration: 0, 
        spacingHorizontal: 35, 
        ...(deriveOptions ? deriveOptions(frontmatter?.markmap) : {}),
        color: customColorFn
    });
    
    idCounter = 0; prepareData(root); originalRootData = JSON.parse(JSON.stringify(stripParent(root)));
    
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) { try { rootData = JSON.parse(saved); } catch(e) { rootData = JSON.parse(JSON.stringify(originalRootData)); } } else { rootData = JSON.parse(JSON.stringify(originalRootData)); }
    prepareData(rootData); updateLevel2Numbering(rootData); commitState(rootData, true, true);

    document.getElementById('change-color-btn').addEventListener('click', () => {
        if (isAnimating) return;
        currentSchemeIndex = (currentSchemeIndex + 1) % colorSchemes.length;
        localStorage.setItem('mindmap_global_color_index', currentSchemeIndex);
        currentColorScale = d3.scaleOrdinal(colorSchemes[currentSchemeIndex]);
        mm.setOptions({ color: customColorFn });
        mm.setData(rootData);
        setTimeout(() => updateDynamicFormatUI(), 20);
    });
    
    svgEl.addEventListener('click', (e) => {
        if (isAnimating) return; 
        const nodeG = e.target.closest('.markmap-node'); 
        if (!nodeG) { window.getSelection().removeAllRanges(); return; } 
        if (isDragging || window.getSelection().toString().length > 0) { isDragging = false; return; } 
        
        if (e.target.tagName.toLowerCase() === 'circle') {
            setTimeout(() => {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(stripParent(rootData)));
            }, 50);
            return;
        }

        if (e.ctrlKey || e.metaKey) { 
            e.preventDefault(); e.stopPropagation(); 
            const d3Node = d3.select(nodeG).datum(); 
            if (!d3Node || !d3Node.data || typeof d3Node.data.content === 'undefined') return;
            if (d3Node.data._id === rootData._id) {
                return;
            }
            const targetRootData = JSON.parse(JSON.stringify(stripParent(rootData)));
            (function remove(n, id) { const c = n.children || n._children; if(!c) return false; const i = c.findIndex(x => x._id === id); if (i > -1) { c.splice(i, 1); if(c.length===0){delete n.children; delete n._children;} return true; } for (let x of c) if(remove(x, id)) return true; return false; })(targetRootData, d3Node.data._id);
            window.formatInputState = {}; window.manualFormatStates = {};
            applyStateChange(targetRootData, true, false);
        }
    }, true);

    svgEl.addEventListener('dblclick', (e) => {
        if (isAnimating) return; 
        const nodeG = e.target.closest('.markmap-node'); 
        if (!nodeG) { e.preventDefault(); e.stopPropagation(); window.getSelection().removeAllRanges(); mm.fit(); return; } 
        if (e.target.tagName.toLowerCase() === 'circle') return;
        
        e.preventDefault(); e.stopPropagation(); 
        const d3Node = d3.select(nodeG).datum(); 
        if (!d3Node || !d3Node.data || typeof d3Node.data.content === 'undefined') return;
        
        const existing = document.getElementById('edit-container'); 
        if (existing) existing.remove();
        
        let rawContent = (d3Node.data.content || '').replace(AUTO_BR_REGEX, '<br>');
        
        const textEl = nodeG.querySelector('text') || nodeG;
        const rect = textEl.getBoundingClientRect();
        
        const transform = d3.zoomTransform(svgEl);
        const currentScale = transform.k;
        const baseFontSize = parseFloat(window.getComputedStyle(textEl).fontSize) || 14;
        const scaledFontSize = baseFontSize * currentScale;
        
        const paddingTop = 2, paddingLeft = 4, borderW = 2;
        const vOffset = 2 * currentScale; 
        
        const offsetX = (window.MINDMAP_CONFIG.ui.editBoxOffsetX || 0) * currentScale;
        const offsetY = (window.MINDMAP_CONFIG.ui.editBoxOffsetY || 0) * currentScale;
        
        const exactTop = rect.top - paddingTop - borderW - vOffset + offsetY;
        const exactLeft = rect.left - paddingLeft - borderW + offsetX;
        
        const container = document.createElement('div');
        container.id = 'edit-container';
        Object.assign(container.style, {
            position: 'fixed', top: exactTop + 'px', left: exactLeft + 'px',
            zIndex: '10000', display: 'flex', alignItems: 'flex-start',
            gap: '6px', flexDirection: 'row' 
        });
        
        const input = document.createElement('div'); 
        input.id = 'edit-input'; 
        input.contentEditable = "true";
        input.innerHTML = rawContent; 
        
        Object.assign(input.style, { 
            position: 'relative', minWidth: Math.max(150, rect.width + 30) + 'px', 
            minHeight: 'auto', fontSize: scaledFontSize + 'px', 
            padding: `${paddingTop}px ${paddingLeft}px`, margin: '0', 
            backgroundColor: '#fff', border: `${borderW}px solid #007bff`, 
            borderRadius: '4px', outline: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.2)', 
            fontFamily: 'inherit', whiteSpace: 'pre-wrap', lineHeight: '1.2'
        });
        
        const toolBar = document.createElement('div');
        Object.assign(toolBar.style, { display: 'flex', gap: '4px', flexDirection: 'row' });
        
        const hlBtn = document.createElement('button');
        hlBtn.innerText = '强调'; hlBtn.className = 'rich-btn hl-btn';
        
        const italicBtn = document.createElement('button');
        italicBtn.innerText = '斜体'; italicBtn.className = 'rich-btn italic-btn';

        const updateBtnStates = () => {
            let sel = window.getSelection();
            if (!sel || !sel.rangeCount) return;
            
            let htmlToTest = "";
            let textLen = sel.toString().trim().length;
            
            if (textLen === 0 || textLen === input.innerText.trim().length) {
                htmlToTest = input.innerHTML;
            } else {
                let frag = sel.getRangeAt(0).cloneContents();
                let div = document.createElement('div');
                div.appendChild(frag);
                htmlToTest = div.innerHTML;
            }
            
            let colorValue = document.queryCommandValue('foreColor') || '';
            let isNativeRed = colorValue.includes('220, 53, 69') || colorValue.includes('#dc3545');
            let hasRedTag = htmlToTest.includes('color') || htmlToTest.includes('#dc3545');
            
            let isNativeBold = document.queryCommandState('bold');
            let hasBoldTag = htmlToTest.includes('font-weight') || htmlToTest.includes('bold') || htmlToTest.includes('<b>') || htmlToTest.includes('<strong>');
            
            let isNativeItalic = document.queryCommandState('italic');
            let hasItalicTag = htmlToTest.includes('font-style') || htmlToTest.includes('italic') || htmlToTest.includes('<i>') || htmlToTest.includes('<em>');
            
            let emActive = isNativeBold || isNativeRed || hasRedTag || hasBoldTag;
            let itActive = isNativeItalic || hasItalicTag;
            
            if (emActive) hlBtn.classList.add('active'); else hlBtn.classList.remove('active');
            if (itActive) italicBtn.classList.add('active'); else italicBtn.classList.remove('active');
        };

        hlBtn.onmousedown = (e) => { 
            e.preventDefault(); 
            let sel = window.getSelection();
            if(sel.toString().trim() === "") { document.execCommand('selectAll', false, null); }
            document.execCommand('styleWithCSS', false, true); 
            
            if (hlBtn.classList.contains('active')) {
                if (document.queryCommandState('bold')) document.execCommand('bold', false, null);
                else { document.execCommand('bold', false, null); if (document.queryCommandState('bold')) document.execCommand('bold', false, null); }
                document.execCommand('foreColor', false, '#333333'); 
                hlBtn.classList.remove('active');
            } else {
                if (!document.queryCommandState('bold')) document.execCommand('bold', false, null);
                document.execCommand('foreColor', false, '#dc3545');
                hlBtn.classList.add('active');
            }
            setTimeout(updateBtnStates, 10);
        };

        italicBtn.onmousedown = (e) => { 
            e.preventDefault(); 
            let sel = window.getSelection();
            if(sel.toString().trim() === "") { document.execCommand('selectAll', false, null); }
            
            if (italicBtn.classList.contains('active')) {
                if (document.queryCommandState('italic')) document.execCommand('italic', false, null);
                else { document.execCommand('italic', false, null); if (document.queryCommandState('italic')) document.execCommand('italic', false, null); }
                italicBtn.classList.remove('active');
            } else {
                if (!document.queryCommandState('italic')) document.execCommand('italic', false, null);
                italicBtn.classList.add('active');
            }
            setTimeout(updateBtnStates, 10);
        };
        
        toolBar.appendChild(hlBtn); toolBar.appendChild(italicBtn);
        container.appendChild(input); container.appendChild(toolBar); document.body.appendChild(container); 
        
        const autoResize = () => { input.style.width = 'auto'; };
        input.addEventListener('input', autoResize);
        input.addEventListener('mouseup', updateBtnStates); input.addEventListener('keyup', updateBtnStates);
        
        input.focus(); document.execCommand('selectAll', false, null); autoResize(); setTimeout(updateBtnStates, 10); 

        function save() {
            if (!document.body.contains(container)) return; 
            
            let newVal = input.innerHTML;
            newVal = newVal.replace(/<div><br><\/div>/gi, '<br>');
            newVal = newVal.replace(/<div>/gi, '<br>').replace(/<\/div>/gi, '').trim();
            let normalizedOld = (d3Node.data.content || '').replace(AUTO_BR_REGEX, '<br>');

            if (newVal === '' || newVal === '<br>') {
                if (d3Node.data._id === rootData._id) {
                } else {
                    const targetRootData = JSON.parse(JSON.stringify(stripParent(rootData)));
                    (function removeAndPromote(n, id) {
                        const c = n.children || n._children;
                        if (!c) return false;
                        const i = c.findIndex(x => x._id === id);
                        if (i > -1) {
                            const targetNode = c[i];
                            const targetChildren = targetNode.children || targetNode._children || [];
                            c.splice(i, 1, ...targetChildren);
                            if (c.length === 0) { delete n.children; delete n._children; }
                            return true;
                        }
                        for (let x of c) { if (removeAndPromote(x, id)) return true; }
                        return false;
                    })(targetRootData, d3Node.data._id);
                    
                    window.formatInputState = {}; window.manualFormatStates = {};
                    applyStateChange(targetRootData, true, false);
                }
            }
            else if (newVal !== normalizedOld) {
                const targetRootData = JSON.parse(JSON.stringify(stripParent(rootData)));
                (function update(n, id, txt) { 
                    if(n._id === id) { n.content = txt; return true; } 
                    const c = n.children || n._children; 
                    if(c) { for (let x of c) if(update(x, id, txt)) return true; } 
                    return false; 
                })(targetRootData, d3Node.data._id, newVal);
                
                applyStateChange(targetRootData, true, false);
            }
            container.remove();
        }
        
        input.addEventListener('keydown', (e) => { 
            if (e.key === 'Enter') {
                if (e.altKey || e.shiftKey) {
                    e.preventDefault();
                    const selection = window.getSelection();
                    if (!selection.rangeCount) return;
                    const range = selection.getRangeAt(0);
                    const br = document.createElement('br');
                    range.deleteContents(); range.insertNode(br); range.setStartAfter(br); range.setEndAfter(br);
                    selection.removeAllRanges(); selection.addRange(range); autoResize();
                } else {
                    e.preventDefault(); save();
                }
            } else if (e.key === 'Escape') {
                container.remove(); 
            } 
        }); 
        
        input.addEventListener('blur', () => { requestAnimationFrame(() => { if (document.activeElement !== input) save(); }); });
    }, true);
    
    document.getElementById('restore-btn').addEventListener('click', () => { 
        if (isAnimating) return; 
        window.formatInputState = {}; window.manualFormatStates = {};
        window.isManualPrintOrientation = false; 
        applyStateChange(JSON.parse(JSON.stringify(originalRootData)), true, true); 
    });

    function executeFormatBranch(targetBranchId) {
        if (isAnimating) return;
        
        const limits = window.formatInputState[targetBranchId];
        if (!limits) return;

        const targetRootData = JSON.parse(JSON.stringify(stripParent(rootData)));
        
        let targetBranch = null;
        let startDepth = 2;
        
        if (targetRootData._id === targetBranchId) {
            targetBranch = targetRootData;
            startDepth = 1;
        } else if (targetRootData.children) {
            targetBranch = targetRootData.children.find(c => c._id === targetBranchId);
        }
        if (!targetBranch) return; 
        
        const applyFormatting = (node, depth) => {
            if (limits.hasOwnProperty(depth) && node.content) {
                let limit = limits[depth];
                node.content = wrapTextHTMLSafe(node.content, limit);
            }
            if (depth !== 1) {
                let children = node.children || node._children;
                if (children) {
                    children.forEach(child => applyFormatting(child, depth + 1));
                }
            }
        };

        applyFormatting(targetBranch, startDepth);
        applyStateChange(targetRootData, true, false);
    }

    const pngScaleInput = document.getElementById('png-scale');
    const savePngBtn = document.getElementById('save-png-btn');

    pngScaleInput.addEventListener('focus', function() { this.select(); });
    pngScaleInput.addEventListener('click', function() { this.select(); });
    pngScaleInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') { e.preventDefault(); this.select(); savePngBtn.click(); }
    });

    savePngBtn.addEventListener('click', () => {
        if (isAnimating) return;
        pngScaleInput.select(); 
        
        const btn = savePngBtn;
        const originalText = btn.innerText;
        btn.innerText = "处理中...";
        btn.disabled = true;

        const restoreBtn = () => { btn.innerText = originalText; btn.disabled = false; };

        try {
            const svgElement = document.getElementById('mindmap-svg');
            const rootGroup = svgElement.querySelector('g');
            if (!rootGroup) throw new Error("未找到脑图节点");

            const bbox = rootGroup.getBBox();
            const padding = 50; 
            const width = Math.ceil(bbox.width + padding * 2);
            const height = Math.ceil(bbox.height + padding * 2);

            const clone = svgElement.cloneNode(true);
            clone.setAttribute('width', width);
            clone.setAttribute('height', height);
            clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

            const g = clone.querySelector('g');
            if (g) g.setAttribute('transform', `translate(${padding - bbox.x}, ${padding - bbox.y}) scale(1)`);

            const originalFos = svgElement.querySelectorAll('foreignObject');
            clone.querySelectorAll('foreignObject').forEach((fo, idx) => {
                const origFo = originalFos[idx];
                if (!origFo) return;
                
                const rootStyle = window.getComputedStyle(origFo.firstElementChild || origFo);
                
                const x = parseFloat(fo.getAttribute('x') || 0);
                const y = parseFloat(fo.getAttribute('y') || 0);
                const h = parseFloat(fo.getAttribute('height') || 20);
                
                const fontSizeNum = parseFloat(rootStyle.fontSize) || 14;
                const lineHeight = parseFloat(rootStyle.lineHeight) || (fontSizeNum * 1.3);
                
                let lineCount = 1;
                const countLines = (node) => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        if (node.tagName.toLowerCase() === 'br') lineCount++;
                        node.childNodes.forEach(countLines);
                    }
                };
                countLines(origFo);
                
                const totalTextHeight = lineCount * lineHeight;
                const startY = y + (h - totalTextHeight) / 2 + (fontSizeNum * 0.85);
                
                const textNode = document.createElementNS('http://www.w3.org/2000/svg', 'text');
                textNode.setAttribute('x', x);
                textNode.setAttribute('font-family', rootStyle.fontFamily || 'sans-serif');
                textNode.setAttribute('font-size', rootStyle.fontSize || '14px');
                textNode.setAttribute('fill', rootStyle.color || '#333');
                
                let currentY = startY;
                let currentLineSpan = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
                currentLineSpan.setAttribute('x', x);
                currentLineSpan.setAttribute('y', currentY);
                textNode.appendChild(currentLineSpan);

                const traverseDOM = (node) => {
                    if (node.nodeType === Node.TEXT_NODE) {
                        let text = node.textContent;
                        text = text.replace(/[\u200B-\u200D\uFEFF]/g, ''); 
                        text = text.replace(/[ \n\r\t]+/g, ' '); 
                        if (text === '') return;
                        
                        const tspan = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
                        tspan.setAttribute('xml:space', 'preserve');
                        tspan.textContent = text;
                        
                        const parentEl = node.parentElement;
                        if (parentEl) {
                            const style = window.getComputedStyle(parentEl);
                            if (style.color) tspan.setAttribute('fill', style.color);
                            if (style.fontWeight === 'bold' || parseInt(style.fontWeight) >= 600) {
                                tspan.setAttribute('font-weight', 'bold');
                            }
                            if (style.fontStyle === 'italic') {
                                tspan.setAttribute('font-style', 'italic');
                            }
                        }
                        currentLineSpan.appendChild(tspan);
                        
                    } else if (node.nodeType === Node.ELEMENT_NODE) {
                        const tag = node.tagName.toLowerCase();
                        if (tag === 'br') {
                            currentY += lineHeight;
                            currentLineSpan = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
                            currentLineSpan.setAttribute('x', x);
                            currentLineSpan.setAttribute('y', currentY);
                            textNode.appendChild(currentLineSpan);
                        } else {
                            const style = window.getComputedStyle(node);
                            if (style.display === 'none') return;
                            node.childNodes.forEach(traverseDOM);
                        }
                    }
                };

                traverseDOM(origFo);

                if (textNode.childNodes.length === 0 || (textNode.childNodes.length === 1 && textNode.childNodes[0].childNodes.length === 0)) {
                    const textarea = document.createElement('textarea');
                    textarea.innerHTML = fo.textContent || ' ';
                    textNode.setAttribute('y', y + h * 0.7);
                    textNode.textContent = textarea.value.replace(/[\u200B-\u200D\uFEFF]/g, '');
                }

                fo.parentNode.replaceChild(textNode, fo);
            });

            const svgData = new XMLSerializer().serializeToString(clone);
            const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
            const imgSrc = URL.createObjectURL(blob);

            const img = new Image();
            img.onload = () => {
                try {
                    const canvas = document.createElement('canvas');
                    let scaleInput = parseFloat(pngScaleInput.value) || 2.5;
                    const scale = Math.max(0.5, Math.min(10, scaleInput)); 
                    
                    canvas.width = width * scale;
                    canvas.height = height * scale;
                    const ctx = canvas.getContext('2d');
                    
                    ctx.imageSmoothingEnabled = true;
                    ctx.imageSmoothingQuality = 'high';
                    ctx.scale(scale, scale);
                    
                    ctx.fillStyle = '#f8f9fa';
                    ctx.fillRect(0, 0, width, height);
                    ctx.drawImage(img, 0, 0);
                    
                    let docName = '未命名';
                    if (rootData && rootData.content) {
                        const textarea = document.createElement('textarea');
                        textarea.innerHTML = rootData.content.replace(/<[^>]+>/g, '').trim();
                        docName = textarea.value || '未命名文档';
                    }
                    
                    const dataURL = canvas.toDataURL('image/png', 1.0); 
                    const a = document.createElement('a');
                    a.download = `${docName}_脑图.png`;
                    a.href = dataURL; 
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    
                } catch (e) {
                } finally {
                    URL.revokeObjectURL(imgSrc);
                    restoreBtn();
                }
            };
            
            img.onerror = (e) => {
                URL.revokeObjectURL(imgSrc);
                restoreBtn();
            };
            
            img.src = imgSrc;

        } catch (globalErr) {
            restoreBtn();
        }
    });

    const btnPortrait = document.getElementById('btn-portrait');
    const btnLandscape = document.getElementById('btn-landscape');
    const printScaleInput = document.getElementById('print-scale');
    const printBtn = document.getElementById('print-btn');
    
    printScaleInput.addEventListener('focus', function() { this.select(); });
    printScaleInput.addEventListener('click', function() { this.select(); });
    
    printScaleInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') { e.preventDefault(); this.select(); printBtn.click(); }
    });
    
    btnPortrait.addEventListener('click', () => { 
        window.isManualPrintOrientation = true; 
        btnPortrait.classList.add('active'); 
        btnLandscape.classList.remove('active'); 
    });
    btnLandscape.addEventListener('click', () => { 
        window.isManualPrintOrientation = true; 
        btnLandscape.classList.add('active'); 
        btnPortrait.classList.remove('active'); 
    });

    printBtn.addEventListener('click', () => {
        printScaleInput.select(); 
        const scaleInput = parseFloat(printScaleInput.value) || 100;
        const isLandscape = btnLandscape.classList.contains('active');
        const g = svgEl.querySelector('g');
        if (!g) return;

        const bbox = g.getBBox();
        const origWidth = svgEl.style.width;
        const origHeight = svgEl.style.height;
        const origViewBox = svgEl.getAttribute('viewBox');
        const origTransform = g.getAttribute('transform');
        const origPreserve = svgEl.getAttribute('preserveAspectRatio');

        const printStyle = document.createElement('style');
        printStyle.id = 'print-custom-style';
        printStyle.innerHTML = `
            @media print {
                @page { size: ${isLandscape ? 'landscape' : 'portrait'}; margin: 0; }
                body, html { background: white !important; margin: 0 !important; padding: 0 !important; width: 100% !important; height: 100% !important; overflow: visible !important; }
                #toolbar, #error-msg, #edit-container { display: none !important; }
                #mindmap-svg {
                    position: absolute !important;
                    top: 0 !important;
                    left: 0 !important;
                    width: ${scaleInput}% !important;
                    height: ${scaleInput}% !important;
                    overflow: visible !important;
                }
            }
        `;
        document.head.appendChild(printStyle);

        svgEl.setAttribute('viewBox', `${bbox.x} ${bbox.y} ${bbox.width} ${bbox.height}`);
        svgEl.setAttribute('preserveAspectRatio', 'xMinYMin meet');
        g.setAttribute('transform', '');

        let isCleaned = false;
        const cleanup = () => {
            if (isCleaned) return;
            isCleaned = true;
            if (document.getElementById('print-custom-style')) document.head.removeChild(printStyle);
            svgEl.style.width = origWidth;
            svgEl.style.height = origHeight;
            if (origViewBox) svgEl.setAttribute('viewBox', origViewBox); else svgEl.removeAttribute('viewBox');
            if (origPreserve) svgEl.setAttribute('preserveAspectRatio', origPreserve); else svgEl.removeAttribute('preserveAspectRatio');
            g.setAttribute('transform', origTransform || '');
            window.removeEventListener('afterprint', cleanup);
        };

        window.addEventListener('afterprint', cleanup);
        setTimeout(() => {
            window.print();
            setTimeout(cleanup, 1500); 
        }, 150);
    });
}