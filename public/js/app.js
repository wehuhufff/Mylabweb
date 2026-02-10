/**
 * MyLabWeb 核心逻辑脚本 - 最终优化版
 */

document.addEventListener('DOMContentLoaded', () => {
    // 异步获取实验室全局数据
    fetch('/api/data')
        .then(res => res.json())
        .then(data => {
            renderCommon(data);
            const path = window.location.pathname;

            // 路由分发逻辑
            if (path.includes('index.html') || path === '/' || path.endsWith('/')) {
                renderIndex(data);
            } else if (path.includes('news.html')) {
                renderNewsPage(data.index.news);
            } else if (path.includes('pi.html')) {
                renderPI(data.pi);
            } else if (path.includes('research.html')) {
                renderResearchPage(data.research);
            } else if (path.includes('competitions.html')) {
                renderCompetitionPage(data.competitions);
            } else if (path.includes('members.html')) {
                renderMembers(data.members);
            } else if (path.includes('contact.html')) {
                renderContact(data);
            }
        })
        .catch(err => console.error("数据加载失败，请检查 JSON 路径或格式:", err));
});

/** --- 1. 通用渲染：导航与页脚 --- **/
function renderCommon(data) {
    const brands = document.querySelectorAll('.navbar-brand');
    if (brands.length > 0) {
        brands.forEach(el => {
            el.innerHTML = `${data.common.lab_name}`;
        });
    }

    const footerPs = document.querySelectorAll('.footer-unified p');
    if (footerPs.length > 0) {
        footerPs.forEach(el => {
            el.innerHTML = `${data.common.copyright} | <i class="bi bi-geo-alt-fill"></i> ${data.common.address} | <a href="contact.html" class="text-white text-decoration-none">联系我们</a>`;
        });
    }
}

/** --- 2. 导师介绍渲染 --- **/
function renderPI(pi) {
    if (!pi) return;
    const setSafeText = (selector, text) => { const el = document.querySelector(selector); if (el) el.innerText = text; };
    const setSafeHTML = (selector, html) => { const el = document.querySelector(selector); if (el) el.innerHTML = html; };

    setSafeText('#pi-name', pi.name);
    setSafeText('#pi-title', pi.title);
    setSafeHTML('#pi-email', `<i class="bi bi-envelope-fill me-2 text-primary"></i>${pi.email}`);
    setSafeHTML('#pi-office', `<i class="bi bi-geo-alt-fill me-2 text-primary"></i>${pi.office}`);
    setSafeHTML('#pi-bio', pi.bio.replace(/\n/g, '<br>'));

    const dirContainer = document.querySelector('#directions-container');
    if (dirContainer && pi.research_directions) {
        dirContainer.innerHTML = pi.research_directions.map(d => `
            <div class="col-md-6 mb-3">
                <div class="p-3 border rounded-3 bg-white h-100 shadow-sm border-start border-4 border-primary">
                    <h5 class="fw-bold text-primary"><i class="bi ${d.icon} me-2"></i>${d.title}</h5>
                    <p class="small text-muted mb-0">${d.desc}</p>
                </div>
            </div>`).join('');
    }

    const recruitList = document.querySelector('#recruitment-list');
    if (recruitList) recruitList.innerHTML = pi.recruitment.map(r => `<li>${r}</li>`).join('');

    const eduContainer = document.querySelector('#edu-container');
    if (eduContainer) {
        eduContainer.innerHTML = pi.education.map(e => `
            <div class="mb-3 border-start border-2 border-primary ps-3 py-1">
                <h6 class="fw-bold mb-0">${e.year} | ${e.school}</h6>
                <p class="small text-muted mb-0">${e.degree}</p>
            </div>`).join('');
    }
}

