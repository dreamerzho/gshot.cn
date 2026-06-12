(function () {
    var OSS = 'https://g-shot.oss-cn-hangzhou.aliyuncs.com/';

    function asset(path) {
        return OSS + path;
    }

    function esc(value) {
        return String(value || '').replace(/[&<>"']/g, function (ch) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
        });
    }

    function routeFromPage(pagePath) {
        if (/pages\/photo\/photo/.test(pagePath || '')) return 'visual';
        if (/pages\/other\/loushu\/loushu/.test(pagePath || '')) return 'book';
        if (/pages\/other\/yin_list\/yin_list/.test(pagePath || '')) return 'talk';
        if (/pages\/dinner\/finish/.test(pagePath || '')) return 'finish';
        if (/pages\/dinner\/form/.test(pagePath || '')) return 'form';
        if (/pages\/dinner\/dinner|pages\/dinner\/form_enter/.test(pagePath || '')) return 'dinner';
        if (/pages\/other\/activity_detail/.test(pagePath || '')) return 'activityDetail';
        if (/pages\/other\/my_book/.test(pagePath || '')) return 'my';
        if (/pages\/other\/my_activity/.test(pagePath || '')) return 'my';
        if (/pages\/mhy\/mhy/.test(pagePath || '')) return 'mhy';
        if (/pages\/pu\/pu/.test(pagePath || '')) return 'pu';
        return 'home';
    }

    function sourceData() {
        return {
            tabs: [
                { key: 'book', label: '胤楼书', path: 'pages/other/loushu/loushu' },
                { key: 'visual', label: '胤视觉', path: 'pages/photo/photo' },
                { key: 'talk', label: '胤者说', path: 'pages/other/yin_list/yin_list' }
            ],
            tools: [
                { key: 'mhy', label: '美好胤', icon: asset('Applets/yinpu/new/tool_icon_1.png'), path: 'pages/mhy/mhy' },
                { key: 'pu', label: '胤璞堂', icon: asset('Applets/yinpu/new/tool_icon_2.png'), path: 'pages/pu/pu' },
                { key: 'dinner', label: '私宴', icon: asset('Applets/yinpu/new/tool_icon_3.png'), path: 'pages/dinner/dinner' },
                { key: 'my', label: '我的', icon: asset('Applets/yinpu/new/tool_icon_4.png'), path: 'pages/other/my_book/my_book' }
            ],
            gallery: [
                { title: '建筑', img: asset('Applets/yinpu/new/index_video_poster.png') },
                { title: '公区', img: asset('Applets/yinpu/img/5_03.png?v=t') },
                { title: '景观', img: asset('Applets/yinpu/img/5_04.png?v=t') },
                { title: '配套', img: asset('Applets/yinpu/img/5_05.png?v=t') }
            ],
            dinnerImages: [
                asset('Applets/yinpu/img/5_02.png?v=t'),
                asset('Applets/yinpu/img/5_03.png?v=t'),
                asset('Applets/yinpu/img/5_04.png?v=t'),
                asset('Applets/yinpu/img/5_05.png?v=t'),
                asset('Applets/yinpu/img/5_06.png?v=t'),
                asset('Applets/yinpu/img/5_07.png?v=t')
            ],
            yinItems: [
                {
                    title: '胤璞项目宣传片',
                    desc: '建筑公区篇',
                    img: asset('Applets/yinpu/new/index_video_poster.png'),
                    type: 'video'
                },
                {
                    title: '胤续传承 璞玉归真',
                    desc: '项目精神与空间气质介绍',
                    img: asset('Applets/yinpu/jswl/index/jswl_share_index.jpg?v=2'),
                    type: 'article'
                },
                {
                    title: '东方会客厅生活方式',
                    desc: '以图文内容模拟原小程序文字说列表',
                    img: asset('Applets/yinpu/img/5_03.png?v=t'),
                    type: 'article'
                }
            ],
            activities: [
                {
                    id: 'dinner',
                    title: '胤璞堂私宴鉴赏会',
                    start: '2026-06-20 18:30',
                    end: '2026-06-20 21:00',
                    state: '点击报名',
                    img: asset('Applets/yinpu/new/index_video_poster.png'),
                    content: '以胤璞堂私宴空间为主场，展示项目会客厅、茶室、沙龙区与城市高端生活方式。'
                },
                {
                    id: 'salon',
                    title: '城市美学沙龙',
                    start: '2026-06-28 15:00',
                    end: '2026-06-28 17:00',
                    state: '查看详情',
                    img: asset('Applets/yinpu/img/5_04.png?v=t'),
                    content: '围绕建筑、公区、景观与服务系统展开的项目体验活动。'
                }
            ],
            appointment: {
                name: '王先生',
                date: '2026-06-20',
                day: '周六',
                time: '18:30',
                box: '胤璞厅',
                adviser: '胤璞顾问',
                phone: '0571-87086897',
                address: '杭州市滨江区科技馆街888号中海发展大厦T2幢23楼'
            },
            myActivity: {
                title: '胤璞堂私宴鉴赏会',
                state: '待参与 (报名成功)',
                start: '2026-06-20 18:30',
                end: '2026-06-20 21:00',
                img: asset('Applets/yinpu/new/index_video_poster.png')
            }
        };
    }

    function buildSrcdoc(data, initialRoute) {
        var json = JSON.stringify({ data: data, initialRoute: initialRoute }).replace(/</g, '\\u003c');
        return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#111;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;color:#fff}
button{border:0;background:none;padding:0;margin:0;font:inherit;color:inherit;cursor:pointer}
.mp{position:relative;width:100%;height:100%;overflow:hidden;background:#111}
.page{position:absolute;inset:0;display:none;overflow:hidden;background:#111}
.page.show{display:block}
.bg-index{background:url("${asset('Applets/yinpu/new/index_bg.png')}") center top/cover no-repeat}
.bg-dark{background:url("${asset('Applets/yinpu/new/bg.png')}") center/cover no-repeat}
.content{position:absolute;inset:0 0 43.5px;overflow-y:auto}
.logo{position:relative;z-index:3;width:250px;margin:25px 0 0 30px}
.logo-img{width:170px;display:block;margin-bottom:10px}
.logo-title{color:#c1845b;font-size:30px;line-height:1;font-weight:900;letter-spacing:4px}
.logo-title-mini{color:#c1845b;font-size:15px;line-height:1.2;font-weight:900;letter-spacing:4px;margin-top:10px}
.home-copy{margin:52vw 0 0 28px;width:260px}
.home-copy span{display:block;color:#fff;font-size:11px;line-height:18px;letter-spacing:1px;margin-bottom:7vw;white-space:pre-line}
.home-copy strong{display:block;color:#c1845b;font-size:11px;line-height:18px;letter-spacing:1px;white-space:pre-line}
.ad-video{width:100%;height:211px;margin-top:18px;background:rgba(0,0,0,.3) url("${asset('Applets/yinpu/jswl/index/ad2.png')}") center/78px 90.5px no-repeat;position:relative}
.ad-video:after{content:"";position:absolute;inset:0;background:url("${asset('Applets/yinpu/new/index_video_poster.png')}") center/cover no-repeat;opacity:.82}
.welcome{position:absolute;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#111}
.welcome.hide{display:none}
.welcome video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.86}
.welcome:after{content:"";position:absolute;inset:0;background:rgba(0,0,0,.18)}
.welcome-flex{position:relative;z-index:2;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center}
.welcome-text{width:105px;height:181px;background:url("${asset('Applets/yinpu/jswl/index/welcome_text.png')}") center/cover no-repeat}
.welcome-title{width:243px;height:20.5px;margin-top:170px;background:url("${asset('Applets/yinpu/jswl/index/welcome_title.png')}") center/cover no-repeat}
.welcome-btn{width:139px;height:38.5px;margin-top:60px;background:url("${asset('Applets/yinpu/jswl/index/welcome_btn.png')}") center/cover no-repeat;animation:breathe 1s ease-in-out infinite alternate}
@keyframes breathe{from{opacity:.82}to{opacity:1}}
.tools{position:absolute;right:16px;top:90px;z-index:25;width:38px;height:187px;display:flex;flex-direction:column;align-items:center;justify-content:space-around}
.tool{width:38px;height:38px;background:center/cover no-repeat;filter:drop-shadow(0 3px 8px rgba(0,0,0,.22))}
.tabbar{position:absolute;left:0;right:0;bottom:0;z-index:25;height:43.5px;display:flex}
.tab{height:43.5px;flex:1;background:url("${asset('Applets/yinpu/new/tab_item.png')}") center/100% 100% no-repeat;text-align:center;line-height:43.5px;color:#666;font-size:13px}
.tab.active{color:#c1845b}
.visual-list{padding:0 0 70px}
.swiper-block{width:320px;margin:0 auto 15px;padding:10px 10px 14px;background:rgba(0,0,0,.5)}
.swiper-title{font-size:12px;margin:5px 0 10px 5px}
.swiper-img{width:100%;height:120px;object-fit:cover;border-radius:2px;display:block}
.video-item{width:315px;min-height:113px;margin:15px auto 0;padding:15px;border:1px solid #c1845b;border-radius:8px;background:rgba(0,0,0,.5);display:flex;align-items:center}
.video-thumb{width:91px;height:91px;object-fit:cover;margin-right:24px;flex:none}
.video-text{font-size:13px;line-height:1.5;color:#fff}
.book-img{display:block;width:300px;margin:-80px auto 70px}
.book-bg{min-height:100%;padding-top:110px;background:url("${asset('Applets/yinpu/new/bg2.png')}") center/cover no-repeat}
.dinner-scroll{position:absolute;inset:0;overflow-y:auto;padding:70px 0 98px;background:url("${asset('Applets/yinpu/new/bg.png')}") center/cover no-repeat}
.dinner-img{width:100%;display:block}
.dinner-actions{position:absolute;left:62.5px;right:62.5px;bottom:50px;z-index:30;height:24px;display:flex;justify-content:space-between}
.dinner-btn{width:87px;height:24px;border-radius:5px;background:#c2855b;color:#fff;line-height:24px;text-align:center;font-size:15px}
.form-menu{height:100%;padding-top:20px;background:url("${asset('Applets/yinpu/new/bg.png')}") center/cover no-repeat}
.enter-card{position:relative;width:200px;height:70px;margin:25px auto 0;border:1px solid #c1845b;border-radius:10px;color:#c1845b;font-size:25px;font-weight:900;line-height:70px;padding:0 15px;text-align:left}
.enter-card:after{content:"";position:absolute;right:12px;bottom:8px;width:11px;height:8.5px;background:url("${asset('Applets/yinpu/jswl/yin/more.png')}") center/100% 100% no-repeat}
.form-page{height:100%;background:#111 url("${asset('Applets/yinpu/new/bg.png')}") center/cover no-repeat;overflow-y:auto;padding-bottom:80px}
.form-top{width:100%;display:block}
.form-box{width:260px;margin:60px auto 0;color:#fff}
.form-cell{height:38px;border-bottom:1px solid rgba(255,255,255,.8);display:flex;align-items:center}
.form-label{width:55px;flex:none;font-size:13px;font-weight:300;opacity:.85}
.form-value{width:100%;height:20px;margin:0 10px;font-size:13px;line-height:20px;color:#fff}
.form-icon{width:19px;height:19px;flex:none;background:center/cover no-repeat}
.form-icon.i1{background-image:url("${asset('Applets/yinpu/new/icon_dinner_1.png')}")}.form-icon.i2{background-image:url("${asset('Applets/yinpu/new/icon_dinner_2.png')}")}.form-icon.i3{background-image:url("${asset('Applets/yinpu/new/icon_dinner_3.png')}")}.form-icon.i4{background-image:url("${asset('Applets/yinpu/new/icon_dinner_4.png')}")}.form-icon.i5{background-image:url("${asset('Applets/yinpu/new/icon_dinner_5.png')}")}
.submit-btn{display:block;width:110px;height:34px;margin:50px auto 0;border-radius:5px;background:#c2855b;color:#fff;line-height:34px;text-align:center;font-size:15px}
.finish-page{height:100%;overflow-y:auto;background:url("${asset('Applets/yinpu/new/dinner_finish_bg.png')}") center/cover no-repeat;color:#fff;padding:50px 0 92px 45px}
.finish-text1{font-size:12px;line-height:20px}.finish-info{margin-top:17px;font-size:12px;line-height:25px}.finish-row{display:flex;width:290px}.finish-name{width:60px;flex:none;font-weight:100}.finish-value{width:100%;font-weight:500;line-height:1.4}
.finish-copy{font-size:12px;margin-top:25px;width:290px;line-height:1.8;font-weight:100}
.finish-card{position:relative;margin-top:80px;width:286px;height:153px;background:url("${asset('Applets/yinpu/img/3_03.png?v=2')}") center/cover no-repeat;font-size:12px;padding-left:24px;overflow:hidden}
.finish-card .c1{padding-top:33px}.finish-card .c2{margin-top:29px}.finish-card .c3{margin-top:24px}.qr{position:absolute;right:10px;bottom:13px;width:68px}.qr-img{width:68px;height:68px;background:#fff;padding:5px}.qr-img img{width:100%;height:100%;display:block}.qr-text{font-size:5px;text-align:center;margin-top:2px}
.finish-title{font-size:12px;font-weight:200;margin:30px 0 15px;opacity:.7}.tips-img{width:286px;height:100px;background:url("${asset('Applets/yinpu/new/dinner_tips.png')}") center/cover no-repeat}.map-box{width:288px;height:160px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.18);display:grid;place-items:center;color:rgba(255,255,255,.72);font-size:12px}.map-tips{width:285px;text-align:center;font-size:12px;margin-top:6px}.site-btn{display:inline-block;margin:40px auto 10px 64px;padding:4px 6px;border-radius:5px;background:#c1845b;color:#fff;font-size:14px}.bottom-text{display:block;width:100px;margin:25px 0 0 92px}
.finish-actions{display:flex;gap:10px;margin:22px 0 0 20px}.finish-action{height:30px;padding:0 12px;border-radius:5px;background:#c1845b;color:#fff;font-size:13px;line-height:30px}.finish-action.ghost{background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.28)}
.my-page{height:100%;overflow-y:auto;background:url("${asset('Applets/yinpu/new/bg3.png')}") center/cover no-repeat;padding:72px 0 78px;display:flex;flex-direction:column;align-items:center}
.my-title{font-size:21px;font-weight:900;color:#c1845b;letter-spacing:4px;margin:0 0 25px}.my-switch{display:flex;gap:8px;margin-bottom:18px}.my-switch button{height:28px;padding:0 13px;border:1px solid #c1845b;border-radius:999px;color:#c1845b;font-size:12px}.my-switch button.active{background:#c1845b;color:#111}
.my-card{position:relative;width:315px;background:rgba(0,0,0,.5);border-radius:8px;padding:8px 13px 13px;margin-bottom:25px}.my-card-title{height:38px;line-height:38px;border-bottom:1px solid rgba(255,255,255,.5);margin-bottom:24px;color:#c1845b;font-weight:600;letter-spacing:1px;font-size:14px}.my-state{position:absolute;right:13px;top:8px;height:38px;line-height:38px;color:rgba(255,255,255,.62);font-size:14px}.my-info{display:flex;align-items:center;min-height:56px}.my-img{width:56px;height:56px;object-fit:cover;margin-right:16px;border-radius:2px}.my-text{font-size:13px;line-height:19px;color:#fff}.my-actions{display:flex;justify-content:flex-end;gap:15px;margin-top:11px}.mini-btn{height:17px;line-height:17px;border-radius:4px;background:#b47b55;color:#fff;font-size:11px;padding:0 7px}.mini-btn.gray{background:#666}
.mhy-page{height:100%;background:url("${asset('Applets/yinpu/new/bg.png')}") center/cover no-repeat;display:flex;flex-direction:column;align-items:center;justify-content:center;padding-bottom:98px}
.mhy-text1{display:block;width:200px}.mhy-text2{position:absolute;left:142px;bottom:70px;width:90px}
.logo-corner{position:absolute;left:30px;top:25px;z-index:2;color:#c1845b}.logo-corner .v-title{font-size:30px;line-height:1;font-weight:900;letter-spacing:4px;writing-mode:vertical-rl}
.yin-list,.pu-list{position:absolute;inset:0;overflow-y:auto;background:url("${asset('Applets/yinpu/new/bg.png')}") center/cover no-repeat;padding:110px 0 75px}
.yin-head,.pu-head{position:absolute;left:30px;top:25px;z-index:3;color:#c1845b}.yin-head h2,.pu-head h2{margin:0;font-size:30px;line-height:1;font-weight:900;letter-spacing:4px}.yin-head p,.pu-head p{margin:9px 0 0;font-size:15px;font-weight:900;letter-spacing:4px}
.yin-card{position:relative;width:315px;min-height:113px;margin:15px auto 0;padding:15px;border:1px solid #c1845b;border-radius:8px;background:rgba(0,0,0,.5);display:flex;align-items:center;text-align:left}
.yin-card img{width:91px;height:91px;object-fit:cover;margin-right:24px;flex:none}.yin-card h3{margin:0 0 11px;color:#fff;font-size:13px;font-weight:500}.yin-card p{margin:0;color:rgba(255,255,255,.8);font-size:12px;line-height:1.5}.yin-card:after,.yp-activity-card:after{content:"";position:absolute;right:13px;bottom:8px;width:11px;height:8.5px;background:url("${asset('Applets/yinpu/jswl/yin/more.png')}") center/100% 100% no-repeat}
.mhy-tabs{position:absolute;left:0;right:0;bottom:0;height:43.5px;z-index:4;display:flex}.mhy-tabs button{flex:1;background:url("${asset('Applets/yinpu/new/tab_item.png')}") center/100% 100% no-repeat;color:#666;font-size:12px}.mhy-tabs button.active{color:#c1845b}
.activity-title{width:125px;height:24px;margin:0 0 15px 30px;color:#fff;font-size:15px;font-weight:300}.activity-title.first{margin-top:28px}
.yp-activity-card{position:relative;width:315px;margin:0 auto 18px;overflow:hidden;border-radius:8px;text-align:left}.yp-activity-card img{display:block;width:100%;height:156px;object-fit:cover}.yp-activity-info{display:flex;align-items:center;justify-content:space-between;padding:14px 0;color:#fff}.yp-activity-info h3{width:220px;margin:0 0 6px;color:#b28a75;font-size:13px;font-weight:500}.yp-activity-info p{margin:0;color:#957463;font-size:10px}.sign-btn{width:73px;height:22px;border-radius:4px;background:#b47b55;color:#fff;font-size:12px;line-height:22px;text-align:center;flex:none}
.activity-detail{height:100%;overflow-y:auto;background:url("${asset('Applets/yinpu/new/bg.png')}") center/cover no-repeat;padding:10px 0 86px;display:flex;flex-direction:column;align-items:center}.detail-hero{width:355px;height:260px;border-radius:8px;object-fit:cover}.detail-title{margin:26px 0 18px;color:#c1845b;font-size:21px;font-weight:900;letter-spacing:4px}.detail-text{width:320px;color:rgba(255,255,255,.82);font-size:12px;line-height:1.8}.detail-form{width:315px;margin-top:22px}.detail-line{display:flex;align-items:center;margin-bottom:14px}.detail-label{width:64px;margin-right:18px;color:rgba(255,255,255,.8);font-size:14px;font-weight:600;text-align-last:justify}.detail-value{height:41px;line-height:41px;padding:0 10px;border-radius:8px;background:rgba(0,0,0,.5);color:#fff;font-size:12px;flex:1}.detail-actions{display:flex;gap:10px;margin-top:24px}.detail-actions button{height:29px;border-radius:10px;background:#b47b55;color:#fff;font-size:14px;padding:0 18px}.detail-actions .ghost{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25)}
.toast{position:absolute;left:50%;bottom:58px;z-index:70;transform:translateX(-50%) translateY(12px);min-width:150px;max-width:260px;padding:9px 13px;border-radius:999px;background:rgba(0,0,0,.78);font-size:12px;text-align:center;opacity:0;transition:.2s;pointer-events:none}
.toast.show{opacity:1;transform:translateX(-50%) translateY(0)}
</style>
</head>
<body>
<div class="mp">
  <section class="page bg-index" data-page="home">
    <div class="content">
      <div class="logo"><div class="logo-title"><div>IMPERIAL</div><div>HERITAGE</div></div></div>
      <div class="home-copy"><span>传承，是时代更替间直击人心的力量
是一代代精神信念的积淀
是在城市顶点，厚望生活起点的从容</span><strong>时代传承作品
胤续传承 璞玉归真</strong></div>
      <button class="ad-video" data-toast="项目宣传片以原视频海报模拟"></button>
    </div>
    <div class="welcome" id="welcome">
      <video muted playsinline autoplay loop src="${asset('Applets/yinpu/jswl/index/welcome.m4v?v=3')}"></video>
      <div class="welcome-flex"><div class="welcome-text"></div><div class="welcome-title"></div><button class="welcome-btn" data-enter aria-label="进入胤璞"></button></div>
    </div>
  </section>
  <section class="page bg-dark" data-page="visual">
    <div class="content visual-list">
      <div class="logo"><div class="logo-title">胤视觉</div><div class="logo-title-mini">胤图册</div><div class="logo-title-mini">胤视频</div></div>
      ${data.gallery.map(function(item) { return '<button class="swiper-block" data-toast="' + esc(item.title) + '"><div class="swiper-title">' + esc(item.title) + '</div><img class="swiper-img" src="' + item.img + '" alt=""></button>'; }).join('')}
      <button class="video-item" data-toast="视频播放以海报模拟"><img class="video-thumb" src="${asset('Applets/yinpu/new/index_video_poster.png')}" alt=""><div class="video-text">胤璞项目宣传片<br><span style="color:rgba(255,255,255,.72)">建筑公区篇</span></div></button>
    </div>
  </section>
  <section class="page" data-page="book"><div class="book-bg"><img class="book-img" src="${asset('Applets/yinpu/new/long_img.jpg')}" alt=""></div></section>
  <section class="page" data-page="talk">
    <div class="yin-head"><h2>胤者说</h2><p>视频说</p></div>
    <div class="yin-list">
      ${data.yinItems.map(function(item) { return '<button class="yin-card" data-toast="' + esc(item.type === 'video' ? '视频播放以海报模拟' : '图文内容已模拟打开') + '"><img src="' + item.img + '" alt=""><div><h3>' + esc(item.title) + '</h3><p>' + esc(item.desc) + '</p></div></button>'; }).join('')}
    </div>
  </section>
  <section class="page" data-page="mhy">
    <div class="mhy-page">
      <div class="logo-corner"><div class="v-title">购房预约</div></div>
      <img class="mhy-text1" src="${asset('Applets/yinpu/new/meihaoyue_text1%402x.png')}" alt="">
      <img class="mhy-text2" src="${asset('Applets/yinpu/new/meihaoyue_text2%402x.png')}" alt="">
      <div class="mhy-tabs"><button data-toast="已模拟打开顾问列表">咨询顾问</button><button data-toast="已模拟打开项目地址">咨询地址</button><button data-toast="0571-87086897">咨询电话</button></div>
    </div>
  </section>
  <section class="page" data-page="pu">
    <div class="pu-head"><h2>胤璞堂</h2><p>活动预约</p></div>
    <div class="pu-list">
      <div class="activity-title first">近期活动</div>
      ${data.activities.map(function(item) { return '<article class="yp-activity-card"><img src="' + item.img + '" alt=""><div class="yp-activity-info"><div><h3>' + esc(item.title) + '</h3><p>' + esc(item.start) + ' - ' + esc(item.end) + '</p></div><button class="sign-btn" data-activity-id="' + item.id + '">' + esc(item.state) + '</button></div></article>'; }).join('')}
      <div class="activity-title">往期活动</div>
      <article class="yp-activity-card"><img src="${asset('Applets/yinpu/img/5_05.png?v=t')}" alt=""><div class="yp-activity-info"><div><h3>胤璞生活美学回顾</h3><p>2026-05-18 15:00 - 17:00</p></div><button class="sign-btn" data-activity-id="salon">查看详情</button></div></article>
    </div>
  </section>
  <section class="page" data-page="activityDetail">
    <div class="activity-detail" id="activityDetail"></div>
  </section>
  <section class="page" data-page="dinner">
    <div class="dinner-scroll">${data.dinnerImages.map(function(src) { return '<img class="dinner-img" src="' + src + '" alt="">'; }).join('')}</div>
    <div class="dinner-actions"><button class="dinner-btn" data-route="formMenu">电话预约</button><button class="dinner-btn" data-route="formMenu">微信预约</button></div>
  </section>
  <section class="page" data-page="formMenu">
    <div class="form-menu">
      <button class="enter-card" data-form-type="私宴邀请函">私宴邀请函</button>
      <button class="enter-card" data-form-type="参观邀请函">参观邀请函</button>
      <button class="enter-card" data-form-type="胤璞堂邀请函">胤璞堂邀请函</button>
    </div>
  </section>
  <section class="page" data-page="form">
    <div class="form-page">
      <img class="form-top" src="${asset('Applets/yinpu/new/dinner_top.png')}" alt="">
      <div class="form-box">
        <div class="form-cell"><div class="form-label">来宾姓名</div><div class="form-value">${esc(data.appointment.name)}</div><div class="form-icon i1"></div></div>
        <div class="form-cell"><div class="form-label">预定日期</div><div class="form-value">${esc(data.appointment.date)}</div><div class="form-icon i2"></div></div>
        <div class="form-cell"><div class="form-label">预定时间</div><div class="form-value">${esc(data.appointment.time)}</div><div class="form-icon i3"></div></div>
        <div class="form-cell"><div class="form-label">预定场地</div><div class="form-value">${esc(data.appointment.box)}</div><div class="form-icon i4"></div></div>
        <div class="form-cell"><div class="form-label">咨询顾问</div><div class="form-value">${esc(data.appointment.adviser)}</div><div class="form-icon i5"></div></div>
      </div>
      <button class="submit-btn" data-route="finish">生成邀请函</button>
    </div>
  </section>
  <section class="page" data-page="finish">
    <div class="finish-page">
      <div class="finish-text1">欢迎来到胤璞堂</div>
      <div class="finish-info">
        <div class="finish-row"><div class="finish-name">预订人：</div><div class="finish-value">${esc(data.appointment.name)}</div></div>
        <div class="finish-row"><div class="finish-name">预约时间：</div><div class="finish-value">${esc(data.appointment.date)} ${esc(data.appointment.day)} ${esc(data.appointment.time)}</div></div>
        <div class="finish-row"><div class="finish-name">预约包厢：</div><div class="finish-value">${esc(data.appointment.box)}</div></div>
        <div class="finish-row"><div class="finish-name">预约地址：</div><div class="finish-value">${esc(data.appointment.address)}</div></div>
      </div>
      <div class="finish-copy">胤璞堂，以传承为核心，坐落钱塘江岸，构建出一个具有文化性、艺术性、传承性的诗意空间，其中包含景顺厅、胤璞厅、茶室区、沙龙区等多元场所。</div>
      <div class="finish-card"><div class="c1">${esc(data.appointment.adviser)}</div><div class="c2">${esc(data.appointment.phone)}</div><div class="c3">0571-87086897</div><div class="qr"><div class="qr-img"><img src="${asset('Applets/yinpu/new/dinner_qrcode.png')}" alt=""></div><div class="qr-text">扫码添加接待顾问的企业微信二维码</div></div></div>
      <div class="finish-title">温馨提示</div>
      <div class="tips-img"></div>
      <div class="finish-title">路线指引</div>
      <div class="map-box">地图导航模拟</div><div class="map-tips">点击地图即可一键导航</div>
      <button class="site-btn" data-toast="预约场地信息已保留在 OSS 素材中">查看预约场地信息</button>
      <img class="bottom-text" src="${asset('Applets/yinpu/new/dinner_bottom_text.png')}" alt="">
      <div class="finish-actions"><button class="finish-action" data-route="my">查看我的预约</button><button class="finish-action ghost" data-route="dinner">返回私宴</button></div>
    </div>
  </section>
  <section class="page" data-page="my">
    <div class="my-page">
      <h2 class="my-title">我的预约</h2>
      <div class="my-switch"><button class="active" data-my-tab="book">我的预约</button><button data-my-tab="activity">我的活动</button></div>
      <div id="myBook" class="my-panel">
        <article class="my-card"><div class="my-card-title">胤璞预约参观</div><div class="my-info"><img class="my-img" src="${asset('Applets/yinpu/jswl/pu/my_book_item_img.png')}" alt=""><div class="my-text"><div>预约时间：${esc(data.appointment.date)} ${esc(data.appointment.time)}</div><div>参观人数：2人</div></div></div><div class="my-actions"><button class="mini-btn" data-route="form">修改预约</button><button class="mini-btn gray" data-toast="预约已模拟取消">取消预约</button></div></article>
      </div>
      <div id="myActivity" class="my-panel" hidden>
        <article class="my-card"><div class="my-card-title">${esc(data.myActivity.title)}</div><div class="my-state">${esc(data.myActivity.state)}</div><div class="my-info"><img class="my-img" src="${data.myActivity.img}" alt=""><div class="my-text"><div>活动时间：${esc(data.myActivity.start)}</div><div>${esc(data.myActivity.end)}</div></div></div><div class="my-actions"><button class="mini-btn" data-toast="已模拟放弃参与">放弃参与</button></div></article>
      </div>
    </div>
  </section>
  <div class="tools">${data.tools.map(function(item) { return '<button class="tool" style="background-image:url(' + item.icon + ')" data-route="' + item.key + '" aria-label="' + esc(item.label) + '" title="' + esc(item.label) + '"></button>'; }).join('')}</div>
  <div class="tabbar">${data.tabs.map(function(item) { return '<button class="tab" data-route="' + item.key + '">' + esc(item.label) + '</button>'; }).join('')}</div>
  <div id="toast" class="toast"></div>
</div>
<script>
const DEMO = ${json};
const data = DEMO.data;
let route = DEMO.initialRoute || 'home';
let activeActivity = data.activities[0];
let activeMyTab = 'book';
const pages = Array.from(document.querySelectorAll('.page'));
const tabs = Array.from(document.querySelectorAll('.tab'));
const welcome = document.getElementById('welcome');
const toast = document.getElementById('toast');
const tools = document.querySelector('.tools');
const tabbar = document.querySelector('.tabbar');
function info(key){
  const tab = data.tabs.find(item => item.key === key);
  const tool = data.tools.find(item => item.key === key);
  if (tab) return { path: tab.path, title: tab.label };
  if (key === 'my') return activeMyTab === 'activity' ? { path: 'pages/other/my_activity/my_activity', title: '我的活动' } : { path: 'pages/other/my_book/my_book', title: '我的预约' };
  if (tool) return { path: tool.path, title: tool.label };
  if (key === 'dinner') return { path: 'pages/dinner/dinner', title: '胤璞堂' };
  if (key === 'formMenu') return { path: 'pages/dinner/form_enter/form_enter', title: '选择邀请函' };
  if (key === 'form') return { path: 'pages/dinner/form/form', title: '预约表单' };
  if (key === 'finish') return { path: 'pages/dinner/finish/finish', title: '预约邀请函' };
  if (key === 'activityDetail') return { path: 'pages/other/activity_detail/activity_detail', title: activeActivity.title };
  return { path: 'pages/index/index', title: '胤璞' };
}
function notify(){
  const meta = info(route);
  try { parent.postMessage({ type:'mini-demo-route', path: meta.path, title: meta.title }, '*'); } catch (_) {}
}
function showToast(text){
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => toast.classList.remove('show'), 1500);
}
function html(text){return String(text || '').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
function setMyPanel(type){
  activeMyTab = type;
  document.querySelectorAll('[data-my-tab]').forEach(btn => btn.classList.toggle('active', btn.dataset.myTab === type));
  document.getElementById('myBook').hidden = type !== 'book';
  document.getElementById('myActivity').hidden = type !== 'activity';
  document.querySelector('.my-title').textContent = type === 'book' ? '我的预约' : '我的活动';
  notify();
}
function renderActivityDetail(){
  const target = document.getElementById('activityDetail');
  target.innerHTML = '<img class="detail-hero" src="' + activeActivity.img + '" alt="">' +
    '<div class="detail-title">活动简介</div>' +
    '<div class="detail-text">' + html(activeActivity.content) + '<br><br>活动时间：' + html(activeActivity.start) + ' - ' + html(activeActivity.end) + '</div>' +
    '<div class="detail-form">' +
    '<div class="detail-line"><div class="detail-label">姓名</div><div class="detail-value">王先生</div></div>' +
    '<div class="detail-line"><div class="detail-label">联系方式</div><div class="detail-value">138 0000 0000</div></div>' +
    '<div class="detail-line"><div class="detail-label">参与人数</div><div class="detail-value">2 人</div></div>' +
    '<div class="detail-line"><div class="detail-label">咨询顾问</div><div class="detail-value">胤璞顾问</div></div>' +
    '</div><div class="detail-actions"><button data-join-activity>报名</button><button class="ghost" data-route="pu">返回</button></div>';
}
function setRoute(next){
  route = next || 'home';
  if (route === 'activityDetail') renderActivityDetail();
  pages.forEach(page => page.classList.toggle('show', page.dataset.page === route));
  tabs.forEach(tab => tab.classList.toggle('active', tab.dataset.route === route));
  tools.style.display = route === 'home' ? 'flex' : 'none';
  tabbar.style.display = ['home','visual','book','talk','my'].includes(route) ? 'flex' : 'none';
  if (route !== 'home') welcome.classList.add('hide');
  notify();
}
document.addEventListener('click', event => {
  const enter = event.target.closest('[data-enter]');
  const routeBtn = event.target.closest('[data-route]');
  const toastBtn = event.target.closest('[data-toast]');
  const formType = event.target.closest('[data-form-type]');
  const myTab = event.target.closest('[data-my-tab]');
  const activityBtn = event.target.closest('[data-activity-id]');
  const joinActivity = event.target.closest('[data-join-activity]');
  if (enter) welcome.classList.add('hide');
  if (routeBtn) setRoute(routeBtn.dataset.route);
  if (activityBtn) {
    activeActivity = data.activities.find(item => item.id === activityBtn.dataset.activityId) || data.activities[0];
    setRoute('activityDetail');
  }
  if (joinActivity) {
    showToast('活动报名已模拟提交');
    setRoute('my');
    setMyPanel('activity');
  }
  if (formType) { showToast(formType.dataset.formType); setRoute('form'); }
  if (myTab) setMyPanel(myTab.dataset.myTab);
  if (toastBtn) showToast(toastBtn.dataset.toast);
});
setRoute(route);
<\/script>
</body>
</html>`;
    }

    window.isJingShunYinPuProject = function (project) {
        return Boolean(project && (project.appid === 'wx29118bbe57770cbb' || /景顺|胤璞|jswl/i.test(project.name || '')));
    };

    window.renderJingShunYinPuDemo = function (options) {
        var route = routeFromPage(options.pagePath || 'pages/index/index');
        options.state.activePage = options.pagePath || 'pages/index/index';
        document.getElementById('source-frame').srcdoc = buildSrcdoc(sourceData(), route);
        options.setText('mini-nav-title', route === 'home' ? '胤璞' : '胤璞界面模拟');
        options.setText('mini-path', options.state.activePage);
        options.renderPageList();
    };
})();
