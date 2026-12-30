const pages = {
    fraud: ['Card fraud', 'Fraud review queue', 'How many fraud cases can analysts find with a fixed review budget?'],
    churn: ['Customer churn', 'Churn outreach', 'Compare targeting strategies before investing in a retention campaign.'],
    match: ['Résumé match', 'Résumé evidence', 'Compare your experience with a job description. Only add skills you can demonstrate.'],
    ask: ['PDF research', 'Ask a document', 'Search selectable PDF text with page references. Local generation is optional.'],
    coach: ['Interview practice', 'Interview studio', 'Rehearse a structured answer, then use the follow-up to refine it.'],
    retail: ['E-commerce', 'Revenue quality', 'Track gross sales, credits and net revenue across international markets.'],
    blink: ['Blinkit sales', 'Grocery sales mix', 'Explore the Blinkit practice workbook by outlet format and location tier.'],
    jobs: ['India jobs', 'Skills by city', 'Explore Naukri listings from 2015–16. These are not current openings.'],
    ipl: ['IPL batting', 'Batting by phase', 'Compare scoring rates with a minimum sample size. IPL 2018–2025.'],
    risk: ['Market risk', 'Historical market risk', 'Compare daily losses for a two-asset portfolio with daily rebalancing.']
};
const $ = s => document.querySelector(s),
    work = $('#work');
const fmt = n => n.toLocaleString('en-US', {
        maximumFractionDigits: 2
    }),
    pct = n => fmt(n * 100) + '%';
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const sum = (a, i) => a.reduce((s, r) => s + r[i], 0);
const unique = (a, i) => [...new Set(a.map(r => r[i]))].sort();
const all = 'All';
const options = items => items.map(x => '<option>' + esc(x) + '</option>').join('');
const fields = (items) => items.map(([label, values]) => '<label>' + label + '<select>' + options(values) + '</select></label>').join('');
const metrics = items => '<div class="metrics">' + items.map(([k, v]) => '<div>' + k + '<b>' + esc(v) + '</b></div>').join('') + '</div>';
const panel = (title, body) => '<section class="panel"><h2>' + esc(title) + '</h2>' + body + '</section>';
const note = s => '<div class="note">' + esc(s) + '</div>';

function bars(items, format = fmt) {
    const max = Math.max(0.0001, ...items.map(r => Math.abs(r[1])));
    return items.map(([k, v]) => '<div class="row"><span>' + esc(k) + '</span><i><em style="width:' + Math.abs(v) * 100 / max + '%"></em></i><b>' + format(v) + '</b></div>').join('');
}

function line(values, start, end) {
    const lo = Math.min(...values),
        hi = Math.max(...values);
    const path = values.map((v, i) => [i * 800 / (values.length - 1), 175 - 155 * (v - lo) / (hi - lo || 1)].join(',')).join(' ');
    return '<svg viewBox="0 0 800 190" role="img" aria-label="Trend from ' + fmt(lo) + ' minimum to ' + fmt(hi) + ' maximum"><polygon fill="#e4f3eb" points="0,185 ' + path + ' 800,185"/><polyline fill="none" stroke="#12655c" stroke-width="2.5" points="' + path + '"/></svg><div class="axis"><span>' + start + '</span><span>Range ' + fmt(lo) + ' – ' + fmt(hi) + '</span><span>' + end + '</span></div>';
}

function interactive(config, draw) {
    work.innerHTML = '<div class="controls">' + fields(config) + '</div><div id="results"></div>';
    const update = () => $('#results').innerHTML = draw(...Array.from(work.querySelectorAll('select'), s => s.value));
    work.querySelector('.controls').onchange = update;
    update();
}

function evaluateModel(id, d) {
    const fraud = id === 'fraud',
        counts = d.models[0].curve.map(r => r[0]);
    const preferred = counts[fraud ? 1 : 6];
    interactive([
        [fraud ? 'Transactions reviewed' : 'Customers contacted', [preferred, ...counts.filter(x => x !== preferred)]],
        ['Ranking model', d.models.map(r => r.name).reverse()]
    ], (budget, name) => {
        const hit = m => m.curve.find(r => r[0] === +budget)[1];
        const h = hit(d.models.find(m => m.name === name));
        return metrics([
                ['Precision', pct(h / budget)],
                ['Recall', pct(h / d.positive)],
                ['True positives', fmt(h) + ' / ' + fmt(d.positive)]
            ]) +
            panel('Cases found at this budget', bars([...d.models.map(m => [m.name, hit(m)]), ['Random · expected', budget * d.positive / d.n]])) +
            note(fmt(budget - h) + ' false positives and ' + fmt(d.positive - h) + ' missed cases. ' + (fraud ? 'Flag for review only.' : 'A churn score cannot establish who will respond to outreach.')) +
            panel('Average precision across thresholds', bars(d.models.map(m => [m.name, m.ap]), pct) + '<p>' + fmt(d.n) + ' held-out records · ' + pct(d.positive / d.n) + ' positive. ' + (fraud ? 'ULB card transactions, second day. Class weighting selected after inspecting results.' : 'IBM Telco sample, stratified 25% holdout.') + '</p>');
    });
}