/** --- 3. 核心分页逻辑 --- **/
let rState = {
    papers: { data: [], filtered: [], current: 1, size: 8, container: '#paper-list-container', pag: '#paper-pagination', anchor: 'papers' },
    projects: { data: [], filtered: [], current: 1, size: 4, container: '#project-list-container', pag: '#project-pagination', anchor: 'projects' },
    ip: { data: [], filtered: [], current: 1, size: 8, container: '#ip-list-container', pag: '#ip-pagination', anchor: 'ip' },
    competitions: { data: [], filtered: [], current: 1, size: 8, container: '#comp-list-container', pag: '#comp-pagination', anchor: 'competitions' },
    news: { data: [], filtered: [], current: 1, size: 10, container: '#news-list-full', pag: '#news-pagination', anchor: 'news' }
};

function renderResearchPage(res) {
    const sortedPapers = res.papers.sort((a, b) => {
        const getWeight = (paper) => {
            const sciStr = (paper.sci || "").toLowerCase();
            const journalStr = (paper.journal || "").toLowerCase();
            const combined = sciStr + " " + journalStr;
            const isTop = combined.includes('top');
            if (sciStr.includes('一区') || sciStr.includes('q1')) return isTop ? 11 : 12;
            if (sciStr.includes('二区') || sciStr.includes('q2')) return isTop ? 13 : 14;
            if (sciStr.includes('三区') || sciStr.includes('q3')) return isTop ? 15 : 16;
            if (sciStr.includes('四区') || sciStr.includes('q4') || sciStr.includes('sci')) return isTop ? 17 : 18;
            if (sciStr.includes('核心') || sciStr.includes('cscd') || sciStr.includes('北大') || journalStr.includes('核心')) return 21;
            if (combined.includes('ccf-a') || combined.includes('ccf a')) return 31;
            if (combined.includes('ccf-b') || combined.includes('ccf b')) return 32;
            if (combined.includes('ccf-c') || combined.includes('ccf c')) return 33;
            if (combined.includes('会议') || combined.includes('conference') || combined.includes('proc')) return 41;
            return 50; 
        };
        const weightA = getWeight(a);
        const weightB = getWeight(b);
        if (weightA !== weightB) return weightA - weightB;
        if (weightA < 30) {
            const ifA = parseFloat(a.if) || 0;
            const ifB = parseFloat(b.if) || 0;
            if (ifA !== ifB) return ifB - ifA; 
        } 
        return parseInt(b.year) - parseInt(a.year);
    });

    rState.papers.data = rState.papers.filtered = sortedPapers;
    rState.projects.data = rState.projects.filtered = res.projects;
    rState.ip.data = rState.ip.filtered = res.ip;
    
    initFilter('papers');
    updateUI('papers');
    updateUI('projects');
    updateUI('ip');
}

function renderCompetitionPage(compData) {
    rState.competitions.data = rState.competitions.filtered = compData;
    initFilter('competitions');
    updateUI('competitions');
}

function renderNewsPage(newsData) {
    if (!newsData) return;
    const sortedNews = [...newsData].sort((a, b) => new Date(b.date) - new Date(a.date));
    sortedNews.forEach(item => {
        if (item.date) item.year = item.date.substring(0, 4);
        else item.year = '其他';
    });
    rState.news.data = rState.news.filtered = sortedNews;
    initFilter('news');
    updateUI('news');
}

function initFilter(type) {
    const filterContainer = document.getElementById('year-filter');
    if (!filterContainer) return;

    if (type === 'news') {
        filterContainer.innerHTML = `
            <div class="news-search-box">
                <label class="form-label small fw-bold text-muted mb-2">按年份查找</label>
                <div class="input-group news-search-group shadow-sm">
                    <input type="number" id="news-year-input" class="form-control" placeholder="年份 (如 2025)" 
                           onkeypress="if(event.keyCode===13) handleNewsSearch('${type}')">
                    <button class="btn btn-primary" onclick="handleNewsSearch('${type}')">
                        <i class="bi bi-search"></i>
                    </button>
                </div>
                <button class="btn btn-link text-decoration-none btn-sm w-100 mt-2 text-secondary" 
                        onclick="resetNewsFilter('${type}')">
                    <i class="bi bi-arrow-counterclockwise me-1"></i>显示全部
                </button>
            </div>
        `;
        return;
    }

    filterContainer.className = 'filter-wrapper-pills'; 
    const years = [...new Set(rState[type].data.map(item => item.year))].sort().reverse();
    const html = `
        <button id="btn-all-${type}" class="filter-btn-pill active" onclick="resetResearchFilter('${type}')">全部</button>
        <select id="select-${type}" class="filter-select-pill" onchange="handleYearSelect(this, '${type}')">
            <option value="" selected disabled>按年份筛选...</option>
            ${years.map(yr => `<option value="${yr}">${yr} 年</option>`).join('')}
        </select>
    `;
    filterContainer.innerHTML = html;
}

