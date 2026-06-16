(function () {
    var APPIDS = {
        wxf946eecf91319fd1: true,
        wx875c9b0fc60d0dde: true
    };

    function esc(value) {
        return String(value || '').replace(/[&<>"']/g, function (ch) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
        });
    }

    function image(path) {
        return 'https://g-shot.oss-cn-hangzhou.aliyuncs.com/' + path;
    }

    function getConfig(project, work) {
        var appid = project && project.appid;
        var isYiwu = appid === 'wx875c9b0fc60d0dde' || /义乌望品|yiwuwangpin/i.test((project && project.name) || '');
        var title = isYiwu ? '义乌望品' : '滨江建杭上品荟';
        var cover = (work && work.thumb_url) || (isYiwu ? image('yiwuwangpin/img/3_03.png') : image('shangpin/1_03.png'));
        return {
            title: title,
            shortName: isYiwu ? '望品会' : '上品荟',
            appid: appid || '',
            cover: cover,
            accent: isYiwu ? '#87653c' : '#7d1f22',
            accent2: isYiwu ? '#c9a975' : '#d7b777',
            bg: isYiwu ? '#f5f0e8' : '#f7f2ec',
            topLabel: isYiwu ? '望品会员权益' : '上品会员权益',
            navAsset: isYiwu ? image('yiwuwangpin/img/3_03.png') : image('shangpin/1_03.png'),
            activities: [
                {
                    id: 'open-day',
                    title: isYiwu ? '望品城市会客厅开放日' : '上品荟业主尊享开放日',
                    time: '2026.06.20 - 2026.06.30',
                    state: '报名中',
                    img: cover,
                    desc: isYiwu ? '现场设置项目导览、会员礼遇和亲子互动，模拟原小程序活动报名流程。' : '围绕项目展示、案场体验和会员权益，模拟原小程序活动报名流程。'
                },
                {
                    id: 'points-gift',
                    title: isYiwu ? '望品积分礼遇季' : '上品积分礼遇季',
                    time: '2026.07.01 - 2026.07.15',
                    state: '未开始',
                    img: isYiwu ? image('yiwuwangpin/img/3_03.png') : image('shangpin/2_03.png'),
                    desc: '积分商城、礼品兑换和会员等级展示均以本地模拟数据呈现。'
                }
            ],
            gifts: [
                { title: '案场咖啡券', points: 120, stock: 18 },
                { title: '定制帆布袋', points: 260, stock: 9 },
                { title: '业主专享香氛', points: 520, stock: 5 }
            ]
        };
    }

    function routeFromPage(pagePath) {
        var path = pagePath || '';
        if (/pages\/integral\/integral/.test(path)) return 'shop';
        if (/pages\/personalCenter\/personalCenter/.test(path)) return 'profile';
        if (/pages\/ranking\/ranking|pages\/h5\/h5/.test(path)) return 'referral';
        if (/pages\/activityDetails\/activityDetails|pages\/activity\/activity/.test(path)) return 'activity';
        if (/pages\/myGift\/myGift|pages\/giftDetails\/giftDetails/.test(path)) return 'gifts';
        if (/pages\/myActivity\/myActivity/.test(path)) return 'myActivity';
        if (/pages\/myOwner\/myOwner/.test(path)) return 'member';
        if (/pages\/myjifen\/myjifen/.test(path)) return 'points';
        return 'home';
    }

    function pathForRoute(route) {
        return {
            home: 'pages/index/index',
            shop: 'pages/integral/integral',
            referral: 'pages/h5/h5',
            profile: 'pages/personalCenter/personalCenter',
            activity: 'pages/activity/activity',
            gifts: 'pages/myGift/myGift',
            myActivity: 'pages/myActivity/myActivity',
            member: 'pages/myOwner/myOwner',
            points: 'pages/myjifen/myjifen'
        }[route] || 'pages/index/index';
    }

    function titleForRoute(route, config) {
        return {
            home: config.shortName,
            shop: '礼品积分',
            referral: '老带新',
            profile: '个人中心',
            activity: '活动详情',
            gifts: '我的礼品',
            myActivity: '我的活动',
            member: '会员须知',
            points: '积分明细'
        }[route] || config.shortName;
    }

    function buildSrcdoc(config, route) {
        var data = JSON.stringify({ config: config, route: route }).replace(/</g, '\\u003c');
        return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">' +
            '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">' +
            '<style>' +
            '*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}html,body{margin:0;width:100%;height:100%;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;color:#241a17;background:#f3eee8}button,input{font:inherit}button{border:0;background:none;color:inherit;cursor:pointer}img{display:block;max-width:100%}.mp{position:relative;width:100%;height:100%;overflow:hidden;background:var(--bg)}.page{position:absolute;inset:0;display:none;overflow-x:hidden;overflow-y:auto;padding-bottom:126px;background:linear-gradient(180deg,#ffffff 0,#f7f2ec 42%,var(--bg) 100%)}.page.show{display:block}.hero{position:relative;height:236px;background:#2b221d;overflow:hidden}.hero img{width:100%;height:100%;object-fit:cover;filter:saturate(.92) contrast(.96)}.hero:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.2),rgba(0,0,0,.68))}.hero-copy{position:absolute;left:22px;right:22px;bottom:24px;z-index:1;color:#fff}.tag{display:inline-flex;align-items:center;height:24px;padding:0 10px;border:1px solid rgba(255,255,255,.58);border-radius:999px;font-size:12px;letter-spacing:.5px}.hero h1{margin:13px 0 8px;font-size:30px;line-height:1.05;letter-spacing:0}.hero p{margin:0;font-size:13px;line-height:1.7;color:rgba(255,255,255,.78)}.section{padding:18px}.section-title{display:flex;align-items:center;gap:9px;margin:0 0 14px;font-size:18px;font-weight:800;color:#2a1a16}.section-title:before{content:"";width:4px;height:18px;border-radius:999px;background:var(--accent)}.activity-card{display:grid;grid-template-columns:96px 1fr;gap:13px;margin-bottom:13px;padding:12px;border-radius:8px;background:#fff;box-shadow:0 8px 22px rgba(63,35,20,.09);border:1px solid rgba(0,0,0,.04);text-align:left;width:100%}.activity-card img{width:96px;height:82px;object-fit:cover;border-radius:6px}.activity-card h3{margin:0 0 7px;font-size:16px;line-height:1.3;color:#1d1613}.activity-card p{margin:0;color:#8b7b6f;font-size:12px;line-height:1.45}.pill{display:inline-flex;margin-top:8px;height:22px;padding:0 8px;align-items:center;border-radius:999px;background:rgba(125,31,34,.1);color:var(--accent);font-size:12px;font-weight:700}.nav-dock{position:absolute;left:0;right:0;bottom:0;z-index:20;height:112px;background:radial-gradient(circle at 50% -38px,rgba(255,255,255,.98) 0 73px,transparent 74px),linear-gradient(180deg,rgba(37,24,20,.98),rgba(22,16,14,.98));box-shadow:0 -8px 28px rgba(42,25,18,.2);display:grid;grid-template-columns:repeat(4,1fr);align-items:end;padding:30px 7px 10px}.nav-dock button{height:56px;color:#fff;text-align:center;font-size:12px}.nav-icon{width:27px;height:27px;margin:0 auto 5px;border:1px solid rgba(255,255,255,.5);border-radius:50%;display:grid;place-items:center;color:#f7e6bb;font-weight:800}.nav-dock button.active .nav-icon{background:var(--accent2);color:#20110d;border-color:var(--accent2)}.float-hide{position:absolute;left:50%;bottom:75px;z-index:21;width:58px;height:26px;transform:translateX(-50%);border-radius:0 0 999px 999px;background:rgba(255,255,255,.96);color:var(--accent);font-size:17px;font-weight:900}.panel{margin:18px;padding:18px;border-radius:8px;background:#fff;box-shadow:0 8px 24px rgba(63,35,20,.09)}.profile-head{text-align:center;padding:32px 18px 20px;background:linear-gradient(150deg,var(--accent),#2b1713);color:#fff}.avatar{width:72px;height:72px;margin:0 auto 13px;border-radius:50%;border:3px solid rgba(255,255,255,.85);background:linear-gradient(135deg,#ead7ac,#fff3d0);display:grid;place-items:center;color:var(--accent);font-size:28px;font-weight:900}.profile-head h2{margin:0 0 8px;font-size:20px}.points-grid{display:grid;grid-template-columns:1fr 1fr;gap:1px;background:rgba(255,255,255,.25);border-radius:7px;overflow:hidden}.points-grid button{height:58px;background:rgba(255,255,255,.12);color:#fff}.points-grid strong{display:block;font-size:18px}.action-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.action-grid button,.primary-btn,.ghost-btn{min-height:44px;border-radius:6px}.action-grid button{background:#fff;border:1px solid rgba(0,0,0,.08);box-shadow:0 5px 16px rgba(56,31,19,.06);color:#33241e}.primary-btn{width:100%;background:var(--accent);color:#fff;font-weight:800}.ghost-btn{width:100%;border:1px solid var(--accent);color:var(--accent);background:#fff}.gift-list{display:grid;gap:12px}.gift-card{display:grid;grid-template-columns:58px 1fr auto;gap:12px;align-items:center;padding:13px;border-radius:8px;background:#fff;border:1px solid rgba(0,0,0,.05)}.gift-img{width:58px;height:58px;border-radius:8px;background:linear-gradient(135deg,#f9ead0,#d6b06c);display:grid;place-items:center;color:#6b3a21;font-weight:900}.gift-card h3{margin:0 0 4px;font-size:15px}.gift-card p{margin:0;font-size:12px;color:#806f63}.detail-cover{height:210px;background:#222;overflow:hidden}.detail-cover img{width:100%;height:100%;object-fit:cover}.detail-body{padding:18px}.detail-body h2{margin:0 0 10px;font-size:23px;line-height:1.25}.detail-body p{margin:0 0 12px;color:#6f625a;font-size:14px;line-height:1.75}.form-row{display:grid;gap:7px;margin-bottom:12px}.form-row span{font-size:13px;color:#75665e}.input{height:42px;border:1px solid rgba(0,0,0,.1);border-radius:6px;padding:0 12px;background:#fbfaf8;color:#1f1714}.modal-mask{position:absolute;inset:0;z-index:40;display:none;align-items:flex-end;background:rgba(0,0,0,.45)}.modal-mask.show{display:flex}.modal{width:100%;padding:22px 18px 28px;border-radius:18px 18px 0 0;background:#fff}.modal h3{margin:0 0 12px;font-size:18px}.modal p{margin:0 0 14px;color:#75665e;font-size:13px;line-height:1.7}.check{display:flex;align-items:center;gap:8px;margin-bottom:16px;font-size:13px;color:#564941}.poster-modal{padding-top:18px}.poster-card{position:relative;min-height:360px;padding:24px 20px;border-radius:12px;overflow:hidden;background:linear-gradient(160deg,#26120f 0,#7a2529 58%,#f4dcc0 100%);color:#fff;box-shadow:0 16px 38px rgba(81,7,9,.22)}.poster-card:after{content:"";position:absolute;right:-34px;top:-26px;width:150px;height:150px;border-radius:50%;background:rgba(255,255,255,.1)}.poster-brand{position:relative;z-index:1;font-size:12px;letter-spacing:2px;color:#f7dbac}.poster-card h2{position:relative;z-index:1;margin:34px 0 12px;font-size:28px;line-height:1.18}.poster-card p{position:relative;z-index:1;margin:0;color:rgba(255,255,255,.82);font-size:13px;line-height:1.7}.poster-meta{position:absolute;left:20px;right:20px;bottom:18px;z-index:1;display:grid;grid-template-columns:1fr 94px;gap:14px;align-items:end}.poster-code{padding:12px;border-radius:8px;background:rgba(255,255,255,.13);font-size:12px}.poster-code strong{display:block;margin-top:5px;font-size:18px;letter-spacing:1px}.poster-qr{width:94px;height:94px;border-radius:8px;background:repeating-linear-gradient(45deg,#fff 0 6px,#111 6px 12px);border:8px solid #fff}.poster-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}.toast{position:absolute;left:50%;bottom:132px;z-index:50;min-width:160px;max-width:270px;transform:translateX(-50%) translateY(10px);padding:10px 14px;border-radius:999px;background:rgba(0,0,0,.76);color:#fff;font-size:13px;text-align:center;opacity:0;pointer-events:none;transition:.2s}.toast.show{opacity:1;transform:translateX(-50%) translateY(0)}.empty{padding:38px 18px;text-align:center;color:#8b7d73}.empty strong{display:block;margin-bottom:8px;color:#2b211d}.rank-card{margin:12px 0;padding:16px;border-radius:8px;background:linear-gradient(135deg,#fff7e8,#ffffff);border:1px solid rgba(154,107,42,.18)}.rank-card strong{display:block;font-size:26px;color:var(--accent)}.notice-list{margin:0;padding-left:18px;color:#6f625a;font-size:14px;line-height:1.9}' +
            '</style></head><body><div class="mp" id="app"></div><script>const DATA=' + data + ';' +
            'let route=DATA.route||"home";let joined=false;let modal="";let navOpen=true;let selected=DATA.config.activities[0];const app=document.getElementById("app");' +
            'function e(v){return String(v||"").replace(/[&<>"\\\']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;","\\\'":"&#39;"}[ch]));}' +
            'function post(){parent.postMessage({type:"mini-demo-route",path:path(route),title:title(route)},"*");}' +
            'function path(r){return {home:"pages/index/index",shop:"pages/integral/integral",referral:"pages/h5/h5",profile:"pages/personalCenter/personalCenter",activity:"pages/activity/activity",gifts:"pages/myGift/myGift",myActivity:"pages/myActivity/myActivity",member:"pages/myOwner/myOwner",points:"pages/myjifen/myjifen"}[r]||"pages/index/index";}' +
            'function title(r){return {home:DATA.config.shortName,shop:"礼品积分",referral:"老带新",profile:"个人中心",activity:"活动详情",gifts:"我的礼品",myActivity:"我的活动",member:"会员须知",points:"积分明细"}[r]||DATA.config.shortName;}' +
            'function go(next){route=next;modal="";render();post();}' +
            'function toast(text){const t=document.getElementById("toast");t.textContent=text;t.classList.add("show");clearTimeout(window.__timer);window.__timer=setTimeout(()=>t.classList.remove("show"),1500);}' +
            'function nav(){return `<button class="float-hide" data-action="toggle">${navOpen?"⌄":"⌃"}</button><nav class="nav-dock" style="${navOpen?"":"transform:translateY(78px)"}"><button data-route="home" class="${route==="home"?"active":""}"><span class="nav-icon">首</span>首页</button><button data-route="shop" class="${route==="shop"?"active":""}"><span class="nav-icon">礼</span>礼品积分</button><button data-route="referral" class="${route==="referral"?"active":""}"><span class="nav-icon">新</span>老带新</button><button data-route="profile" class="${route==="profile"?"active":""}"><span class="nav-icon">我</span>个人中心</button></nav>`;}' +
            'function home(){return `<section class="page show"><div class="hero"><img src="${e(DATA.config.cover)}" alt=""><div class="hero-copy"><span class="tag">${e(DATA.config.topLabel)}</span><h1>${e(DATA.config.title)}</h1><p>保留原小程序活动列表、积分权益和底部入口结构，展示可点击的运行态。</p></div></div><div class="section"><h2 class="section-title">精彩活动</h2>${DATA.config.activities.map((item,i)=>`<button class="activity-card" data-activity="${i}"><img src="${e(item.img)}" alt=""><span><h3>${e(item.title)}</h3><p>${e(item.time)}</p><span class="pill">${e(item.state)}</span></span></button>`).join("")}</div></section>`;}' +
            'function shop(){return `<section class="page show"><div class="hero"><img src="${e(DATA.config.cover)}" alt=""><div class="hero-copy"><span class="tag">积分商城</span><h1>礼品积分</h1><p>模拟积分兑换、礼品库存和兑换后的我的礼品展示。</p></div></div><div class="section"><h2 class="section-title">可兑换礼品</h2><div class="gift-list">${DATA.config.gifts.map((g,i)=>`<article class="gift-card"><div class="gift-img">礼</div><div><h3>${e(g.title)}</h3><p>${g.points} 积分 · 库存 ${g.stock}</p></div><button class="ghost-btn" data-gift="${i}">兑换</button></article>`).join("")}</div></div></section>`;}' +
            'function profile(){return `<section class="page show"><div class="profile-head"><div class="avatar">会</div><h2>巨象演示用户</h2><div class="points-grid"><button data-route="gifts"><strong>860</strong>礼品积分</button><button data-route="points"><strong>3260</strong>累计积分</button></div></div><div class="panel"><div class="action-grid"><button data-route="gifts">我的礼品</button><button data-route="myActivity">我的活动</button><button data-route="member">会员须知</button><button data-action="phone">联系管家</button><button data-action="map">案场导航</button><button data-action="save">保存顾问二维码</button></div></div></section>`;}' +
            'function referral(){return `<section class="page show"><div class="hero"><img src="${e(DATA.config.cover)}" alt=""><div class="hero-copy"><span class="tag">全民营销</span><h1>老带新</h1><p>模拟原页面的推荐排行、邀请记录和到访状态。</p></div></div><div class="section"><h2 class="section-title">推荐数据</h2><div class="rank-card"><strong>第 8 名</strong><p>本月推荐 3 组客户，到访 2 组，成交待确认。</p></div><button class="primary-btn" data-action="invite">生成推荐海报</button></div></section>`;}' +
            'function activity(){return `<section class="page show"><div class="detail-cover"><img src="${e(selected.img)}" alt=""></div><div class="detail-body"><h2>${e(selected.title)}</h2><p>${e(selected.desc)}</p><p>活动时间：${e(selected.time)}</p><button class="primary-btn" data-action="signup">立即报名</button></div></section>`;}' +
            'function gifts(){return `<section class="page show"><div class="section"><h2 class="section-title">我的礼品</h2><div class="gift-list"><article class="gift-card"><div class="gift-img">券</div><div><h3>案场咖啡券</h3><p>兑换码 SPH-2026 · 未核销</p></div><button class="ghost-btn" data-action="gift">查看</button></article><article class="gift-card"><div class="gift-img">包</div><div><h3>定制帆布袋</h3><p>已加入兑换清单，待领取</p></div><button class="ghost-btn" data-action="gift">详情</button></article></div></div></section>`;}' +
            'function myActivity(){return `<section class="page show"><div class="section"><h2 class="section-title">我的活动</h2>${joined?`<article class="activity-card" data-route="activity"><img src="${e(selected.img)}" alt=""><span><h3>${e(selected.title)}</h3><p>已报名 · ${e(selected.time)}</p><span class="pill">报名成功</span></span></article>`:`<div class="empty"><strong>暂无报名活动</strong>从首页活动进入详情后可模拟报名。</div>`}</div></section>`;}' +
            'function member(){return `<section class="page show"><div class="section"><h2 class="section-title">会员须知</h2><div class="panel"><ul class="notice-list"><li>积分、礼品和活动状态均为官网展示模拟。</li><li>授权、手机号绑定、登录弹层不会默认弹出。</li><li>预约或报名只在本地 Demo 内展示，不提交线上服务。</li></ul></div></div></section>`;}' +
            'function points(){return `<section class="page show"><div class="section"><h2 class="section-title">积分明细</h2><div class="panel"><p>+200 活动签到积分</p><p>+120 推荐客户到访</p><p>-120 兑换案场咖啡券</p></div></div></section>`;}' +
            'function posterHtml(){return `<div class="modal poster-modal"><h3>推荐海报</h3><div class="poster-card"><div class="poster-brand">${e(DATA.config.shortName)} 全民营销</div><h2>邀您共鉴<br>${e(DATA.config.title)}</h2><p>扫码进入专属推荐通道，登记客户到访后可同步推荐记录。</p><div class="poster-meta"><div class="poster-code">推荐码<strong>SPH-2026</strong></div><div class="poster-qr" aria-label="推荐二维码"></div></div></div><div class="poster-actions"><button class="ghost-btn" data-action="copyInvite">复制文案</button><button class="primary-btn" data-action="savePoster">保存海报</button></div></div>`;}' +
            'function signupHtml(){return `<div class="modal"><h3>活动报名</h3><p>请填写预约信息，用于模拟原小程序报名/预约表单展示。</p><label class="form-row"><span>姓名</span><input class="input" value="巨象访客"></label><label class="form-row"><span>手机号</span><input class="input" value="138****2026"></label><label class="check"><input type="checkbox" checked> 同意用于本地 Demo 展示</label><button class="primary-btn" data-action="confirmSignup">提交报名</button></div>`;}' +
            'function modalHtml(){return `<div class="modal-mask ${modal?"show":""}">${modal==="poster"?posterHtml():signupHtml()}</div>`;}' +
            'function render(){app.style.setProperty("--accent",DATA.config.accent);app.style.setProperty("--accent2",DATA.config.accent2);app.style.setProperty("--bg",DATA.config.bg);let view={home,shop,profile,referral,activity,gifts,myActivity,member,points}[route]||home;app.innerHTML=view()+nav()+modalHtml()+`<div id="toast" class="toast"></div>`;}' +
            'document.addEventListener("click",ev=>{const a=ev.target.closest("[data-action]");const r=ev.target.closest("[data-route]");const act=ev.target.closest("[data-activity]");const gift=ev.target.closest("[data-gift]");if(act){selected=DATA.config.activities[Number(act.dataset.activity)]||selected;go("activity");return}if(gift){go("gifts");setTimeout(()=>toast("礼品兑换已模拟加入我的礼品"),60);return}if(r){go(r.dataset.route);return}if(!a)return;const x=a.dataset.action;if(x==="toggle"){navOpen=!navOpen;render();return}if(x==="signup"){modal="signup";render();return}if(x==="confirmSignup"){joined=true;go("myActivity");setTimeout(()=>toast("活动报名已模拟提交"),80);return}if(x==="invite"){modal="poster";render();return}if(x==="copyInvite")toast("推荐文案已模拟复制");if(x==="savePoster")toast("推荐海报已模拟保存");if(x==="phone")toast("联系管家功能已模拟");if(x==="map")toast("案场导航功能已模拟");if(x==="save")toast("二维码保存已模拟");if(x==="gift")toast("礼品详情已模拟打开");});' +
            'render();post();<\/script></body></html>';
    }

    window.isPointsMarketingProject = function (project) {
        return Boolean(project && (APPIDS[project.appid] || /滨江建行上品全民营销|义乌望品|shangpin|yiwuwangpin/i.test(project.name || '')));
    };

    window.renderPointsMarketingDemo = function (options) {
        var project = options.project;
        var work = options.work;
        var state = options.state;
        var route = routeFromPage(options.pagePath);
        var config = getConfig(project, work);
        var frame = document.getElementById('source-frame');
        if (!frame) return;
        state.activePage = pathForRoute(route);
        frame.srcdoc = buildSrcdoc(config, route);
        options.setText('mini-nav-title', titleForRoute(route, config));
        options.setText('mini-path', state.activePage);
        options.renderPageList();
    };
})();