function dashboards(id, d) {
    if (id === 'fraud' || id === 'churn') return evaluateModel(id, d);
    if (id === 'jobs') return interactive([
        ['City', d.map(r => r[0])],
        ['Display', ['Share', 'Mentions']]
    ], (city, mode) => {
        const [, n, skills] = d.find(r => r[0] === city), top = Object.entries(skills).sort((a, b) => b[1] - a[1]);
        return metrics([
            ['Listings', fmt(n)],
            ['Most mentioned', top[0][0]],
            ['Python share', pct(skills.Python / n)]
        ]) + panel('Skill mentions in titles and descriptions', bars(top.map(([k, v]) => [k, mode === 'Share' ? v / n : v]), mode === 'Share' ? pct : fmt)) + note('One job can mention multiple cities and skills. A mention does not establish a requirement.');
    });
    if (id === 'blink') return interactive([
        ['Location tier', [all, ...unique(d, 0)]],
        ['Outlet format', [all, ...unique(d, 2)]]
    ], (tier, type) => {
        const a = d.filter(r => (tier === all || tier === r[0]) && (type === all || type === r[2]));
        if (!a.length) return note('No outlets for this combination.');
        const rows = unique(a, 1).map(k => [k, sum(a.filter(r => r[1] === k), 3)]).sort((a, b) => b[1] - a[1]);
        return metrics([
            ['Total sales', fmt(sum(a, 3))],
            ['Item records', fmt(sum(a, 4))],
            ['Mean per record', fmt(sum(a, 3) / sum(a, 4))]
        ]) + panel('Sales by category', bars(rows)) + note('Practice data. The sales currency and transaction dates are unspecified.');
    });
    if (id === 'ipl') return interactive([
        ['Season', ['2025', all, ...unique(d, 0).reverse().slice(1)]],
        ['Overs', ['Death', 'Middle', 'Powerplay', all]],
        ['Minimum balls', [50, 20, 100, 200]]
    ], (year, phase, min) => {
        const a = d.filter(r => (year === all || year === r[0]) && (phase === all || phase === r[1]));
        const players = unique(a, 2).map(k => {
            const p = a.filter(r => r[2] === k);
            return [k, sum(p, 3), sum(p, 4), sum(p, 5)]
        }).filter(r => r[1] >= min).sort((x, y) => y[2] / y[1] - x[2] / x[1]);
        if (!players.length) return note('Lower the minimum sample size.');
        const [name, n, r, b] = players[0];
        return metrics([
            ['Highest strike rate', name],
            ['Runs / balls', r + ' / ' + n],
            ['Boundary balls', pct(b / n)]
        ]) + panel('Runs per 100 balls · top ten', bars(players.slice(0, 10).map(([k, n, r]) => [k, r * 100 / n]))) + note('Cricsheet · Overs 1–6, 7–15 and 16–20. Wides and super overs excluded.');
    });
    if (id === 'retail') return interactive([
        ['Market', [all, ...unique(d, 0)]],
        ['Metric', ['Net revenue', 'Gross sales', 'Credits']]
    ], (country, metric) => {
        const a = d.filter(r => country === all || country === r[0]),
            g = sum(a, 2),
            c = sum(a, 3);
        const rows = unique(a, 1).map(m => {
            const t = a.filter(r => r[1] === m);
            return [m, metric === 'Credits' ? sum(t, 3) : sum(t, 2) - (metric === 'Net revenue' ? sum(t, 3) : 0)]
        });
        return metrics([
            ['Net revenue', '£' + fmt(g - c)],
            ['Credit ratio', g ? pct(c / g) : '—'],
            ['Orders', fmt(sum(a, 4))]
        ]) + panel(metric + ' · GBP by observed month', bars(rows, v => '£' + fmt(v))) + note('UCI Online Retail · December 2011 ends on the 9th. Credits are booked in the month recorded. Bar length shows absolute value.');
    });
    if (id === 'risk') {
        const names = ['MSFT', 'IBM', 'SBUX', 'AAPL', 'GSPC'];
        return interactive([
            ['First asset', names],
            ['Second asset', [...names].reverse()],
            ['First weight (%)', [50, 0, 25, 75, 100]],
            ['Sessions', [756, 252, 1260, 'All']]
        ], (x, y, w, t) => {
            const prices = d.slice(t === all ? 0 : -Number(t) - 1),
                returns = [],
                wealth = [100];
            let peak = 100,
                dd = 0;
            for (let i = 1; i < prices.length; i++) {
                const change = k => prices[i][names.indexOf(k) + 1] / prices[i - 1][names.indexOf(k) + 1] - 1;
                const r = change(x) * w / 100 + change(y) * (1 - w / 100);
                returns.push(r);
                const value = wealth.at(-1) * (1 + r);
                wealth.push(value);
                peak = Math.max(peak, value);
                dd = Math.min(dd, value / peak - 1);
            }
            const tail = returns.sort((a, b) => a - b).slice(0, Math.ceil(.05 * returns.length));
            return metrics([
                ['Worst drawdown', pct(dd)],
                ['Daily 95% VaR', pct(-tail.at(-1))],
                ['Expected shortfall', pct(-tail.reduce((a, b) => a + b) / tail.length)]
            ]) + panel('Growth of 100', line(wealth, prices[0][0], prices.at(-1)[0])) + note('Historical price series ending in 2016. Tail losses are empirical estimates. No costs or dividend adjustments added.');
        });
    }
}
const questions = ['Tell me about a project where your analysis changed a decision.', 'How did you detect and prevent data leakage?', 'Describe a SQL query you optimized and how you tested it.', 'Tell me about a model that failed and what you learned.', 'How did you explain uncertainty to a stakeholder?'];

