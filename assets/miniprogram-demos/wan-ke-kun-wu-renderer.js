(function () {
    var ASSET = 'https://g-shot.oss-cn-hangzhou.aliyuncs.com/';

    function escapeHtml(value) {
        return String(value || '').replace(/[&<>"']/g, function (ch) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
        });
    }

    function image(path) {
        return ASSET + path;
    }

    function buildSource() {
        return {
            start: {
                poster: image('wanKeKunWu/poster.png'),
                video: 'http://g-shot.oss-cn-hangzhou.aliyuncs.com/wanKeKunWu/video.mp4',
                title: image('wanKeKunWu/1_2_03.png'),
                copy: image('wanKeKunWu/r_01_02.png'),
                button: image('wanKeKunWu/start_03.png')
            },
            tabs: [
                { key: 'main', path: 'pages/main/main', label: '首页', title: '首页' },
                { key: 'two', path: 'pages/two/two', label: '对话大师', title: '对话大师' },
                { key: 'three', path: 'pages/three/three', label: '精彩活动', title: '精彩活动' },
                { key: 'wxArticle', path: 'pages/wxArticle/wxArticle', label: '最新资讯', title: '最新资讯' },
                { key: 'five', path: 'pages/five/five', label: '一键预约', title: '一键预约' }
            ],
            sideNav: [
                { label: '信息', img: image('wanKeKunWu/nav_00.png'), route: 'profile' },
                { label: '商城', img: image('wanKeKunWu/nav_01.png'), route: 'mall' },
                { label: '预约', img: image('yangYueGu/nav_03.png'), route: 'five' },
                { label: '联系', img: image('yangYueGu/nav_04.png'), action: 'phone' },
                { label: '到达', img: image('yangYueGu/nav_06.png'), route: 'location' },
                { label: '分享', img: image('yangYueGu/nav_07.png'), action: 'share' }
            ],
            listSections: [
                {
                    id: 1,
                    title: '吾系和鸣',
                    cover: image('wanKeKunWu/list_2_03.png'),
                    images: [
                        image('yangYueGu/list7_1.jpg'),
                        image('yangYueGu/list7_2.jpg'),
                        image('yangYueGu/list7_3.jpg'),
                        image('yangYueGu/list7_4.jpg'),
                        image('yangYueGu/list7_5.jpg')
                    ]
                },
                {
                    id: 2,
                    title: '大师著品',
                    cover: image('wanKeKunWu/3_5_03.png'),
                    images: [
                        image('yangYueGu/list8_1.jpg'),
                        image('yangYueGu/list8_2.jpg'),
                        image('yangYueGu/list8_3.jpg'),
                        image('yangYueGu/list8_4.jpg'),
                        image('yangYueGu/list8_5.jpg'),
                        image('yangYueGu/list8_6.jpg'),
                        image('yangYueGu/list8_7.jpg'),
                        image('yangYueGu/list8_8.jpg')
                    ]
                },
                {
                    id: 3,
                    title: '园林雅境',
                    cover: image('wanKeKunWu/list_2_08.png'),
                    images: [
                        image('yangYueGu/list10_1.jpg'),
                        image('yangYueGu/list10_2.jpg'),
                        image('yangYueGu/list10_3.jpg')
                    ]
                },
                {
                    id: 4,
                    title: '户型鉴赏',
                    cover: image('wanKeKunWu/list_2_10.png'),
                    images: [
                        image('yangYueGu/AN.jpg'),
                        image('yangYueGu/AS.jpg'),
                        image('yangYueGu/BN.jpg'),
                        image('yangYueGu/BS.jpg'),
                        image('yangYueGu/CN.jpg'),
                        image('yangYueGu/CS.jpg')
                    ]
                }
            ],
            activities: [
                {
                    title: '昆吾峯层鉴赏会',
                    time: '2026.06.18 - 2026.06.30',
                    state: '报名中',
                    img: image('wanKeKunWu/soom_02.png')
                },
                {
                    title: '东方美学生活沙龙',
                    time: '2026.07.05 - 2026.07.12',
                    state: '未开始',
                    img: image('wanKeKunWu/2_3_02.png')
                }
            ],
            articles: [
                {
                    title: '万科昆吾作品影像',
                    desc: '以项目主视觉与生活场景模拟原小程序资讯视频列表。',
                    img: image('wanKeKunWu/poster.png')
                },
                {
                    title: '峯层生活方式',
                    desc: '保留原素材结构，不依赖已过期接口。',
                    img: image('wanKeKunWu/backOne.jpg')
                }
            ]
        };
    }

    function routeFromPage(pagePath) {
        if (/pages\/index\/index/.test(pagePath || '')) return 'start';
        if (/pages\/two\/two/.test(pagePath || '')) return 'two';
        if (/pages\/three\/three/.test(pagePath || '')) return 'three';
        if (/pages\/wxArticle\/wxArticle/.test(pagePath || '')) return 'wxArticle';
        if (/pages\/five\/five/.test(pagePath || '')) return 'five';
        if (/pages\/listShow\/listShow|pages\/mySwiper\/mySwiper|pages\/imgAll\/imgAll/.test(pagePath || '')) return 'gallery';
        return 'main';
    }

    function buildSrcdoc(source, initialRoute) {
        var data = JSON.stringify({ source: source, initialRoute: initialRoute }).replace(/</g, '\\u003c');
        return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#111;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;color:#f5efe7}
button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer}
.mp{position:relative;width:100%;height:100%;overflow:hidden;background:#111}
.page{position:absolute;inset:0;display:none;overflow:hidden}
.page.show{display:block}
.intro{background:#0d1012}
.intro video,.intro .poster{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.intro:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.15),rgba(0,0,0,.45))}
.start-title{position:absolute;z-index:2;left:29%;top:19%;width:42%}
.start-copy{position:absolute;z-index:2;left:0;top:56%;width:100%}
.start-btn{position:absolute;z-index:3;left:32.9%;top:82%;width:33.7%;animation:pulse 1.7s ease-in-out infinite}
.start-btn img{width:100%;display:block}
@keyframes pulse{50%{opacity:.74}}
.screen{position:absolute;inset:0;background:#111;overflow:hidden}
.main-bg{position:absolute;inset:0;background:url("https://g-shot.oss-cn-hangzhou.aliyuncs.com/wanKeKunWu/backOne.jpg") center/cover no-repeat}
.back-con{position:absolute;inset:0;background:url("https://g-shot.oss-cn-hangzhou.aliyuncs.com/wanKeKunWu/back.jpg") center/cover no-repeat}
.scroll{position:absolute;inset:0 0 58px;overflow-y:auto;overflow-x:hidden;padding:0 0 18px}
.master-list{padding:22px 8% 28px}
.master-list img{display:block;width:100%;margin:8px 0 0;box-shadow:0 8px 24px rgba(0,0,0,.2)}
.master-title{width:100%;display:block}
.side-nav{position:absolute;right:0;top:25vh;z-index:10;width:50px}
.side-nav img{width:100%;display:block;margin-top:-10px}
.tabs{position:absolute;left:0;right:0;bottom:0;z-index:20;height:58px;display:grid;grid-template-columns:repeat(5,1fr);background:rgba(6,8,9,.84);backdrop-filter:blur(14px);border-top:1px solid rgba(255,255,255,.12)}
.tab{display:flex;align-items:center;justify-content:center;text-align:center;font-size:11px;color:#bfbfbf;border-left:1px solid rgba(255,255,255,.08);line-height:1.25;padding:0 3px}
.tab.active{color:#f1d2a1;background:linear-gradient(180deg,rgba(216,30,6,.08),rgba(255,255,255,.05))}
.hero-mark{position:absolute;left:32px;top:52px;z-index:2;letter-spacing:6px;font-size:12px;color:rgba(255,255,255,.66);writing-mode:vertical-rl}
.hero-name{position:absolute;left:42px;bottom:105px;z-index:2;font-size:31px;font-weight:800;letter-spacing:5px;color:#f4ddbc;text-shadow:0 4px 18px rgba(0,0,0,.35)}
.hero-copy{position:absolute;left:44px;bottom:75px;z-index:2;font-size:12px;letter-spacing:2px;color:rgba(255,255,255,.74)}
.activity-wrap{position:absolute;inset:0;background:url("https://g-shot.oss-cn-hangzhou.aliyuncs.com/wanKeKunWu/back.jpg") center/cover no-repeat}
.activity-scroll{position:absolute;inset:0 0 58px;overflow-y:auto;padding:18px 18px 88px}
.swiper-card{height:170px;border-radius:6px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.24);background:#222}
.swiper-card img,.activity-card img,.article-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.activity-card{margin-top:16px;background:#fff;color:#222;border-radius:6px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.25)}
.activity-card img{height:138px}
.activity-meta{padding:12px 13px;display:flex;align-items:center;justify-content:space-between;gap:10px}
.activity-meta h3{margin:0 0 6px;font-size:15px;color:#111}
.activity-meta p{margin:0;font-size:10px;color:#777}
.badge{min-width:56px;height:26px;padding:0 8px;border-radius:4px;background:linear-gradient(90deg,#f0d4ad,#debd8f);color:#3b2211;font-size:12px;line-height:26px;text-align:center}
.article-list{position:absolute;inset:0 0 58px;overflow-y:auto;background:#151515;padding:18px 15px 90px}
.article-card{margin-bottom:16px;background:#202020;border-radius:7px;overflow:hidden;border:1px solid rgba(255,255,255,.08)}
.article-thumb{position:relative;height:170px}
.play{position:absolute;left:50%;top:50%;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%;background:rgba(0,0,0,.55);display:grid;place-items:center}
.play:before{content:"";margin-left:4px;border-left:15px solid #fff;border-top:10px solid transparent;border-bottom:10px solid transparent}
.article-text{padding:13px 14px}
.article-text h3{margin:0 0 7px;font-size:15px;color:#f4ddbc}
.article-text p{margin:0;font-size:12px;line-height:1.65;color:rgba(255,255,255,.62)}
.booking{position:absolute;inset:0;background:#111;overflow:hidden}
.booking .back-con{position:absolute;inset:0;background:url("https://g-shot.oss-cn-hangzhou.aliyuncs.com/wanKeKunWu/4.jpg") center/cover no-repeat}
.booking-title{position:absolute;left:0;top:12%;width:100%;z-index:2}
.booking-btns{position:absolute;z-index:3;left:0;right:0;top:82%;display:flex;align-items:center;justify-content:center;gap:48px}
.booking-btns button{width:30%;max-width:120px}
.booking-btns img{display:block;width:100%}
.appoint-page{position:absolute;inset:0;background:url("https://g-shot.oss-cn-hangzhou.aliyuncs.com/wanKeKunWu/4.jpg") center/cover no-repeat;overflow:hidden;color:#365d55}
.appoint-panel{position:absolute;left:4%;top:23px;width:92%;height:83%;background:#fff;box-shadow:0 16px 40px rgba(0,0,0,.28);overflow:hidden}
.appoint-scroll{position:absolute;inset:0;overflow-y:auto;padding:22px 12% 72px;color:#506c65}
.appoint-scroll.form-content{padding-top:68px}
.appoint-scroll img.form-title{display:block;width:100%;margin:0 0 18px}
.notice-copy{font-size:12px;line-height:1.8;color:#5c5c5c;white-space:pre-line}
.consent-btn{display:block;width:58%;margin:22px auto 0}
.consent-btn img,.form-submit img{display:block;width:100%}
.form-row{height:43px;display:flex;align-items:center;border-bottom:1px solid #b19c8a;font-size:13px;letter-spacing:1px;color:#273b35}
.form-row span{width:82px;color:#506c65}
.form-row strong{font-weight:500;color:#17251f}
.form-label{height:50px;line-height:50px;font-size:13px;color:#273b35}
.date-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.date-card{min-height:70px;border:1px solid rgba(0,0,0,.28);border-radius:6px;padding:8px 6px;text-align:center;color:#334942;background:#fff}
.date-card.active{background:linear-gradient(#bdaa97,#77868f);color:#fff}
.date-card b{display:block;font-size:17px;line-height:1.1}.date-card small{display:block;margin-top:5px;font-size:10px}
.time-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px 4%}
.time-chip{height:30px;border:1px solid rgba(0,0,0,.28);border-radius:5px;text-align:center;line-height:28px;font-size:13px;color:#31473f;background:#fff}
.time-chip.active{background:#66777d;color:#fff;border-color:#66777d}
.form-submit{display:block;width:34%;margin:18px auto 0}
.appoint-back{position:absolute;left:14px;bottom:18px;z-index:4;width:34px;height:34px;border-radius:50%;background:rgba(0,0,0,.35);color:#fff;font-size:25px;line-height:30px}
.info-page,.mall-page,.location-page{position:absolute;inset:0;background:url("https://g-shot.oss-cn-hangzhou.aliyuncs.com/wanKeKunWu/back.jpg") center/cover no-repeat;overflow-y:auto;padding:34px 22px 84px;color:#fff}
.info-card,.mall-card,.location-card{border:1px solid rgba(240,212,173,.55);background:rgba(0,0,0,.42);border-radius:6px;padding:18px;margin-bottom:14px;box-shadow:0 12px 34px rgba(0,0,0,.25)}
.info-card h2,.mall-card h2,.location-card h2{margin:0 0 12px;color:#f0d4ad;font-size:21px;letter-spacing:2px}
.info-card p,.mall-card p,.location-card p{margin:0;color:rgba(255,255,255,.78);font-size:13px;line-height:1.8}
.profile-row{display:flex;align-items:center;gap:14px}.avatar{width:58px;height:58px;border-radius:50%;background:linear-gradient(135deg,#f0d4ad,#7c5e47);display:grid;place-items:center;color:#111;font-size:24px;font-weight:800}.points{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px}.point-box{background:rgba(255,255,255,.08);border-radius:5px;padding:11px}.point-box strong{display:block;color:#f0d4ad;font-size:20px}.point-box span{display:block;margin-top:5px;color:rgba(255,255,255,.66);font-size:12px}
.gift{display:flex;gap:12px;align-items:center}.gift-img{width:78px;height:78px;border-radius:5px;background:url("https://g-shot.oss-cn-hangzhou.aliyuncs.com/wanKeKunWu/backOne.jpg") center/cover no-repeat;flex:none}.gift button,.map-actions button{height:30px;margin-top:12px;padding:0 14px;border-radius:5px;background:#c2855b;color:#fff;font-size:13px}
.map-sim{height:220px;border-radius:6px;background:linear-gradient(135deg,rgba(240,212,173,.24),rgba(255,255,255,.08)),url("https://g-shot.oss-cn-hangzhou.aliyuncs.com/wanKeKunWu/2_3_02.png") center/cover no-repeat;position:relative;overflow:hidden}.map-pin{position:absolute;left:52%;top:44%;width:28px;height:28px;border-radius:50% 50% 50% 0;background:#d81e06;transform:rotate(-45deg);box-shadow:0 5px 18px rgba(0,0,0,.35)}.map-pin:after{content:"";position:absolute;inset:8px;border-radius:50%;background:#fff}
.gallery{position:absolute;inset:0 0 58px;background:#101010;overflow-y:auto;padding:18px 14px 84px}
.gallery-head{display:flex;align-items:center;gap:10px;margin-bottom:14px}
.back{width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.1);font-size:23px;line-height:30px}
.gallery h2{margin:0;font-size:20px;color:#f4ddbc}
.gallery-grid{display:grid;grid-template-columns:1fr;gap:12px}
.gallery-grid img{width:100%;display:block;border-radius:4px}
.sheet,.phone-modal{position:absolute;inset:0;z-index:50;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.52);padding:22px}
.sheet.show,.phone-modal.show{display:flex}
.sheet-card,.phone-card{width:100%;max-width:286px;background:#fff;color:#161616;border-radius:8px;padding:20px 18px;text-align:center;box-shadow:0 22px 60px rgba(0,0,0,.38)}
.sheet-card h3,.phone-card h3{margin:0 0 8px;font-size:18px}
.sheet-card p,.phone-card p{margin:0 0 16px;font-size:12px;line-height:1.7;color:#666}
.sheet-actions{display:grid;gap:9px}
.primary,.ghost{height:38px;border-radius:999px}
.primary{background:#08c261;color:#fff}
.ghost{background:#f0f0f0;color:#333}
.toast{position:absolute;left:50%;bottom:78px;z-index:70;min-width:160px;max-width:286px;transform:translateX(-50%) translateY(12px);padding:10px 13px;border-radius:999px;background:rgba(0,0,0,.75);font-size:12px;color:#fff;text-align:center;opacity:0;transition:.2s;pointer-events:none}
.toast.show{opacity:1;transform:translateX(-50%) translateY(0)}
</style>
</head>
<body>
<div class="mp">
  <section class="page intro" data-page="start">
    <video muted loop playsinline autoplay poster="${source.start.poster}" src="${source.start.video}"></video>
    <img class="poster" src="${source.start.poster}" alt="" onload="this.style.opacity=.01">
    <img class="start-title" src="${source.start.title}" alt="">
    <img class="start-copy" src="${source.start.copy}" alt="">
    <button class="start-btn" data-auth><img src="${source.start.button}" alt="开始"></button>
  </section>
  <section class="page" data-page="main">
    <div class="screen">
      <div class="main-bg"></div>
      <div class="hero-mark">VANKE KUNWU</div>
      <div class="hero-name">万科昆吾</div>
      <div class="hero-copy">东方美学居住作品展示</div>
    </div>
  </section>
  <section class="page" data-page="two">
    <div class="back-con"></div>
    <div class="scroll master-list">
      <img class="master-title" src="${image('wanKeKunWu/3_03.png')}" alt="">
      ${source.listSections.map(function (item) {
          return '<button data-gallery="' + item.id + '"><img src="' + item.cover + '" alt="' + escapeHtml(item.title) + '"></button>';
      }).join('')}
      <img src="${image('wanKeKunWu/3_13.png')}" alt="">
    </div>
  </section>
  <section class="page" data-page="three">
    <div class="activity-wrap"></div>
    <div class="activity-scroll">
      <div class="swiper-card"><img src="${source.activities[0].img}" alt=""></div>
      ${source.activities.map(function (item, index) {
          return '<button class="activity-card" data-activity="' + index + '"><img src="' + item.img + '" alt=""><div class="activity-meta"><div><h3>' + escapeHtml(item.title) + '</h3><p>' + escapeHtml(item.time) + '</p></div><span class="badge">' + escapeHtml(item.state) + '</span></div></button>';
      }).join('')}
    </div>
  </section>
  <section class="page" data-page="wxArticle">
    <div class="article-list">
      ${source.articles.map(function (item, index) {
          return '<button class="article-card" data-video="' + index + '"><div class="article-thumb"><img src="' + item.img + '" alt=""><span class="play"></span></div><div class="article-text"><h3>' + escapeHtml(item.title) + '</h3><p>' + escapeHtml(item.desc) + '</p></div></button>';
      }).join('')}
    </div>
  </section>
  <section class="page" data-page="five">
    <div class="booking">
      <div class="back-con"></div>
      <img class="booking-title" src="${image('wanKeKunWu/4_3_02_2.png')}" alt="">
      <div class="booking-btns">
        <button data-book="客户预约"><img src="${image('wanKeKunWu/4_3_05.png')}" alt=""></button>
        <button data-book="业主预约"><img src="${image('wanKeKunWu/4_3_07.png')}" alt=""></button>
      </div>
    </div>
  </section>
  <section class="page" data-page="bookingForm">
    <div class="appoint-page" id="bookingForm"></div>
  </section>
  <section class="page" data-page="profile">
    <div class="info-page">
      <div class="info-card">
        <div class="profile-row"><div class="avatar">昆</div><div><h2>用户信息</h2><p>模拟原小程序“信息”入口，展示会员资料与预约状态。</p></div></div>
        <div class="points"><div class="point-box"><strong>1280</strong><span>积分余额</span></div><div class="point-box"><strong>2</strong><span>我的预约</span></div></div>
      </div>
      <div class="info-card"><h2>万科昆吾会客厅</h2><p>江苏省徐州市鼓楼区淮海路凯悦酒店42F会客厅</p></div>
    </div>
  </section>
  <section class="page" data-page="mall">
    <div class="mall-page">
      <div class="mall-card"><h2>积分商城</h2><p>模拟原小程序“商城”入口，用于展示积分兑换权益。</p></div>
      <div class="mall-card gift"><div class="gift-img"></div><div><h2>生活美学礼遇</h2><p>800 积分可兑换项目到访伴手礼。</p><button data-toast="兑换功能已模拟">立即兑换</button></div></div>
      <div class="mall-card gift"><div class="gift-img"></div><div><h2>昆吾私享券</h2><p>1200 积分可预约专属接待权益。</p><button data-toast="券码已模拟生成">查看券码</button></div></div>
    </div>
  </section>
  <section class="page" data-page="location">
    <div class="location-page">
      <div class="location-card"><h2>到达</h2><p>万科昆吾城市会客厅<br>江苏省徐州市鼓楼区淮海路凯悦酒店42F会客厅</p></div>
      <div class="map-sim"><div class="map-pin"></div></div>
      <div class="location-card map-actions"><h2>路线导航</h2><p>原小程序使用微信位置能力打开导航；官网 demo 在手机内模拟地址与导航状态。</p><button data-toast="已模拟打开位置导航">一键导航</button></div>
    </div>
  </section>
  <section class="page" data-page="gallery">
    <div class="gallery" id="gallery"></div>
  </section>
  <div class="side-nav">
    ${source.sideNav.map(function (item) {
        var attr = item.route ? 'data-route="' + item.route + '"' : 'data-side-action="' + item.action + '"';
        return '<button title="' + escapeHtml(item.label) + '" ' + attr + '><img src="' + item.img + '" alt="' + escapeHtml(item.label) + '"></button>';
    }).join('')}
  </div>
  <div class="tabs">
    ${source.tabs.map(function (item) {
        return '<button class="tab" data-tab="' + item.key + '">' + escapeHtml(item.label) + '</button>';
    }).join('')}
  </div>
  <div class="sheet" id="authSheet">
    <div class="sheet-card">
      <h3>微信授权模拟</h3>
      <p>原小程序点击开始后才进入授权/登录流程；官网演示不会默认弹出绑定手机号。</p>
      <div class="sheet-actions">
        <button class="primary" data-route="main">继续进入小程序</button>
        <button class="ghost" data-phone>模拟绑定手机号</button>
        <button class="ghost" data-close>取消</button>
      </div>
    </div>
  </div>
  <div class="phone-modal" id="phoneModal">
    <div class="phone-card">
      <h3>绑定手机号</h3>
      <p>这是触发后的授权态模拟，不是页面初始状态。</p>
      <div class="sheet-actions">
        <button class="primary" data-phone-ok>微信用户一键绑定</button>
        <button class="ghost" data-close>返回</button>
      </div>
    </div>
  </div>
  <div class="toast" id="toast"></div>
</div>
<script>
const DEMO = ${data};
const source = DEMO.source;
let route = DEMO.initialRoute;
let activeGallery = source.listSections[0];
let activeBookingType = 'customer';
let activeDate = '06-18';
let activeTime = '14:00-15:00';
const pages = Array.from(document.querySelectorAll('.page'));
const tabs = Array.from(document.querySelectorAll('.tab'));
const authSheet = document.getElementById('authSheet');
const phoneModal = document.getElementById('phoneModal');
const toast = document.getElementById('toast');
function html(text){return String(text || '').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
function routeInfo(key){
  if(key === 'start') return {path:'pages/index/index', title:'万科昆吾小程序'};
  if(key === 'gallery') return {path:'pages/listShow/listShow', title:activeGallery.title};
  if(key === 'profile') return {path:'pages/home/home', title:'用户信息'};
  if(key === 'mall') return {path:'pages/four/four', title:'积分商城'};
  if(key === 'location') return {path:'wx.openLocation', title:'到达'};
  if(key === 'bookingForm') return activeBookingType === 'peer' ? {path:'pages/inputPeer/inputPeer', title:'同行/媒体预约'} : {path:'pages/inputUser/inputUser', title:'客户预约'};
  const tab = source.tabs.find(item => item.key === key) || source.tabs[0];
  return {path:tab.path, title:tab.title};
}
function notify(){
  const info = routeInfo(route);
  try { parent.postMessage({type:'mini-demo-route', path:info.path, title:info.title}, '*'); } catch (_) {}
}
function showToast(text){
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(()=>toast.classList.remove('show'), 1500);
}
function renderGallery(){
  const gallery = document.getElementById('gallery');
  gallery.innerHTML = '<div class="gallery-head"><button class="back" data-route="two">‹</button><h2>' + html(activeGallery.title) + '</h2></div>' +
    '<div class="gallery-grid">' + activeGallery.images.map(src => '<img src="' + src + '" alt="">').join('') + '</div>';
}
function renderBookingForm(showNotice){
  const target = document.getElementById('bookingForm');
  const isPeer = activeBookingType === 'peer';
  const titleImg = isPeer ? 'https://g-shot.oss-cn-hangzhou.aliyuncs.com/wanKeKunWu/6_2_03.png' : 'https://g-shot.oss-cn-hangzhou.aliyuncs.com/wanKeKunWu/6_1_03.png';
  const fields = isPeer ? [
    ['公司部门','巨象数字展示中心'],
    ['来访者电话','138 0000 0000'],
    ['参观人数','3 人']
  ] : [
    ['姓名','王先生'],
    ['车牌信息','苏 C 8K888'],
    ['联系方式','138 0000 0000'],
    ['专属顾问','昆吾置业顾问']
  ];
  const noticeText = '1. 预约到访须至少提前一天提交。\\n2. 客户预约与同行/媒体预约会进入不同登记表。\\n3. 本官网 demo 只做界面和流程模拟，不会提交真实个人信息。';
  if (showNotice) {
    target.innerHTML = '<div class="appoint-panel"><div class="appoint-scroll">' +
      '<img class="form-title" src="https://g-shot.oss-cn-hangzhou.aliyuncs.com/wanKeKunWu/5_1_03.png" alt="">' +
      '<div class="notice-copy">' + html(noticeText) + '</div>' +
      '<button class="consent-btn" data-accept-notice><img src="https://g-shot.oss-cn-hangzhou.aliyuncs.com/wanKeKunWu/consent_03.png" alt=""></button>' +
      '</div></div><button class="appoint-back" data-route="five">‹</button>';
    return;
  }
  target.innerHTML = '<div class="appoint-panel"><div class="appoint-scroll form-content">' +
    '<img class="form-title" src="' + titleImg + '" alt="">' +
    fields.map(item => '<div class="form-row"><span>' + html(item[0]) + '</span><strong>' + html(item[1]) + '</strong></div>').join('') +
    '<div class="form-label">来访日期</div>' +
    '<div class="date-grid">' + ['06-18','06-19','06-20'].map((day,index) => '<button class="date-card' + (activeDate === day ? ' active' : '') + '" data-date-id="' + day + '"><b>' + day.slice(3) + '</b><small>' + ['晴 28℃','多云 27℃','晴 29℃'][index] + '</small></button>').join('') + '</div>' +
    '<div class="form-label">来访时段</div>' +
    '<div class="time-grid">' + ['10:00-11:00','14:00-15:00','15:00-16:00','16:00-17:00'].map(slot => '<button class="time-chip' + (activeTime === slot ? ' active' : '') + '" data-time-id="' + slot + '">' + slot + '</button>').join('') + '</div>' +
    '<button class="form-submit" data-submit-booking><img src="https://g-shot.oss-cn-hangzhou.aliyuncs.com/wanKeKunWu/bt_03.png" alt=""></button>' +
    '</div></div><button class="appoint-back" data-route="five">‹</button>';
}
function setRoute(next){
  route = next || 'main';
  if(route === 'gallery') renderGallery();
  if(route === 'bookingForm') renderBookingForm();
  pages.forEach(page => page.classList.toggle('show', page.dataset.page === route));
  tabs.forEach(tab => tab.classList.toggle('active', tab.dataset.tab === route));
  document.querySelector('.tabs').style.display = route === 'start' ? 'none' : 'grid';
  document.querySelector('.side-nav').style.display = (route === 'start' || route === 'bookingForm') ? 'none' : 'block';
  authSheet.classList.remove('show');
  phoneModal.classList.remove('show');
  notify();
}
document.addEventListener('click', event => {
  const auth = event.target.closest('[data-auth]');
  const close = event.target.closest('[data-close]');
  const phone = event.target.closest('[data-phone]');
  const phoneOk = event.target.closest('[data-phone-ok]');
  const routeBtn = event.target.closest('[data-route]');
  const sideAction = event.target.closest('[data-side-action]');
  const tabBtn = event.target.closest('[data-tab]');
  const galleryBtn = event.target.closest('[data-gallery]');
  const bookBtn = event.target.closest('.booking-btns button');
  const acceptNotice = event.target.closest('[data-accept-notice]');
  const dateBtn = event.target.closest('[data-date-id]');
  const timeBtn = event.target.closest('[data-time-id]');
  const submitBooking = event.target.closest('[data-submit-booking]');
  const activityBtn = event.target.closest('[data-activity]');
  const videoBtn = event.target.closest('[data-video]');
  if (auth) authSheet.classList.add('show');
  if (close) { authSheet.classList.remove('show'); phoneModal.classList.remove('show'); }
  if (phone) { authSheet.classList.remove('show'); phoneModal.classList.add('show'); }
  if (phoneOk) { phoneModal.classList.remove('show'); setRoute('main'); showToast('已模拟完成手机号绑定'); }
  if (routeBtn) setRoute(routeBtn.dataset.route);
  if (sideAction) {
    if (sideAction.dataset.sideAction === 'phone') showToast('拨打 0516-61230000');
    if (sideAction.dataset.sideAction === 'share') showToast('分享面板已模拟打开');
  }
  if (tabBtn) setRoute(tabBtn.dataset.tab);
  if (galleryBtn) {
    activeGallery = source.listSections.find(item => String(item.id) === galleryBtn.dataset.gallery) || source.listSections[0];
    setRoute('gallery');
  }
  if (bookBtn) {
    const buttons = Array.from(document.querySelectorAll('.booking-btns button'));
    activeBookingType = buttons.indexOf(bookBtn) === 1 ? 'peer' : 'customer';
    setRoute('bookingForm');
    renderBookingForm(true);
  }
  if (acceptNotice) renderBookingForm(false);
  if (dateBtn) { activeDate = dateBtn.dataset.dateId; renderBookingForm(false); }
  if (timeBtn) { activeTime = timeBtn.dataset.timeId; renderBookingForm(false); }
  if (submitBooking) showToast(activeBookingType === 'peer' ? '同行/媒体预约已模拟提交' : '客户预约已模拟提交');
  if (activityBtn) showToast(source.activities[Number(activityBtn.dataset.activity)].title);
  if (videoBtn) showToast('视频播放在官网演示中以海报模拟');
});
setRoute(route);
<\/script>
</body>
</html>`;
    }

    window.isWanKeKunWuProject = function (project) {
        return Boolean(project && (project.appid === 'wx2120aebe111f725d' || /wanKeKunWu/i.test(project.name || '')));
    };

    window.renderWanKeKunWuDemo = function (options) {
        var source = buildSource();
        var pagePath = options.pagePath || 'pages/index/index';
        var frame = document.getElementById('source-frame');
        var initialRoute = routeFromPage(pagePath);
        options.state.activePage = pagePath;
        frame.srcdoc = buildSrcdoc(source, initialRoute);
        options.setText('mini-nav-title', initialRoute === 'start' ? '万科昆吾小程序' : '万科昆吾互动展示');
        options.setText('mini-path', pagePath);
        options.renderPageList();
    };
})();