window.resetResearchFilter = function(type) {
    rState[type].filtered = rState[type].data;
    rState[type].current = 1;
    document.getElementById(`btn-all-${type}`).classList.add('active');
    const select = document.getElementById(`select-${type}`);
    if (select) { select.value = ""; select.classList.remove('active'); }
    updateUI(type);
};

window.handleYearSelect = function(selectEl, type) {
    const year = selectEl.value;
    if (!year) return;
    rState[type].filtered = rState[type].data.filter(item => item.year == year);
    rState[type].current = 1;
    document.getElementById(`btn-all-${type}`).classList.remove('active');
    selectEl.classList.add('active'); 
    updateUI(type);
};

window.handleNewsSearch = function(type) {
    const input = document.getElementById('news-year-input');
    const year = input.value.trim();
    if (!year) { alert("请输入年份"); return; }
    rState[type].filtered = rState[type].data.filter(item => item.year == year);
    rState[type].current = 1;
    updateUI(type);
    const countEl = document.getElementById('news-count');
    if(countEl) countEl.innerText = rState[type].filtered.length;
};

window.resetNewsFilter = function(type) {
    document.getElementById('news-year-input').value = '';
    rState[type].filtered = rState[type].data;
    rState[type].current = 1;
    updateUI(type);
    const countEl = document.getElementById('news-count');
    if(countEl) countEl.innerText = rState[type].filtered.length;
};

