(function () {
    var APPID = 'wx1833c91e8b9583b4';
    var OSS = 'https://g-shot.oss-cn-hangzhou.aliyuncs.com/xiangcungongfuyun/';
    var JIFEN = 'https://jifenoss.g-shot.cn/';
    var TRANSPARENT_PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';

    function isProject(project) {
        var text = [
            project && project.appid,
            project && project.name,
            project && project.root,
            project && project.title
        ].join(' ');
        return Boolean(project && (project.appid === APPID || /xiangcungongfuyun|共富小程序|乡村共富云/i.test(text)));
    }

    function esc(value) {
        return String(value || '').replace(/[&<>"']/g, function (ch) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
        });
    }

    function asset(name) {
        return OSS + name;
    }

    function navIcon(name) {
        return '/assets/miniprogram-demos/gongfu-icons/' + name;
    }

    function jifen(path) {
        if (/^https?:\/\//i.test(path || '')) return path;
        return JIFEN + String(path || '').replace(/^\/+/, '');
    }

    function routeFromPage(pagePath) {
        var path = pagePath || '';
        if (/pages\/(textAi|coze)\//.test(path)) return 'ai';
        if (/pages\/(gfgc|gfgcOne|gfgc0|img|imgAll|voteH5)\//.test(path)) return 'factory';
        if (/pages\/(shopHome|recordList|searchRes)\//.test(path)) return 'shop';
        if (/pages\/(four|Course)\//.test(path)) return 'course';
        if (/pages\/(two|villageDetails|townships_notice)\//.test(path)) return 'village';
        if (/pages\/(three|four)\//.test(path)) return 'apps';
        if (/pages\/(five|updateUser)\//.test(path)) return 'profile';
        return 'home';
    }

    function pathForRoute(route) {
        return {
            home: 'pages/index/index',
            village: 'pages/two/two',
            apps: 'pages/three/three',
            factory: 'pages/gfgc/gfgc',
            ai: 'pages/textAi/textAi',
            shop: 'pages/shopHome/shopHome',
            course: 'pages/four/four',
            profile: 'pages/five/five'
        }[route] || 'pages/index/index';
    }

    function titleForRoute(route) {
        return {
            home: '乡村共富云',
            village: '共富村',
            apps: '小应用',
            factory: '共富工坊',
            ai: 'AI 智能问答',
            shop: '共富产品',
            course: '学堂',
            profile: '我的'
        }[route] || '乡村共富云';
    }

    function rpxToPx(text) {
        return String(text || '').replace(/(-?\d+(?:\.\d+)?)rpx/g, function (_, value) {
            var px = Number(value) / 2;
            return (Math.round(px * 100) / 100) + 'px';
        });
    }

    function normalizeCss(css) {
        return rpxToPx(css)
            .replace(/(^|[\s,{>+~])view(?=[\s.#:[>{,+~]|$)/g, '$1div')
            .replace(/(^|[\s,{>+~])text(?=[\s.#:[>{,+~]|$)/g, '$1span')
            .replace(/(^|[\s,{>+~])image(?=[\s.#:[>{,+~]|$)/g, '$1img')
            .replace(/<\/style/gi, '<\\/style');
    }

    function cleanHtml(html, cover) {
        var output = rpxToPx(html || '');
        output = output.replace(/__CASE_COVER__/g, cover || asset('site.png'));
        output = output.replace(/&#39;/g, "'");
        output = output.replace(/<([a-z]+)([^>]*)>\s*\d+\}\}"\s*(style=)/gi, '<$1$2 $3');
        output = output.replace(/<([a-z]+)([^>]*)>\s*\d+\}\}"\s*(class=)/gi, '<$1$2 $3');
        output = output.replace(/>\s*\d+\}\}">\s*/g, '>');
        output = output.replace(/\s+\d+\}\}"(?=\s|>)/g, '');
        output = output.replace(/\d+\}\}/g, '');
        output = output.replace(/\{\{[^}]*\}\}/g, '');
        output = output.replace(/\bwx:[\w-]+="[^"]*"/g, '');
        output = output.replace(/\s+(bind|catch|capture-bind|capture-catch)[\w-]*="[^"]*"/g, '');
        output = output.replace(/\s+range="[^"]*"/g, '');
        output = output.replace(/\s+value="[^"]*"/g, '');
        output = output.replace(/<picker\b/gi, '<div');
        output = output.replace(/<\/picker>/gi, '</div>');
        return output;
    }

    function buildPageListHtml(activeRoute) {
        return [
            ['home', '首页', 'icon_one_03.png', 'icon_two_03.png'],
            ['village', '共富村', 'icon_one_05.png', 'icon_two_05.png'],
            ['apps', '小应用', 'icon_one_07.png', 'icon_two_07.png'],
            ['course', '学堂', 'icon_one_09.png', 'icon_two_09.png'],
            ['profile', '我的', 'icon_one_11.png', 'icon_two_11.png']
        ].map(function (item) {
            var active = activeRoute === item[0];
            return '<button data-route="' + item[0] + '" class="' + (active ? 'active' : '') + '"><img src="' + navIcon(active ? item[3] : item[2]) + '" alt=""><span>' + item[1] + '</span></button>';
        }).join('');
    }

    function buildSrcdoc(options) {
        var project = options.project;
        var pagePath = options.pagePath;
        var page = project.pagesData[pagePath] || {};
        var cover = (options.work && options.work.thumb_url) || TRANSPARENT_PIXEL;
        var route = routeFromPage(pagePath);
        var css = normalizeCss(page.css || '');
        var html = cleanHtml(page.html || '', cover);
        var payload = JSON.stringify({
            route: route,
            pagePathByRoute: {
                home: pathForRoute('home'),
                village: pathForRoute('village'),
                apps: pathForRoute('apps'),
                factory: pathForRoute('factory'),
                ai: pathForRoute('ai'),
                shop: pathForRoute('shop'),
                course: pathForRoute('course'),
                profile: pathForRoute('profile')
            },
            titleByRoute: {
                home: titleForRoute('home'),
                village: titleForRoute('village'),
                apps: titleForRoute('apps'),
                factory: titleForRoute('factory'),
                ai: titleForRoute('ai'),
                shop: titleForRoute('shop'),
                course: titleForRoute('course'),
                profile: titleForRoute('profile')
            },
            mock: {
                imgDate: '?t=423',
                villageName: '乡村共富云',
                wordColor: '#249868',
                bgImg: asset('3_01.png'),
                people: asset('people_02.png'),
                search: asset('search.png'),
                noticeIcon: asset('notice_03.png'),
                noticeArrow: asset('notice_05.png'),
                aboutImage: asset('about_2_03.png'),
                weatherIcon: asset('weather/0.png'),
                notice: '共富产品上新，示范村活动持续开放预约。',
                intro: [
                    ['产业共富', '农文旅产品线上展示'],
                    ['内容共富', '海报文案一键生成'],
                    ['服务共富', '活动课程统一触达'],
                    ['数字共富', 'AI 问答辅助运营']
                ],
                introText: '围绕乡村资源展示、产品销售、课程活动和智能问答，形成可持续运营的数字化共富入口。',
                villages: [
                    { id: 1, name: '三棵树村', bg: asset('3_01.png'), intro: '以共富工坊、农文旅产品和活动课程打造示范入口。' },
                    { id: 2, name: '共富示范区', bg: asset('2.png'), intro: '集中展示村镇公告、特色产品与运营亮点。' }
                ],
                products: [
                    {
                        id: 11,
                        title: '共富好物',
                        list: [
                            { id: 101, title: '山林土鸡蛋', info: '林下散养，当日鲜发', price: '39.9', img: asset('pz.png') },
                            { id: 102, title: '富硒香米', info: '合作社直供礼盒', price: '68', img: asset('ip1.png') },
                            { id: 103, title: '手作茶点', info: '村民共创伴手礼', price: '26', img: asset('about_03.png') }
                        ]
                    }
                ],
                styles: ['小红书种草', '朋友圈口播', '社群转化', '活动邀约']
            }
        }).replace(/</g, '\\u003c');

        return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">' +
            '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">' +
            '<style>' +
            '*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;color:#111}body{position:relative}img{max-width:100%;height:auto;display:block}button{font:inherit;border:0;background:none;color:inherit;cursor:pointer}.mp-source{position:absolute;inset:0;overflow:hidden;background:#f3f4f6}.mp-scroll{position:absolute;inset:0;overflow-x:hidden;overflow-y:auto;padding-bottom:72px}.mp-nav{position:absolute;left:0;right:0;bottom:0;z-index:20;height:60px;display:grid;grid-template-columns:repeat(5,1fr);background:rgba(255,255,255,.98);border-top:1px solid rgba(0,0,0,.08);box-shadow:0 -8px 22px rgba(20,72,44,.08);backdrop-filter:blur(14px)}.mp-nav button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:12px;color:#9ca3af;font-weight:600}.mp-nav button.active{color:#059669;font-weight:800}.mp-nav img{width:20px;height:20px;object-fit:contain}.mp-nav span{line-height:1}.mp-toast{position:absolute;left:50%;bottom:90px;z-index:40;min-width:140px;max-width:270px;transform:translateX(-50%) translateY(12px);padding:10px 14px;border-radius:999px;background:rgba(0,0,0,.76);color:#fff;font-size:13px;text-align:center;opacity:0;pointer-events:none;transition:.2s}.mp-toast.show{opacity:1;transform:translateX(-50%) translateY(0)}.getPhoneModel,.getPhoneAlert,.loginModel,.loginAlert,.authModel,.authModal,.authorizeModel,.authorizeModal,.phoneModel,.phoneAlert{display:none!important}.mp-input{min-height:33px;line-height:33px;border-radius:10px;background:rgba(255,255,255,.75);color:#7d8781;text-align:center}picker{display:block}.mp-demo-page{min-height:100%;padding:34px 22px 88px;background:#f3f6f1}.mp-demo-hero{margin:-34px -22px 22px;padding:58px 22px 28px;background-size:cover;background-position:center;color:#fff}.mp-demo-eyebrow{display:inline-flex;padding:5px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.7);font-size:12px;margin-bottom:18px}.mp-demo-title{font-size:30px;font-weight:900;line-height:1.15}.mp-demo-sub{margin-top:8px;font-size:14px;line-height:1.7;opacity:.92}.mp-demo-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}.mp-demo-grid button.mp-demo-card{text-align:left}.mp-demo-card{border-radius:14px;background:rgba(255,255,255,.92);padding:16px;box-shadow:0 10px 26px rgba(0,0,0,.08)}.mp-demo-card h3{margin:0 0 8px;font-size:17px}.mp-demo-card p{margin:0;color:#66746c;font-size:13px;line-height:1.55}.mp-demo-list{display:grid;gap:12px}.mp-demo-list .mp-demo-card{display:grid;grid-template-columns:82px 1fr;gap:12px;align-items:center}.mp-demo-thumb{width:82px;height:66px;border-radius:10px;background-size:cover;background-position:center}.mp-demo-section-title{margin:22px 0 12px;font-weight:900;font-size:20px;color:#14392a}.mp-demo-profile{display:flex;align-items:center;gap:14px;margin-bottom:18px}.mp-demo-avatar{width:62px;height:62px;border-radius:50%;background:#e8f3ed;color:#059669;display:grid;place-items:center;font-weight:900;font-size:24px}.mp-demo-kv{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-bottom:16px}.mp-demo-action{display:inline-flex;align-items:center;justify-content:center;min-height:38px;padding:0 16px;border-radius:999px;background:#059669;color:#fff;font-weight:800;margin-top:14px}.mp-demo-back{display:inline-flex;margin-bottom:14px;color:#059669;font-weight:800}.mp-demo-form{display:grid;gap:10px;margin:12px 0}.mp-demo-field{border-radius:12px;background:#fff;border:1px solid #dce7df;padding:12px;color:#6b776f;font-size:13px}.mp-demo-result{border-left:4px solid #059669;background:#fff;padding:14px;border-radius:12px;line-height:1.65;font-size:14px}.mp-demo-poster{min-height:210px;border-radius:18px;padding:20px;background:linear-gradient(160deg,#147955,#f2d887);color:#fff;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 14px 32px rgba(20,92,66,.22)}.mp-demo-poster strong{font-size:24px;line-height:1.25}.mp-demo-progress{height:10px;border-radius:999px;background:#e7efe9;overflow:hidden;margin-top:8px}.mp-demo-progress i{display:block;height:100%;background:#059669;border-radius:999px}.mp-demo-chat{display:grid;gap:10px}.mp-demo-chat .q,.mp-demo-chat .a{padding:12px 14px;border-radius:14px;line-height:1.55;font-size:14px}.mp-demo-chat .q{background:#dcfce7;margin-left:34px}.mp-demo-chat .a{background:#fff;margin-right:24px}' +
            css +
            '</style></head><body data-demo-kind="gongfu-cloud"><main class="mp-source"><section class="mp-scroll">' +
            html +
            '</section><nav class="mp-nav">' + buildPageListHtml(route) + '</nav><div class="mp-toast" id="toast"></div></main>' +
            '<script>const DATA=' + payload + ';const M=DATA.mock;function h(v){return String(v||"").replace(/[&<>"\\\']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;","\\\'":"&#39;"}[ch]))}function toast(t){const el=document.getElementById("toast");el.textContent=t;el.classList.add("show");clearTimeout(window.__t);window.__t=setTimeout(()=>el.classList.remove("show"),1400)}function post(route,type){parent.postMessage({type:type||"mini-demo-route",path:DATA.pagePathByRoute[route]||DATA.pagePathByRoute.home,title:DATA.titleByRoute[route]||DATA.titleByRoute.home},"*")}function hydrateHome(){const pad=document.querySelector(".container_padding");if(pad){pad.style.backgroundImage=`url(${M.bgImg})`;pad.style.backgroundRepeat="no-repeat";pad.style.backgroundSize="100% auto"}const top=document.querySelector(".con_top>div:first-child");if(top){top.innerHTML=`<div>欢迎回到</div><div style="font-size:35px">${h(M.villageName)}</div><div><span class="tag">共富示范 ———————</span></div>`}const city=document.querySelector(".con_top_site .psoRt span");if(city)city.textContent=M.villageName;const weather=document.querySelector(".weather");if(weather)weather.innerHTML=`<img style="width:15px;height:auto;margin-right:4px;" src="${M.weatherIcon}" alt=""><span class="rt" style="display:inline-block;">晴 26℃</span>`;const people=document.querySelector("img.pot");if(people)people.src=M.people;const search=document.querySelector(".mp-input,.search");if(search)search.textContent=`搜索${M.villageName}的公告、土特产、课程..`;const notice=document.querySelector(".notice");if(notice)notice.innerHTML=`<div><img src="${M.noticeIcon}" alt=""></div><div class="psoRt"><span class="text_ellipsis">${h(M.villageName)}公告</span><span class="text_ellipsis">${h(M.notice)}</span></div><div><img src="${M.noticeArrow}" alt=""></div>`;const pass=document.querySelector(".password_card");if(pass)pass.innerHTML=M.intro.map(item=>`<div><span>${h(item[0])}</span><span class="text_ellipsis">${h(item[1])}</span></div>`).join("");const about=document.querySelector(".about_con");if(about)about.innerHTML=`<div class="top width_100 height_100 flex"><img class="width_100" src="${M.aboutImage}" alt=""></div><div><span>关于${h(M.villageName)}</span><span>${h(M.introText)}</span></div>`;hydrateProducts()}function hydrateProducts(){const wrap=document.querySelector(".product_con .width_100,.product_card.container_padding");if(!wrap)return;wrap.innerHTML=M.products.map(group=>`<div><div class="projectName" style="color:${M.wordColor};">${h(group.title)}</div><div class="productsMan yy inputOverX">${group.list.map(p=>`<div class="psoRt productsType" style="width:30%;"><div style="background:url(${p.img}) no-repeat;background-size:100% 100%;"></div><span class="top text_ellipsis">${h(p.title)}</span></div>`).join("")}</div></div>`).join("")}function hydrateVillage(){const list=document.querySelectorAll(".town_con");if(!list.length)return;const parent=list[0].parentElement;list.forEach(el=>el.remove());parent.insertAdjacentHTML("beforeend",M.villages.map(v=>`<div class="town_con yy psoRt"><div class="town_img" style="background:url(${v.bg}) no-repeat;background-size:cover;background-position:50% 0%;"></div><div class="town_text"><span class="text_ellipsis">${h(v.name)}</span><span class="text_ellipsis_row">${h(v.intro)}</span></div><div class="town_btn"><span>查看详情</span></div></div>`).join(""))}function hydrateAi(){const sel=document.querySelector(".iptSelect");if(sel)sel.innerHTML=M.styles.map((s,i)=>`<div class="${i===0?"act":""}">${h(s)}</div>`).join("");document.querySelectorAll(".mp-input").forEach((el,i)=>{el.textContent=i===0?"山林土鸡蛋":"林下散养、谷物喂养、当日鲜发"})}function hydrate(){if(DATA.route==="home")hydrateHome();if(DATA.route==="village")hydrateVillage();if(DATA.route==="shop")hydrateProducts();if(DATA.route==="ai")hydrateAi()}document.addEventListener("click",function(ev){const routeEl=ev.target.closest("[data-route]");if(routeEl){post(routeEl.dataset.route,"mini-demo-navigate");return}if(ev.target.closest("button,.heChenBtn,.product_title,.shoping_btn,.copyBtn,.town_btn"))toast("已模拟打开");});hydrate();post(DATA.route);<\\/script></body></html>';
    }

    function mockData() {
        return {
            villageName: '中某乡',
            backgroundColor: '#ffdc48',
            wordColor: '#000000',
            bgImg: jifen('jifen/townships/2026-03-28/69c7824865ea201774682696.jpeg'),
            people: asset('people_02.png'),
            noticeIcon: asset('notice_03.png'),
            noticeArrow: asset('notice_05.png'),
            aboutImage: asset('about_2_03.png'),
            weatherIcon: asset('weather/9.png'),
            weatherText: '阴',
            weatherTemperature: '26',
            notice: '',
            intro: [
                ['高山生态秘境', '万亩山林氧吧'],
                ['红色革命老区', '耕读世家传承'],
                ['黄桃产业带', '特色农产集群'],
                ['古村文旅胜地', '农工旅融合示范']
            ],
            introText: '中余乡地处XX部、浙某山区，是某江“东北大门”，素有山水诗画、红色沃土的美誉。全乡林木覆盖率86%，坐拥5.6万亩山林与26座水库，生态禀赋得天独厚',
            villages: [
                { name: '王某泾镇', bg: jifen('jifen/townships/2026-04-07/69d4bda0ebd9f61775549856.jpeg'), intro: '某某入浙第一镇，世界遗产样板地，现代纺织智能家居双擎驱动，智造名镇' },
                { name: '独某港镇', bg: jifen('jifen/townships/2026-04-07/69d4bb802488e61775549312.jpeg'), intro: '省级经济开发区，临港产业集聚区，浙沪新材料产业园，接轨上海桥头堡' },
                { name: '义某街道南某村', bg: jifen('jifen/townships/2026-04-07/69d4bb4c4003301775549260.jpeg'), intro: '省级美丽庭院特色村，共富示范引领村，五村抱团强村公司，集体经济创新高' },
                { name: '中某乡', bg: jifen('jifen/townships/2026-03-28/69c7824865ea201774682696.jpeg'), intro: '高山生态秘境，万亩山林氧吧，红色革命老区，耕读世家传承' }
            ],
            products: [
                {
                    title: '推荐·特产',
                    list: [
                        { title: '低糖高山黄桃罐头', info: '正宗妈妈味，口感还原黄桃', price: '12.90', img: jifen('jifen/townships_products/2026-04-07/69d50944a447621775569220.jpeg') },
                        { title: '桃胶', info: '天然桃胶，清润养颜', price: '9999.99', img: jifen('jifen/townships_products/2026-04-07/69d5096794b8e11775569255.jpeg') },
                        { title: '土鸡蛋', info: '高山散养土鸡蛋', price: '999.00', img: jifen('jifen/townships_products/2026-04-07/69d50990496f961775569296.jpeg') }
                    ]
                }
            ],
            applications: [
                { key: 'copy', title: '智能文案', info: '朋友圈文案自动写', label: '营销助手' },
                { key: 'workshop', title: '共富工坊', info: '一键生成海报 · 营销带货', label: '产品管理' },
                { key: 'vote', title: '投票评选', info: '社群裂变', label: '活动工具' },
                { key: 'qa', title: 'AI 问答', info: '政策、产品、服务快速问答', label: '智能服务' }
            ],
            courses: [
                { title: '黄桃产业带运营课', info: '从产品包装到社群销售', img: jifen('jifen/townships_products/2026-04-07/69d50944a447621775569220.jpeg') },
                { title: '乡村短视频内容课', info: '手机拍摄与本地传播', img: jifen('jifen/townships/2026-03-28/69c7824865ea201774682696.jpeg') },
                { title: '共富工坊入门课', info: '产品上架、海报生成与客户沟通', img: jifen('jifen/townships_products/2026-04-07/69d50990496f961775569296.jpeg') }
            ],
            styles: ['小红书种草', '朋友圈口播', '社群转化', '活动邀约']
        };
    }

    function hydrateFrame(frame, route, navigate) {
        var doc = frame && frame.contentDocument;
        if (!doc || !doc.body || doc.body.getAttribute('data-gongfu-hydrated') === route) return;
        var data = mockData();
        var html = function (value) { return esc(value); };
        doc.body.setAttribute('data-gongfu-hydrated', route);

        function hydrateProducts() {
            var wrap = doc.querySelector('.product_con .width_100,.product_card.container_padding');
            if (!wrap) return;
            wrap.innerHTML = data.products.map(function (group) {
                return '<div><div class="projectName" style="color:' + data.wordColor + ';">' + html(group.title) + '</div><div class="productsMan yy inputOverX">' +
                    group.list.map(function (item) {
                        return '<div class="psoRt productsType" style="width:30%;"><div style="background:url(' + item.img + ') no-repeat;background-size:100% 100%;"></div><span class="top text_ellipsis">' + html(item.title) + '</span></div>';
                    }).join('') + '</div></div>';
            }).join('');
        }

        function replaceScroll(content) {
            var scroll = doc.querySelector('.mp-scroll');
            if (scroll) scroll.innerHTML = content;
        }

        function renderHeroPage(title, subtitle, image, inner) {
            replaceScroll('<section class="mp-demo-page"><div class="mp-demo-hero" style="background-image:linear-gradient(180deg,rgba(0,0,0,.22),rgba(0,0,0,.12)),url(' + image + ')"><span class="mp-demo-eyebrow">共富示范</span><div class="mp-demo-title">' + html(title) + '</div><div class="mp-demo-sub">' + html(subtitle) + '</div></div>' + inner + '</section>');
        }

        function hydrateApps() {
            renderHeroPage('小应用中心', '数字赋能乡村 · 提升治理效能', asset('3_01.png'),
                '<div class="mp-demo-grid">' + data.applications.map(function (item) {
                    return '<button type="button" class="mp-demo-card" data-app-demo="' + item.key + '"><h3>' + html(item.title) + '</h3><p>' + html(item.info) + '</p><p style="margin-top:12px;color:#059669;font-weight:800;">' + html(item.label) + '</p></button>';
                }).join('') + '</div><div class="mp-demo-section-title">更多应用开发中</div><article class="mp-demo-card"><h3>联系我们</h3><p>期待您的建议与反馈，继续扩展乡村运营工具。</p></article>');
        }

        function renderAppDemo(kind) {
            var back = '<button type="button" class="mp-demo-back" data-app-back>← 返回小应用</button>';
            if (kind === 'copy') {
                renderHeroPage('AI 朋友圈文案助手', '输入产品信息，一键生成高转化带货文案。', asset('3_01.png'),
                    back + '<article class="mp-demo-card"><h3>产品名称</h3><div class="mp-demo-form"><div class="mp-demo-field">例如：深山林下土鸡蛋</div></div><h3>核心卖点</h3><div class="mp-demo-form"><div class="mp-demo-field">例如：林下散养、谷物喂养、蛋黄饱满、蛋香浓郁、顺丰防碎速达...</div></div><h3>主打风格（单选）</h3><div class="mp-demo-grid"><div class="mp-demo-field">综合推荐</div><div class="mp-demo-field">走心讲故事</div><div class="mp-demo-field">痛点戳心</div><div class="mp-demo-field">促销逼单</div></div><button class="mp-demo-action" type="button">一键生成文案</button></article><div class="mp-demo-section-title">结果文案</div><div class="mp-demo-result">例如：最近回购N次的深山林下土鸡蛋 🥚<br>✅林下散养：鸡群自由奔跑，呼吸山林空气<br>✅谷物喂养：玉米+豆粕+稻谷，0抗生素0激素<br>✅蛋黄饱满橙红，戳破瞬间流油✨<br>✅顺丰专属防碎包装📦，破损包赔<br>私信我，今日下单优先发货 🚚</div>');
                return;
            }
            if (kind === 'workshop') {
                renderHeroPage('智能海报工坊', '上传实拍图并填写信息，AI将自动撰写卖点并合成精美九宫格。', asset('3_01.png'),
                    back + '<article class="mp-demo-card"><h3>1 填写基础信息</h3><div class="mp-demo-form"><div class="mp-demo-field">产品/项目名称：例如 散养五谷土鸡蛋</div><div class="mp-demo-field">收口转化方式：个人二维码 / 联系电话</div><div class="mp-demo-field">价格：例如 38.8</div><div class="mp-demo-field">补充核心卖点：例如 农家散养喂五谷，蛋黄橘红口感香...</div></div></article><div class="mp-demo-section-title">2 按提示补充画面</div><div class="mp-demo-grid"><div class="mp-demo-field">【封面大图】吸睛的全局展示图</div><div class="mp-demo-field">【溯源/背景】地理环境或文化底蕴</div><div class="mp-demo-field">【匠心/过程】人物劳作或制作过程</div><div class="mp-demo-field">【细节/外观】产品特写/纹理色泽</div><div class="mp-demo-field">【核心体验】食用感受或使用效果</div><div class="mp-demo-field">【核心价值】营养健康或内在价值</div><div class="mp-demo-field">【适用场景】送礼/聚餐/活动等场景</div><div class="mp-demo-field">【品质信任】包装实物或背书</div><div class="mp-demo-field">【上传二维码】上传您的微信二维码或留空使用手机号码</div></div><button class="mp-demo-action" type="button">一键生成海报</button>');
                return;
            }
            if (kind === 'vote') {
                renderHeroPage('投票评选', '小程序入口跳转到投票 H5 web-view。', asset('3_01.png'),
                    back + '<article class="mp-demo-card"><h3>源码跳转路径</h3><p>pages/voteH5/voteH5?targetId=</p></article><div class="mp-demo-section-title">web-view 地址</div><div class="mp-demo-result">https://h5.g-shot.cn/html/voting1139f11fc820170a/index.php?targetId=</div><article class="mp-demo-card" style="margin-top:12px;"><h3>H5 回传逻辑</h3><p>onGetMessageFromH5 读取 H5 传回的 targetId，并用于分享路径。</p></article>');
                return;
            }
            renderHeroPage('AI 问答', '基于源码 pages/coze/coze 的聊天页结构模拟。', asset('3_01.png'),
                back + '<div class="mp-demo-chat"><div class="a">聊天记录区域 chatList</div><div class="q">用户消息 role=user</div><div class="a">助手消息 role=assistant</div></div><div class="mp-demo-form"><div class="mp-demo-field">这里输入你的问题...</div></div><div class="mp-demo-grid"><button class="mp-demo-action" type="button">发送</button><button class="mp-demo-action" type="button">清空聊天</button></div>');
        }

        function hydrateCourse() {
            renderHeroPage('学堂', '课程学习、运营培训与共富经验沉淀', asset('5_02.png'),
                '<div class="mp-demo-kv"><article class="mp-demo-card"><h3>0</h3><p>学习时长(h)</p></article><article class="mp-demo-card"><h3>3</h3><p>推荐课程</p></article></div><div class="mp-demo-section-title">推荐课程</div><div class="mp-demo-list">' + data.courses.map(function (item) {
                    return '<article class="mp-demo-card"><div class="mp-demo-thumb" style="background-image:url(' + item.img + ')"></div><div><h3>' + html(item.title) + '</h3><p>' + html(item.info) + '</p><p style="margin-top:8px;color:#059669;font-weight:800;">公开课</p></div></article>';
                }).join('') + '</div>');
        }

        function hydrateProfile() {
            replaceScroll('<section class="mp-demo-page"><div class="mp-demo-profile"><div class="mp-demo-avatar">村</div><div><h2 style="margin:0;font-size:24px;">乡村共富云用户</h2><p style="margin:6px 0 0;color:#718078;">村民(未认证)</p></div></div><div class="mp-demo-kv"><article class="mp-demo-card"><h3>0</h3><p>学习时长</p></article><article class="mp-demo-card"><h3>村民</h3><p>所属村庄</p></article></div><div class="mp-demo-section-title">我的权益</div><article class="mp-demo-card"><p>免费学习农业课程</p><p>查看村务公开信息</p><p>使用文案生成工具</p></article><div class="mp-demo-section-title">帮助与服务</div><div class="mp-demo-list"><article class="mp-demo-card"><div><h3>联系客服</h3><p>沟通小程序运营与服务问题</p></div></article><article class="mp-demo-card"><div><h3>意见反馈</h3><p>收集村民建议与体验反馈</p></div></article><article class="mp-demo-card"><div><h3>关于我们</h3><p>了解乡村共富云服务内容</p></div></article></div></section>');
        }

        if (route === 'home') {
            var container = doc.querySelector('.container');
            if (container) container.style.backgroundColor = data.backgroundColor;
            var pad = doc.querySelector('.container_padding');
            if (pad) {
                pad.style.backgroundImage = 'url(' + data.bgImg + ')';
                pad.style.backgroundRepeat = 'no-repeat';
                pad.style.backgroundSize = '100% auto';
            }
            var top = doc.querySelector('.con_top>div:first-child');
            if (top) top.innerHTML = '<div>欢迎回到</div><div style="font-size:35px">' + html(data.villageName) + '</div><div><span class="tag">共富示范 ———————</span></div>';
            var city = doc.querySelector('.con_top_site .psoRt span');
            if (city) city.textContent = data.villageName;
            var weather = doc.querySelector('.weather');
            if (weather) weather.innerHTML = '<img style="width:15px;height:auto;margin-right:4px;" src="' + data.weatherIcon + '" alt=""><span class="rt" style="display:inline-block;">' + html(data.weatherText) + ' ' + html(data.weatherTemperature) + '℃</span>';
            var people = doc.querySelector('img.pot');
            if (people) people.src = data.people;
            var search = doc.querySelector('.mp-input,.search');
            if (search) search.textContent = '搜索' + data.villageName + '的公告、土特产、课程..';
            var notice = doc.querySelector('.notice');
            if (notice) notice.innerHTML = '<div><img src="' + data.noticeIcon + '" alt=""></div><div class="psoRt"><span class="text_ellipsis">' + html(data.villageName) + '公告</span>' + (data.notice ? '<span class="text_ellipsis">' + html(data.notice) + '</span>' : '') + '</div><div><img src="' + data.noticeArrow + '" alt=""></div>';
            var pass = doc.querySelector('.password_card');
            if (pass) pass.innerHTML = data.intro.map(function (item) {
                return '<div><span>' + html(item[0]) + '</span><span class="text_ellipsis">' + html(item[1]) + '</span></div>';
            }).join('');
            var about = doc.querySelector('.about_con');
            if (about) about.innerHTML = '<div class="top width_100 height_100 flex"><img class="width_100" src="' + data.aboutImage + '" alt=""></div><div><span>关于' + html(data.villageName) + '</span><span>' + html(data.introText) + '</span></div>';
            hydrateProducts();
        }
        if (route === 'village') {
            var list = doc.querySelectorAll('.town_con');
            if (list.length) {
                var parent = list[0].parentElement;
                list.forEach(function (el) { el.remove(); });
                parent.insertAdjacentHTML('beforeend', data.villages.map(function (item) {
                    return '<div class="town_con yy psoRt"><div class="town_img" style="background:url(' + item.bg + ') no-repeat;background-size:cover;background-position:50% 0%;"></div><div class="town_text"><span class="text_ellipsis">' + html(item.name) + '</span><span class="text_ellipsis_row">' + html(item.intro) + '</span></div><div class="town_btn"><span>查看详情</span></div></div>';
                }).join(''));
            }
        }
        if (route === 'shop') hydrateProducts();
        if (route === 'apps') hydrateApps();
        if (route === 'course') hydrateCourse();
        if (route === 'profile') hydrateProfile();
        if (route === 'ai') {
            var select = doc.querySelector('.iptSelect');
            if (select) select.innerHTML = data.styles.map(function (item, index) {
                return '<div class="' + (index === 0 ? 'act' : '') + '">' + html(item) + '</div>';
            }).join('');
            doc.querySelectorAll('.mp-input').forEach(function (el, index) {
                el.textContent = index === 0 ? '低糖高山黄桃罐头' : '正宗妈妈味，口感还原黄桃';
            });
        }
        doc.querySelectorAll('[data-route]').forEach(function (button) {
            button.addEventListener('click', function () {
                navigate(button.getAttribute('data-route'));
            });
        });
        doc.querySelectorAll('[data-app-demo]').forEach(function (button) {
            button.addEventListener('click', function () {
                renderAppDemo(button.getAttribute('data-app-demo'));
                wireAppDemoEvents();
            });
        });
        function wireAppDemoEvents() {
            doc.querySelectorAll('[data-app-back]').forEach(function (button) {
                button.addEventListener('click', function () {
                    hydrateApps();
                    wireAppDemoEvents();
                });
            });
            doc.querySelectorAll('.mp-demo-action').forEach(function (button) {
                button.addEventListener('click', function () {
                    var toast = doc.getElementById('toast');
                    if (!toast) return;
                    toast.textContent = '已模拟完成';
                    toast.classList.add('show');
                    setTimeout(function () { toast.classList.remove('show'); }, 1200);
                });
            });
            doc.querySelectorAll('[data-app-demo]').forEach(function (button) {
                button.addEventListener('click', function () {
                    renderAppDemo(button.getAttribute('data-app-demo'));
                    wireAppDemoEvents();
                });
            });
        }
        if (route === 'apps') wireAppDemoEvents();
    }

    window.isGongfuCloudProject = isProject;

    window.getGongfuCloudPageEntries = function (project) {
        if (!isProject(project)) return [];
        return [
            { path: 'pages/index/index', label: '首页' },
            { path: 'pages/two/two', label: '共富村' },
            { path: 'pages/three/three', label: '小应用' },
            { path: 'pages/gfgc/gfgc', label: '共富工坊' },
            { path: 'pages/textAi/textAi', label: 'AI 问答' },
            { path: 'pages/shopHome/shopHome', label: '共富产品' },
            { path: 'pages/four/four', label: '学堂' },
            { path: 'pages/five/five', label: '我的' }
        ].filter(function (entry) {
            return project.pagesData && project.pagesData[entry.path];
        });
    };

    window.renderGongfuCloudDemo = function (options) {
        var project = options.project;
        var route = routeFromPage(options.pagePath);
        var pagePath = project.pagesData[pathForRoute(route)] ? pathForRoute(route) : options.pagePath;
        var frame = document.getElementById('source-frame');
        if (!frame) return;
        options.state.activePage = pagePath;
        frame.onload = function () {
            hydrateFrame(frame, route, function (nextRoute) {
                var nextPath = pathForRoute(nextRoute);
                if (project.pagesData[nextPath]) {
                    options.state.activePage = nextPath;
                    options.setText('mini-nav-title', titleForRoute(nextRoute));
                    options.setText('mini-path', nextPath);
                    window.renderGongfuCloudDemo({
                        pagePath: nextPath,
                        project: project,
                        work: options.work,
                        state: options.state,
                        setText: options.setText,
                        renderPageList: options.renderPageList
                    });
                }
            });
        };
        frame.srcdoc = buildSrcdoc({
            project: project,
            pagePath: pagePath,
            work: options.work
        });
        options.setText('mini-nav-title', titleForRoute(route));
        options.setText('mini-path', pagePath);
        options.renderPageList();
    };
})();