function studio(id) {
    const pdf = '<label>PDF · 5 MB maximum<input type="file" accept=".pdf" name="file" ' + (id === 'ask' ? 'required' : '') + '></label>';
    const area = (key, label, placeholder, required = true) => '<label>' + label + '<textarea name="' + key + '" placeholder="' + placeholder + '" ' + (required ? 'required' : '') + '></textarea></label>';
    const config = {
        match: [area('job', 'Job description', 'Paste a role with responsibilities and technical requirements.') + area('resume', 'Résumé text or upload below', 'Paste your experience. An uploaded PDF takes priority.', false) + pdf, 'Compare skills'],
        ask: [pdf + area('question', 'Question', 'What evidence supports the forecast?'), 'Find evidence'],
        coach: ['<label>Interview question<select name="question">' + options(questions) + '</select></label>' + area('answer', 'Your response', 'Explain your role, actions, result and learning.'), 'Review response']
    } [id];
    work.innerHTML = note(id === 'match' ? 'Keyword coverage only. This is a self-review tool, not a hiring score.' : 'Runs locally. With no Ollama model configured, answers use retrieval or rule-based coaching.') + '<form>' + config[0] + '<button>' + config[1] + '</button></form><div id="results"></div>';
    const form = $('form'),
        out = $('#results');
    if (id === 'coach' && window.speechSynthesis) {
        const read = document.createElement('button');
        read.type = 'button';
        read.textContent = 'Read question aloud';
        read.onclick = () => speechSynthesis.speak(new SpeechSynthesisUtterance(form.elements.question.value));
        form.append(read);
    }
    form.onsubmit = async e => {
        e.preventDefault();
        out.textContent = 'Analyzing…';
        form.querySelector('button').disabled = true;
        try {
            const response = await fetch('/' + id, {
                    method: 'POST',
                    body: new FormData(form)
                }),
                r = await response.json();
            if (!response.ok) throw Error(typeof r.detail === 'string' ? r.detail : 'Check the length of your input.');
            const excerpts = (r.evidence || []).map(v => panel(id === 'ask' ? 'Page ' + v.page : 'Relevant text', '<p>' + esc(v.text) + '</p>')).join('');
            if (id === 'ask') out.innerHTML = note(r.answer) + excerpts;
            if (id === 'match') out.innerHTML = panel('Skills mentioned in both', esc(r.present.join(' · ') || 'No dictionary overlap')) + panel('Check for missing evidence', esc(r.missing.join(' · ') || 'No other dictionary skills detected')) + excerpts;
            if (id === 'coach') out.innerHTML = panel('Language cues · heuristic checks', Object.entries(r.checks).map(([k, v]) => '<p>' + k + ' — ' + (v ? 'cue detected' : 'review this point') + '</p>').join('')) + note(r.follow);
        } catch (error) {
            out.textContent = error.message
        } finally {
            form.querySelector('button').disabled = false
        }
    };
}
async function route() {
    const key = location.hash.slice(1),
        id = Object.hasOwn(pages, key) ? key : 'fraud';
    const [label, title, desc] = pages[id];
    $('nav').innerHTML = Object.entries(pages).map(([k, v], i) => (i === 0 ? '<small>Applied AI</small>' : i === 5 ? '<small>Analytics</small>' : '') + '<a href="#' + k + '" class="' + (id === k ? 'on' : '') + '">' + v[0] + '</a>').join('');
    $('nav .on').scrollIntoView({
        block: 'nearest',
        inline: 'nearest'
    });
    $('#section').textContent = 'Portfolio / ' + label;
    $('h1').textContent = title;
    $('#sub').textContent = desc;
    work.textContent = 'Loading…';
    if (['match', 'ask', 'coach'].includes(id)) return window.snapshot ? work.innerHTML = note("Start the local Python server for document and interview tools. Setup instructions are in the GitHub README.") : studio(id);
    try {
        const d = window.snapshot?.[id] ?? await (await fetch('/data/' + id + '.json')).json();
        if (location.hash.slice(1) === key) dashboards(id, d)
    } catch (error) {
        work.textContent = 'Report unavailable. Check the local data folder.';
        console.error(error)
    }
}
window.onhashchange = route;
route();