function updateUI(type) {
    const s = rState[type];
    const startIndex = (s.current - 1) * s.size;
    const pageData = s.filtered.slice(startIndex, startIndex + s.size);
    const container = document.querySelector(s.container);
    if (!container) return;

    const countEl = document.getElementById(type + '-count');
    if (countEl) countEl.innerText = s.filtered.length;

    if (type === 'papers') {
        container.innerHTML = pageData.map(p => {
            const sciStr = (p.sci || "").toUpperCase();
            const isTop = sciStr.includes('TOP');
            let badgesHtml = '';
            if (isTop) badgesHtml += `<span class="meta-tag tag-purple"><i class="bi bi-award-fill me-1"></i>Top</span>`;
            let displayRank = p.sci.replace(/top/gi, '').trim(); 
            const rawSci = p.sci || ""; 
            if (/EI/i.test(rawSci) && (/会议/i.test(rawSci) || /Conference/i.test(rawSci))) displayRank = "EI会议";
            else {
                displayRank = displayRank.replace(/^OTHER\s*/i, '').replace(/^Conference\s*/i, '');
                if (displayRank === '会议EI') displayRank = 'EI会议';
            }
            if(displayRank) {
                let tagClass = 'tag-gray';
                if (sciStr.includes('一区') || sciStr.includes('Q1')) tagClass = 'tag-red';
                else if (sciStr.includes('二区') || sciStr.includes('Q2')) tagClass = 'tag-blue';
                else if (sciStr.includes('三区') || sciStr.includes('Q3')) tagClass = 'tag-green';
                else if (sciStr.includes('四区') || sciStr.includes('Q4')) tagClass = 'tag-amber';
                else if (sciStr.includes('CCF A')) tagClass = 'tag-green';
                else if (sciStr.includes('CCF')) tagClass = 'tag-lime'; 
                else if (displayRank === 'EI会议' || displayRank === 'EI') tagClass = 'tag-cyan';
                badgesHtml += `<span class="meta-tag ${tagClass}">${displayRank}</span>`;
            }
            if (p.if && p.if !== '0' && p.if !== '') badgesHtml += `<span class="meta-tag tag-indigo">IF: ${p.if}</span>`;
            const cnTitleHtml = p.title_cn ? `<div class="mt-1 text-secondary fw-normal" style="font-size: 0.95rem; line-height: 1.4;">${p.title_cn}</div>` : '';
            return `
            <div class="research-card" onclick='openPaperDetail(${JSON.stringify(p)})'>
                <div class="res-header">
                    <div style="flex: 1; padding-right: 20px;">
                        <h4 class="res-title">${p.title}</h4>
                        ${cnTitleHtml}
                    </div>
                    <span class="res-meta-right">${p.year}</span>
                </div>
                <div class="res-body mt-2"> <i class="bi bi-people me-1"></i>${p.authors} </div>
                <div class="res-footer">
                    <span class="res-source">${p.journal}</span>
                    <div class="d-flex gap-2">${badgesHtml}</div>
                </div>
            </div>`;
        }).join('');
    } else if (type === 'projects') {
        container.innerHTML = pageData.map(proj => {
            const isOngoing = proj.status === 'ongoing';
            const statusClass = isOngoing ? 'tag-blue' : 'tag-gray';
            const statusText = isOngoing ? '<i class="bi bi-play-circle-fill me-1"></i>在研' : '<i class="bi bi-check-circle-fill me-1"></i>结题';
            return `
            <div class="col">
                <div class="research-card h-100" onclick='openGenericDetail("${proj.title}", "${proj.content}")'>
                    <div class="res-header">
                        <h4 class="res-title">${proj.title}</h4>
                        <span class="meta-tag tag-indigo small">${proj.id}</span>
                    </div>
                    <div class="res-body">${proj.content}</div>
                    <div class="res-footer mt-auto">
                        <span class="res-source text-muted fw-normal"><i class="bi bi-calendar3 me-2"></i>${proj.period}</span>
                        <div class="d-flex gap-2"><span class="meta-tag ${statusClass}">${statusText}</span></div>
                    </div>
                </div>
            </div>`;
        }).join('');
    } else if (type === 'ip') {
        container.innerHTML = pageData.map(ip => {
            const isAuth = (ip.status || "").includes('授权');
            const statusClass = isAuth ? 'tag-green' : 'tag-amber';
            return `
            <div class="research-card" onclick='openGenericDetail("${ip.title}", "${ip.description}")'>
                <div class="res-header">
                    <h4 class="res-title">${ip.title}</h4>
                    <span class="res-meta-right">${ip.year}</span>
                </div>
                <div class="res-body"><i class="bi bi-person-badge me-1"></i>所有人：${ip.owners}</div>
                <div class="res-footer">
                    <span class="res-source text-muted fw-normal">${ip.description ? ip.description.substring(0, 30) + '...' : '暂无详情'}</span>
                    <div class="d-flex gap-2"><span class="meta-tag ${statusClass}">${ip.status}</span></div>
                </div>
            </div>`;
        }).join('');
    } else if (type === 'competitions') {
        container.innerHTML = pageData.map(c => {
            let fullAward = c.award || "";
            const compLevel = c.comp_level || ""; 
            if (fullAward.startsWith('省') && !fullAward.includes('部')) fullAward = fullAward.replace('省', '省部级');
            if (fullAward.startsWith('国赛')) fullAward = fullAward.replace('国赛', '国家级');
            let displayLevel = compLevel;
            if (!displayLevel) {
                 if (fullAward.includes('国际') || fullAward.includes('全球')) displayLevel = "国际级";
                 else if (fullAward.includes('国家') || fullAward.includes('全国')) displayLevel = "国家级";
                 else if (fullAward.includes('省') || fullAward.includes('部')) displayLevel = "省部级";
                 else if (fullAward.includes('校')) displayLevel = "校级";
                 else displayLevel = "竞赛证书";
            }
            if (displayLevel && !displayLevel.includes('竞赛') && !displayLevel.includes('证书')) displayLevel += "竞赛";
            let badgeClass = "tag-gray";
            if (fullAward.includes('国际') || fullAward.includes('全球')) badgeClass = "tag-purple";
            else if (fullAward.includes('国家') || fullAward.includes('全国')) badgeClass = "tag-red";
            else if (fullAward.includes('省') || fullAward.includes('部')) badgeClass = "tag-blue";
            else if (fullAward.includes('校')) badgeClass = "tag-green";
            return `
            <div class="col">
                <div class="research-card h-100" onclick='openGenericDetail("${c.title}", "${c.description}", "${c.img}")'>
                    <div class="res-header">
                        <h4 class="res-title">${c.title}</h4>
                        <span class="res-meta-right">${c.year}</span>
                    </div>
                    <div class="res-body"><i class="bi bi-people-fill me-2 text-primary"></i>${c.team}</div>
                    <div class="res-footer mt-auto">
                        <span class="res-source text-muted small fw-bold"><i class="bi bi-trophy me-1"></i>${displayLevel}</span>
                        <div class="d-flex gap-2"><span class="meta-tag ${badgeClass}">${fullAward}</span></div>
                    </div>
                </div>
            </div>`;
        }).join('');
    } else if (type === 'news') {
        container.innerHTML = pageData.map(n => `
            <div class="research-card" onclick='openGenericDetail("${n.title}", "${n.content}")'>
                <div class="res-header">
                    <h4 class="res-title">${n.title}</h4>
                    <span class="res-meta-right text-primary fw-bold" style="font-size: 1rem;">${n.date}</span>
                </div>
                <div class="res-body">${n.content || "暂无详细内容..."}</div>
                <div class="res-footer mt-2">
                    <span class="res-source text-muted small"><i class="bi bi-megaphone-fill me-1 text-primary"></i> 实验室动态</span>
                    <div class="d-flex gap-2 ms-auto"><span class="meta-tag tag-blue">阅读全文 <i class="bi bi-arrow-right ms-1"></i></span></div>
                </div>
            </div>`).join('');
    }
    renderPagButtons(type);
    if (window.MathJax) window.MathJax.typesetPromise();
}

