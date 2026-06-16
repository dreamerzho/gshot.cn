(function () {
    var OSS = 'https://g-shot.oss-cn-hangzhou.aliyuncs.com/';
    var APPIDS = {
        wxd1aa7d751eb6043f: 'yingyuegu',
        wxef11e3fa48747792: 'renheng',
        wx4e3bd851006e23d4: 'renheng',
        wx0ffc277384ec38ef: 'rui'
    };

    function esc(value) {
        return String(value || '').replace(/[&<>"']/g, function (ch) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
        });
    }

    function image(path) {
        if (!path) return '';
        if (/^\/\//.test(path)) return 'https:' + path;
        if (/^https?:\/\//i.test(path)) return path;
        return OSS + path.replace(/^\/+/, '');
    }

    function projectKind(project, work) {
        var appid = (project && project.appid) || '';
        var rawAppid = '';
        try {
            rawAppid = JSON.parse((work && work.source_meta) || '{}').raw_appid || '';
        } catch (_) {}
        if (APPIDS[rawAppid]) return APPIDS[rawAppid];
        if (APPIDS[appid]) return APPIDS[appid];
        var text = ((project && project.name) || '') + ' ' + ((work && work.title) || '') + ' ' + ((work && work.project_name) || '');
        if (/映月谷|yangYueGu/i.test(text)) return 'yingyuegu';
        if (/仁恒|renheng/i.test(text)) return 'renheng';
        if (/瑞CLUB|华润|huaRun/i.test(text)) return 'rui';
        return '';
    }

    function getConfig(project, work) {
        var kind = projectKind(project, work);
        var cover = image((work && work.thumb_url) || '');
        var configs = {
            yingyuegu: {
                kind: 'yingyuegu',
                title: '绿城·映月谷',
                shortName: '映月谷',
                subtitle: '山谷里的再东方',
                theme: '#355c43',
                accent: '#c6a66a',
                bg: '#f2f0ea',
                cover: cover || image('yangYueGu/1_2_07.png'),
                gallery: [
                    image('yangYueGu/1_2_07.png'),
                    image('yangYueGu/list4_03.png'),
                    image('yangYueGu/11_2_02.png')
                ],
                sections: ['漫述山谷', '再创东方', '摩登院墅', '一键预约'],
                copy: '以山谷、东方院落与生活方式为线索，模拟原小程序的项目浏览、图集切换和预约入口。'
            },
            renheng: {
                kind: 'renheng',
                title: 'NJ仁恒会',
                shortName: '仁恒会',
                subtitle: '会员权益与城市生活服务',
                theme: '#1f4050',
                accent: '#d7b36f',
                bg: '#edf2f3',
                cover: cover || image('h5/renheng/img/bg.png'),
                gallery: [
                    image('h5/renheng/img/bg.png'),
                    image('h5/renheng/img/1-01.png'),
                    image('h5/renheng/img/1-1.png')
                ],
                sections: ['会员权益', '积分礼遇', '活动预约', '我的服务'],
                copy: '保留会员中心、权益、积分礼遇和活动报名的核心结构，形成可点击的官网内演示。'
            },
            rui: {
                kind: 'rui',
                title: '瑞CLUB',
                shortName: '瑞CLUB',
                subtitle: '以瑞系尊享，致塔尖人物',
                theme: '#3d2b24',
                accent: '#c8974e',
                bg: '#f4eee7',
                cover: cover || image('huaRun/img/16_1_02.png'),
                gallery: [
                    image('huaRun/img/16_1_02.png'),
                    image('h5/9419b38b427ebb50/img2/16_1_03.png'),
                    image('huaRun/img/life_01.jpg')
                ],
                sections: ['瑞系生活', '时间礼遇', '权益中心', '项目艺境'],
                copy: '以瑞CLUB会员体验为主线，展示权益、预约、生活方式内容和项目视觉。'
            }
        };
        return configs[kind] || null;
    }

    function routeFromPage(pagePath) {
        var path = pagePath || '';
        if (/five|input|signUp|activity|yuYue/i.test(path)) return 'reserve';
        if (/two|three|four|showImg|imgAll|swiper|project|yiShuGuan|indexDetails|longImg|LIFE|TIME/i.test(path)) return 'gallery';
        if (/USER|personalCenter|myGift|myOwner|myActivity|integral|myjifen|quanYi/i.test(path)) return 'member';
        return 'home';
    }

    function pathForRoute(route, config) {
        var map = {
            yingyuegu: {
                home: 'pages/index/index',
                gallery: 'pages/three/three',
                reserve: 'pages/five/five',
                member: 'pages/main/main'
            },
            renheng: {
                home: 'pages/index/index',
                gallery: 'pages/indexDetails/indexDetails',
                reserve: 'pages/activity/activity',
                member: 'pages/personalCenter/personalCenter'
            },
            rui: {
                home: 'pages/index/index',
                gallery: 'pages/LIFE/LIFE',
                reserve: 'pages/LIFE/input/input',
                member: 'pages/USER/USER'
            }
        };
        return (map[config.kind] && map[config.kind][route]) || 'pages/index/index';
    }

    function titleForRoute(route, config) {
        return {
            home: config.shortName,
            gallery: '项目图集',
            reserve: '预约体验',
            member: '会员中心'
        }[route] || config.shortName;
    }

    function srcdoc(config, initialRoute) {
        var data = JSON.stringify({ config: config, route: initialRoute }).replace(/</g, '\\u003c');
        return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;width:100%;height:100%;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;color:#1f1a16;background:#f5f1eb}
button,input{font:inherit}button{border:0;background:none;color:inherit;cursor:pointer}img{display:block;max-width:100%}
.mp{position:relative;width:100%;height:100%;overflow:hidden;background:var(--bg)}
.page{position:absolute;inset:0;display:none;overflow-x:hidden;overflow-y:auto;padding-bottom:96px;background:var(--bg)}
.page.show{display:block}
.hero{position:relative;min-height:388px;background:#211b17;color:#fff;overflow:hidden}
.hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:saturate(.95) contrast(.97)}
.hero:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.16),rgba(0,0,0,.72))}
.hero-copy{position:absolute;left:24px;right:24px;bottom:30px;z-index:1}
.kicker{display:inline-flex;height:25px;align-items:center;padding:0 10px;border:1px solid rgba(255,255,255,.58);border-radius:999px;font-size:12px;letter-spacing:.5px;color:#fff}
h1{margin:16px 0 10px;font-size:33px;line-height:1.06;letter-spacing:0}
.hero p{margin:0;color:rgba(255,255,255,.82);font-size:14px;line-height:1.75}
.section{padding:18px}
.title{display:flex;align-items:center;gap:9px;margin:0 0 14px;font-size:19px;font-weight:800;color:#241b16}
.title:before{content:"";width:4px;height:18px;border-radius:999px;background:var(--accent)}
.feature-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.feature{min-height:92px;padding:14px;border-radius:8px;background:#fff;box-shadow:0 8px 22px rgba(46,28,16,.08)}
.feature strong{display:block;margin-bottom:8px;color:var(--theme);font-size:16px}.feature span{font-size:12px;line-height:1.55;color:#766a62}
.gallery{display:grid;gap:12px}.photo{position:relative;height:184px;border-radius:8px;overflow:hidden;background:#ddd;box-shadow:0 10px 24px rgba(39,25,16,.12)}.photo img{width:100%;height:100%;object-fit:cover}.photo span{position:absolute;left:12px;bottom:11px;padding:6px 10px;border-radius:999px;background:rgba(0,0,0,.5);color:#fff;font-size:12px}
.card{margin-bottom:12px;padding:16px;border-radius:8px;background:#fff;box-shadow:0 8px 22px rgba(46,28,16,.08)}
.card h3{margin:0 0 9px;font-size:17px;color:#211913}.card p{margin:0;color:#75675f;font-size:13px;line-height:1.75}
.primary{width:100%;min-height:44px;margin-top:13px;border-radius:6px;background:var(--theme);color:#fff;font-weight:800}.ghost{min-height:38px;padding:0 13px;border:1px solid var(--theme);border-radius:6px;color:var(--theme);background:#fff}
.form{display:grid;gap:12px}.field span{display:block;margin-bottom:6px;color:#75675f;font-size:13px}.field input{width:100%;height:42px;border:1px solid rgba(0,0,0,.1);border-radius:6px;padding:0 12px;background:#fbfaf8;color:#241b16}
.member-head{padding:32px 20px 22px;background:linear-gradient(145deg,var(--theme),#1d1512);color:#fff}.avatar{width:68px;height:68px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(135deg,#fff1cb,#d3aa62);color:var(--theme);font-size:25px;font-weight:900}.member-head h2{margin:14px 0 6px;font-size:22px}.member-head p{margin:0;color:rgba(255,255,255,.76);line-height:1.7;font-size:13px}
.stats{display:grid;grid-template-columns:1fr 1fr;gap:1px;margin-top:18px;border-radius:8px;overflow:hidden}.stats button{height:62px;background:rgba(255,255,255,.12);color:#fff}.stats strong{display:block;font-size:20px}
.nav{position:absolute;left:0;right:0;bottom:0;z-index:20;height:78px;display:grid;grid-template-columns:repeat(4,1fr);background:rgba(255,255,255,.96);border-top:1px solid rgba(0,0,0,.08);box-shadow:0 -8px 22px rgba(31,20,15,.1);backdrop-filter:blur(14px)}
.nav button{font-size:12px;color:#72665c}.nav button.active{color:var(--theme);font-weight:800}.nav i{display:block;width:25px;height:25px;margin:12px auto 4px;border-radius:50%;border:1px solid currentColor;font-style:normal;line-height:23px;font-size:12px}
.toast{position:absolute;left:50%;bottom:98px;z-index:40;min-width:150px;max-width:270px;transform:translateX(-50%) translateY(12px);padding:10px 14px;border-radius:999px;background:rgba(0,0,0,.76);color:#fff;font-size:13px;text-align:center;opacity:0;pointer-events:none;transition:.2s}.toast.show{opacity:1;transform:translateX(-50%) translateY(0)}
</style>
</head>
<body data-demo-kind="${esc(config.kind)}">
<div class="mp" id="app"></div>
<script>
const DATA=${data};
let route=DATA.route||'home';
let joined=false;
const app=document.getElementById('app');
function e(v){return String(v||'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
function path(r){const p={yingyuegu:{home:'pages/index/index',gallery:'pages/three/three',reserve:'pages/five/five',member:'pages/main/main'},renheng:{home:'pages/index/index',gallery:'pages/indexDetails/indexDetails',reserve:'pages/activity/activity',member:'pages/personalCenter/personalCenter'},rui:{home:'pages/index/index',gallery:'pages/LIFE/LIFE',reserve:'pages/LIFE/input/input',member:'pages/USER/USER'}};return (p[DATA.config.kind]&&p[DATA.config.kind][r])||'pages/index/index';}
function title(r){return {home:DATA.config.shortName,gallery:'项目图集',reserve:'预约体验',member:'会员中心'}[r]||DATA.config.shortName;}
function post(){parent.postMessage({type:'mini-demo-route',path:path(route),title:title(route)},'*');}
function go(next){route=next;render();post();}
function toast(text){const t=document.getElementById('toast');t.textContent=text;t.classList.add('show');clearTimeout(window.__toastTimer);window.__toastTimer=setTimeout(()=>t.classList.remove('show'),1500);}
function nav(){return '<nav class="nav">'+[['home','首'],['gallery','图'],['reserve','约'],['member','我']].map(([r,i])=>'<button data-route="'+r+'" class="'+(route===r?'active':'')+'"><i>'+i+'</i>'+title(r)+'</button>').join('')+'</nav>';}
function home(){return '<section class="page show"><div class="hero"><img src="'+e(DATA.config.cover)+'" alt=""><div class="hero-copy"><span class="kicker">'+e(DATA.config.subtitle)+'</span><h1>'+e(DATA.config.title)+'</h1><p>'+e(DATA.config.copy)+'</p></div></div><div class="section"><h2 class="title">核心入口</h2><div class="feature-grid">'+DATA.config.sections.map((s,i)=>'<button class="feature" data-route="'+(['gallery','member','gallery','reserve'][i]||'gallery')+'"><strong>'+e(s)+'</strong><span>点击查看对应页面的官网内演示状态。</span></button>').join('')+'</div></div></section>';}
function gallery(){return '<section class="page show"><div class="section"><h2 class="title">项目图集</h2><div class="gallery">'+DATA.config.gallery.map((src,i)=>'<article class="photo"><img src="'+e(src)+'" alt=""><span>'+e(DATA.config.sections[i]||DATA.config.shortName)+'</span></article>').join('')+'</div></div><div class="section"><article class="card"><h3>'+e(DATA.config.subtitle)+'</h3><p>'+e(DATA.config.copy)+'</p><button class="primary" data-route="reserve">预约体验</button></article></div></section>';}
function reserve(){return '<section class="page show"><div class="section"><h2 class="title">预约体验</h2><article class="card"><h3>'+e(DATA.config.title)+'</h3><p>填写信息后会在当前 Demo 内模拟提交，不会触达线上小程序服务。</p><div class="form"><label class="field"><span>姓名</span><input value="巨象访客"></label><label class="field"><span>手机</span><input value="138****2026"></label><label class="field"><span>意向</span><input value="'+e(DATA.config.subtitle)+'"></label></div><button class="primary" data-action="submit">提交预约</button></article></div></section>';}
function member(){return '<section class="page show"><div class="member-head"><div class="avatar">'+e(DATA.config.shortName.slice(0,1))+'</div><h2>'+e(DATA.config.shortName)+'会员中心</h2><p>展示权益、积分、活动和顾问服务的核心结构。</p><div class="stats"><button><strong>860</strong>礼遇积分</button><button><strong>'+(joined?'1':'0')+'</strong>预约记录</button></div></div><div class="section"><article class="card"><h3>会员权益</h3><p>'+e(DATA.config.sections.join('、'))+'</p><button class="ghost" data-action="service">联系顾问</button></article><article class="card"><h3>我的预约</h3><p>'+(joined?'已提交一条官网 Demo 预约。':'暂无预约记录，可从预约体验入口模拟提交。')+'</p></article></div></section>';}
function render(){app.style.setProperty('--theme',DATA.config.theme);app.style.setProperty('--accent',DATA.config.accent);app.style.setProperty('--bg',DATA.config.bg);const view={home,gallery,reserve,member}[route]||home;app.innerHTML=view()+nav()+'<div id="toast" class="toast"></div>';}
document.addEventListener('click',ev=>{const routeEl=ev.target.closest('[data-route]');const actionEl=ev.target.closest('[data-action]');if(routeEl){go(routeEl.dataset.route);return;}if(!actionEl)return;if(actionEl.dataset.action==='submit'){joined=true;go('member');setTimeout(()=>toast('预约已在 Demo 内模拟提交'),80);}if(actionEl.dataset.action==='service')toast('顾问服务已模拟打开');});
render();post();
<\/script>
</body>
</html>`;
    }

    window.isEstateShowcaseProject = function (project, work) {
        return Boolean(getConfig(project, work));
    };

    window.renderEstateShowcaseDemo = function (options) {
        var project = options.project;
        var work = options.work;
        var state = options.state;
        var config = getConfig(project, work);
        if (!config) return;
        var route = routeFromPage(options.pagePath);
        var frame = document.getElementById('source-frame');
        if (!frame) return;
        state.activePage = pathForRoute(route, config);
        frame.srcdoc = srcdoc(config, route);
        options.setText('mini-nav-title', titleForRoute(route, config));
        options.setText('mini-path', state.activePage);
        options.renderPageList();
    };

    window.getEstateShowcasePageEntries = function (project, work) {
        var config = getConfig(project, work);
        if (!config) return [];
        return [
            { path: pathForRoute('home', config), label: config.shortName },
            { path: pathForRoute('gallery', config), label: '项目图集' },
            { path: pathForRoute('reserve', config), label: '预约体验' },
            { path: pathForRoute('member', config), label: '会员中心' }
        ];
    };
})();