window.changeP = function(type, page) {
    rState[type].current = page;
    updateUI(type);
    const anchor = document.getElementById('anchor-' + type);
    if(anchor) anchor.scrollIntoView({behavior: 'smooth'});
};

window.filterByYear = function(year, btn, type) {
    btn.parentNode.querySelectorAll('.btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    if (year === 'all') rState[type].filtered = rState[type].data;
    else rState[type].filtered = rState[type].data.filter(item => item.year == year);
    rState[type].current = 1;
    updateUI(type);
};

function renderPagButtons(type) {
    const s = rState[type];
    const total = Math.ceil(s.filtered.length / s.size);
    const nav = document.querySelector(s.pag);
    if (!nav) return;
    if (total <= 1) { nav.innerHTML = ''; return; }
    let html = `<li class="page-item ${s.current === 1 ? 'disabled' : ''}"><a class="page-link" href="javascript:void(0)" onclick="changeP('${type}', 1)">首页</a></li>`;
    for (let i = 1; i <= total; i++) {
        html += `<li class="page-item ${s.current === i ? 'active' : ''}"><a class="page-link" href="javascript:void(0)" onclick="changeP('${type}', ${i})">${i}</a></li>`;
    }
    html += `<li class="page-item ${s.current === total ? 'disabled' : ''}"><a class="page-link" href="javascript:void(0)" onclick="changeP('${type}', ${total})">末页</a></li>`;
    nav.innerHTML = html;
}

function openPaperDetail(p) {
    const modalEl = document.getElementById('infoModal');
    if (!modalEl) return;
    const m = new bootstrap.Modal(modalEl);
    document.getElementById('modalTitle').innerText = p.title;
    let html = `<div class="paper-modal-content" style="text-align: justify !important;">${p.abstract}</div>`;
    if (p.pdf_url) {
        html += `<div class="mt-4 pt-3 border-top text-end"><a href="${p.pdf_url}" target="_blank" rel="noopener" class="btn btn-outline-danger pdf-link-btn btn-lg"><i class="bi bi-file-earmark-pdf-fill me-2"></i>Download PDF</a></div>`;
    }
    document.getElementById('modalContent').innerHTML = html;
    m.show();
    if (window.MathJax) window.MathJax.typesetPromise();
}

function openGenericDetail(title, content, imageUrl = '') {
    const modalEl = document.getElementById('infoModal');
    if (!modalEl) return;
    const m = new bootstrap.Modal(modalEl);
    document.getElementById('modalTitle').innerText = title;
    let htmlContent = '';
    if (imageUrl && imageUrl !== 'undefined' && imageUrl !== 'null') {
        htmlContent += `<div class="mb-4 text-center"><img src="${imageUrl}" class="img-fluid rounded shadow-sm" style="max-height: 400px; object-fit: contain;"></div>`;
    }
    htmlContent += `<div class="lh-lg text-secondary" style="text-align: justify !important;">${content}</div>`;
    document.getElementById('modalContent').innerHTML = htmlContent;
    m.show();
}

/** --- 5. 团队成员渲染（优化版：按届分组 + 毕业状态高亮） --- **/
/** --- 5. 团队成员渲染（修复版：自动统一 23 和 2023） --- **/
function renderMembers(members) {
    const container = document.querySelector('#grouped-members-container');
    if (!container) return;

    // 1. 定义单个卡片的生成函数
    const createItem = (m) => {
        // 样式定义
        const badgeClass = m.status === 'current' 
            ? 'bg-success-subtle text-success border border-success-subtle' 
            : 'bg-secondary text-white border-0 shadow-sm';
        
        const iconHtml = m.status === 'current'
            ? '<i class="bi bi-circle-fill me-1" style="font-size: 0.5em; vertical-align: middle;"></i>'
            : '<i class="bi bi-mortarboard-fill me-1"></i>';
        
        // --- 修复点1：卡片显示时，也确保显示完整的年份 ---
        let displayGrade = String(m.grade || '').trim();
        if (displayGrade.length === 2 && !isNaN(displayGrade)) {
            displayGrade = '20' + displayGrade;
        }

        return `
        <div class="col member-item" data-status="${m.status}" data-type="${m.type}">
            <div class="card h-100 border-0 shadow-sm member-card text-center p-3" onclick='openMemberModal(${JSON.stringify(m)})' style="cursor:pointer">
                <img src="${m.img}" class="rounded-circle mx-auto mt-2 shadow-sm" width="130" height="130" style="object-fit: cover;">
                <div class="card-body d-flex flex-column align-items-center">
                    <h5 class="fw-bold mb-2 text-dark">${m.name}</h5>
                    <span class="badge ${m.type==='grad'?'bg-primary':'bg-success'} mb-3 px-3 py-1 shadow-sm" style="font-size: 0.75em; border-radius: 12px;">
                        ${displayGrade}级 ${m.type==='grad'?'研究生':'本科生'}
                    </span>
                    <p class="text-secondary small mb-3 text-truncate w-100" title="${m.research || ''}">
                        ${m.research || '暂无方向'}
                    </p>
                    <span class="badge rounded-pill px-3 py-2 mt-auto ${badgeClass}" style="font-weight: 500;">
                        ${iconHtml}${m.status==='current'?'在读':'毕业'}
                    </span>
                </div>
            </div>
        </div>`;
    };

    // 2. 按“届”分组（包含自动修复年份逻辑）
    const groups = members.reduce((acc, m) => {
        // --- 修复点2：核心修复逻辑 ---
        // 1. 转为字符串并去空格
        let gradeStr = String(m.grade || '其他').trim();
        // 2. 如果是2位数字（例如 "23"），自动补全为 "2023"
        if (/^\d{2}$/.test(gradeStr)) {
            gradeStr = '20' + gradeStr;
        }
        
        const key = gradeStr;
        if (!acc[key]) acc[key] = [];
        acc[key].push(m);
        return acc;
    }, {});

    // 3. 获取所有年份并倒序排列
    const sortedYears = Object.keys(groups).sort((a, b) => {
        // 确保 "其他" 排在最后
        if (a === '其他') return 1;
        if (b === '其他') return -1;
        return parseInt(b) - parseInt(a);
    });

    // 4. 生成 HTML
    let finalHtml = '';
    sortedYears.forEach(year => {
        // 同年级内，研究生排在本科生前面
        const sortedMembers = groups[year].sort((a, b) => {
            if (a.type === b.type) return 0;
            return a.type === 'grad' ? -1 : 1;
        });

        finalHtml += `
            <div class="category-block mb-5 group-section" data-year="${year}">
                <div class="team-section-header">
                    <h3 class="team-section-title">
                        <i class="bi bi-mortarboard-fill me-2 text-primary"></i>${year} 级团队成员
                    </h3>
                </div>
                <div class="row row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-lg-4 row-cols-xl-5 g-4">
                    ${sortedMembers.map(createItem).join('')}
                </div>
            </div>`;
    });

    container.innerHTML = finalHtml || '<p class="text-center text-muted">暂无成员数据</p>';
}

window.openMemberModal = function(m) {
    const modalEl = document.getElementById('memberModal');
    if (!modalEl) return;
    const modal = new bootstrap.Modal(modalEl);
    const imgEl = modalEl.querySelector('#modal-img');
    if (imgEl) imgEl.src = m.img;
    modalEl.querySelector('#modal-name').textContent = m.name;
    const gradeBadge = modalEl.querySelector('#modal-grade');
    gradeBadge.textContent = `${m.grade}级 ${m.type==='grad'?'研究生':'本科生'}`;
    gradeBadge.className = `badge rounded-pill px-3 py-2 ${m.type==='grad'?'bg-primary':'bg-info text-dark'}`;
    modalEl.querySelector('#modal-research').textContent = m.research;
    const pArray = m.papers ? m.papers.split(/[,，]/) : []; 
    const papersEl = modalEl.querySelector('#modal-papers');
    if (papersEl) {
        if (pArray.length > 0 && pArray[0].trim() !== "" && pArray[0] !== "暂无发表论文") {
            papersEl.innerHTML = `<ul class="list-unstyled mb-0">${pArray.map(p => `
                <li class="mb-2 d-flex align-items-start text-dark">
                    <i class="bi bi-check-circle-fill me-2 text-primary mt-1"></i>
                    <span style="text-align: justify;">${p.trim()}</span>
                </li>`).join('')}</ul>`;
        } else {
            papersEl.innerHTML = '<span class="text-muted fst-italic">暂无发表论文</span>';
        }
    }
    const label = modalEl.querySelector('#modal-projects-label');
    if(label) label.innerHTML = m.type === 'undergrad' ? '<i class="bi bi-trophy-fill me-2 text-warning"></i>成果展示：' : '<i class="bi bi-kanban-fill me-2 text-success"></i>参与项目：';
    const projArray = m.projects ? m.projects.split(/[,，]/) : [];
    const projEl = modalEl.querySelector('#modal-projects');
    if (projEl) {
        if (projArray.length > 0 && projArray[0].trim() !== "" && projArray[0] !== "暂无项目") {
            projEl.innerHTML = `<ul class="list-unstyled mb-0">${projArray.map(pj => `
                <li class="mb-2 d-flex align-items-start text-dark">
                    <i class="bi bi-diamond-fill me-2 text-success mt-1" style="font-size: 0.8em;"></i>
                    <span style="text-align: justify;">${pj.trim()}</span>
                </li>`).join('')}</ul>`;
        } else {
            projEl.innerHTML = '<span class="text-muted fst-italic">暂无项目经历</span>';
        }
    }
    const destRow = modalEl.querySelector('#modal-destination-row');
    if(destRow) {
        if (m.status === 'alumni') {
            destRow.style.display = 'block'; 
            modalEl.querySelector('#modal-destination').textContent = m.destination || "暂无公开信息";
        } else {
            destRow.style.display = 'none'; 
        }
    }
    modal.show();
};

function renderIndex(data) {
    const setSafeText = (selector, text) => { const el = document.querySelector(selector); if (el) el.innerText = text; };
    setSafeText('#main-hero h1', data.index.hero_title);
    setSafeText('#main-hero p', data.index.hero_subtitle);
    const introEl = document.querySelector('#lab-intro');
    if (introEl) {
        const text = data.index.intro || "";
        introEl.innerHTML = text.replace(/\n/g, '<br>');
    }
    const introImg = document.querySelector('#lab-intro-img');
    if (introImg) {
        introImg.src = data.index.intro_img || 'images/lab_env.jpg';
        const shouldShow = data.index.show_intro_img !== false; 
        if (shouldShow) {
            introImg.style.display = 'block';
            if(introImg.parentElement) introImg.parentElement.style.display = 'block';
        } else {
            introImg.style.display = 'none';
            if(introImg.parentElement) introImg.parentElement.style.display = 'none';
        }
    }
    const newsBox = document.querySelector('#news-container');
    if (newsBox && data.index.news) {
        const sortedNews = [...data.index.news].sort((a, b) => new Date(b.date) - new Date(a.date));
        newsBox.innerHTML = sortedNews.slice(0, 3).map(n => `
            <div class="news-item-clickable p-2 border-bottom mb-2" onclick='openGenericDetail("${n.title}", "${n.content}")'>
                <small class="text-primary fw-bold">${n.date}</small>
                <p class="mb-0 fw-bold text-truncate">${n.title}</p>
            </div>`).join('');
    }
    const activityBox = document.querySelector('#activity-container');
    if (activityBox && data.index.activities) {
        const sortedActivities = [...data.index.activities].sort((a, b) => new Date(b.date) - new Date(a.date));
        activityBox.innerHTML = sortedActivities.map(a => {
            const imgPath = a.image || ''; 
            const imgHtml = imgPath ? `<img src="${imgPath}" alt="${a.title}">` : `<div class="w-100 h-100 d-flex align-items-center justify-content-center text-secondary"><i class="bi bi-image fs-1 opacity-25"></i></div>`;
            return `
            <div class="col-md-6 mb-4">
                <div class="activity-card" onclick='openGenericDetail("${a.title}", "${a.content || a.description}", "${imgPath}")'>
                    <div class="activity-img-box">
                        ${imgHtml}
                        <div class="activity-date-badge"><i class="bi bi-calendar3 me-1"></i>${a.date}</div>
                    </div>
                    <div class="activity-body">
                        <h3 class="activity-title">${a.title}</h3>
                        <p class="activity-desc">${a.summary || a.description}</p>
                        <div class="activity-footer"><span>查看详情</span><i class="bi bi-arrow-right ms-auto"></i></div>
                    </div>
                </div>
            </div>`;
        }).join('');
    }
}

function renderContact(data) {
    const off = document.querySelector('#contact-office');
    const em = document.querySelector('#contact-email');
    if(off) off.innerText = data.common.full_address;
    if(em) em.innerText = data.common.contact_email;
    const mapIframe = document.querySelector('#map-iframe');
    if (mapIframe && data.common.map_url) {
        mapIframe.src = data.common.map_url;
    }
}

window.copyEmail = function() {
    const emailEl = document.getElementById('contact-email');
    if (!emailEl) return;
    const emailText = emailEl.innerText;
    navigator.clipboard.writeText(emailText).then(() => {
        const icon = document.getElementById('copy-icon');
        if (icon) {
            const originalClass = icon.className;
            icon.className = 'bi bi-check-lg text-success';
            setTimeout(() => { icon.className = originalClass; }, 1500);
        }
    }).catch(err => {
        console.error('复制失败:', err);
        alert('复制失败，请尝试手动复制');
    });
};