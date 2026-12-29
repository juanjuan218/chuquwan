/* 出去丸 · 默认地图：武汉
 * 自动生成：全城地铁站 + 1.5 公里内的九木杂物社 / 三福 / KKV
 * 附近没有这三家店的地铁站不会成为关键地点（例如中山公园）
 */
window.WUHAN_DATA = {
  id: 'wuhan-default',
  name: '王的版图',
  city: '武汉市',
  center: { lat: 30.5245, lng: 114.3626 },
  updatedAt: '2026-12-29',
  source: 'builtin',
  places: [
    {
      id: 'wh-1', name: '江汉路', category: '地铁站',
      lat: 30.579581, lng: 114.292306, address: '2号线;6号线',
      intro: '', malls: [],
      metro: { line: '', station: '江汉路', exit: '', walkM: 0 },
      brands: [
        { brand: '九木杂物社', name: '九木杂物社(汉口STAY店)', address: '江汉路91号汉口STAY F1层', lat: 30.579875, lng: 114.291575, walkM: 97, minutes: 1, path: null },
        { brand: '三福', name: '三福时尚(步行街2店)', address: '江汉路步行街28号', lat: 30.578081, lng: 114.295071, walkM: 391, minutes: 5, path: null },
        { brand: '三福', name: '三福SANFU(武汉中山大道一店)', address: '中山大道497号(江汉路地铁站附近)', lat: 30.578001, lng: 114.289396, walkM: 412, minutes: 5, path: null }
      ]
    },
    {
      id: 'wh-2', name: '新荣', category: '地铁站',
      lat: 30.657595, lng: 114.332763, address: '1号线;21号线/阳逻线',
      intro: '', malls: [],
      metro: { line: '', station: '新荣', exit: '', walkM: 0 },
      brands: [
        { brand: '九木杂物社', name: '九木杂物社(武汉龙湖新荣天街店)', address: '后湖街道后湖大道355号武汉新荣天街', lat: 30.658925, lng: 114.332575, walkM: 186, minutes: 2, path: null },
        { brand: '三福', name: '三福百货(武汉龙湖新荣天街店)', address: '后湖大道355号武汉新荣天街2层', lat: 30.657744, lng: 114.33118, walkM: 190, minutes: 3, path: null },
        { brand: 'KKV', name: 'KKV(武汉新荣天街店)', address: '后湖街道后湖大道355号武汉新荣天街A-1F-24', lat: 30.657957, lng: 114.330762, walkM: 244, minutes: 3, path: null }
      ]
    },
    {
      id: 'wh-3', name: '街道口', category: '地铁站',
      lat: 30.526597, lng: 114.353503, address: '2号线;8号线',
      intro: '', malls: [],
      metro: { line: '', station: '街道口', exit: '', walkM: 0 },
      brands: [
        { brand: '九木杂物社', name: '九木杂物社(武汉银泰创意城店)', address: '珞喻路35号银泰创意城F2层', lat: 30.526425, lng: 114.356025, walkM: 303, minutes: 4, path: null },
        { brand: '三福', name: '三福时尚(银泰创意城店)', address: '珞喻路35号银泰创意城3层3016号', lat: 30.526256, lng: 114.356974, walkM: 418, minutes: 6, path: null },
        { brand: 'KKV', name: 'KKV(武汉群光广场主力店)', address: '珞喻路6号群光广场二馆2层', lat: 30.525107, lng: 114.356716, walkM: 437, minutes: 6, path: null }
      ]
    },
    {
      id: 'wh-4', name: '徐东', category: '地铁站',
      lat: 30.58842, lng: 114.345634, address: '8号线',
      intro: '', malls: [],
      metro: { line: '', station: '徐东', exit: '', walkM: 0 },
      brands: [
        { brand: '三福', name: '三福时尚(中商世界里·销品茂店)', address: '徐东大街18号中商世界里·销品茂F3层', lat: 30.588153, lng: 114.343116, walkM: 304, minutes: 4, path: null },
        { brand: '九木杂物社', name: '九木杂物社(武汉亲橙万象汇店)', address: '徐东大街66号武汉亲橙万象汇二楼', lat: 30.589828, lng: 114.342122, walkM: 464, minutes: 6, path: null },
        { brand: 'KKV', name: 'KKV(武汉亲橙万象汇店)', address: '徐东大街66号武汉亲橙万象汇F1层', lat: 30.589982, lng: 114.341815, walkM: 506, minutes: 7, path: null }
      ]
    },
    {
      id: 'wh-5', name: '竹叶海', category: '地铁站',
      lat: 30.615064, lng: 114.163868, address: '1号线',
      intro: '', malls: [],
      metro: { line: '', station: '竹叶海', exit: '', walkM: 0 },
      brands: [
        { brand: '三福', name: '三福时尚(武汉荟聚店)', address: '武汉荟聚中心3层A01(轻轨1号线竹叶海站通往荟聚中心入口处)商场6号门', lat: 30.616678, lng: 114.165834, walkM: 325, minutes: 4, path: null },
        { brand: 'KKV', name: 'KKV(武汉荟聚店)', address: '易家街道长宜路1号武汉荟聚中心2楼02A01号', lat: 30.616938, lng: 114.165684, walkM: 339, minutes: 5, path: null },
        { brand: '三福', name: '三福', address: '园博大道1号武汉荟聚L1层', lat: 30.618375, lng: 114.167675, walkM: 647, minutes: 9, path: null }
      ]
    },
    {
      id: 'wh-6', name: '珞雄路', category: '地铁站',
      lat: 30.50688, lng: 114.404846, address: '2号线',
      intro: '', malls: [],
      metro: { line: '', station: '珞雄路', exit: '', walkM: 0 },
      brands: [
        { brand: '九木杂物社', name: '九木杂物社(武汉光谷世界城店)', address: '珞喻路766号世界城广场B1层(珞雄路地铁站出入口旁)', lat: 30.506285, lng: 114.405451, walkM: 110, minutes: 1, path: null },
        { brand: 'KKV', name: 'KKV(武汉光谷悦心汇主力店)', address: '珞喻路726号世界城光谷步行街-负一层悦心汇KKV店', lat: 30.505967, lng: 114.403736, walkM: 184, minutes: 2, path: null }
      ]
    },
    {
      id: 'wh-7', name: '光霞', category: '地铁站',
      lat: 30.478528, lng: 114.293047, address: '12号线;5号线',
      intro: '', malls: [],
      metro: { line: '', station: '光霞', exit: '', walkM: 0 },
      brands: [
        { brand: '三福', name: 'SANFU百货', address: '张家湾街道龙湖天街A馆2楼A-37号', lat: 30.477582, lng: 114.291286, walkM: 249, minutes: 3, path: null },
        { brand: 'KKV', name: 'KKV(武汉龙湖白沙天街店)', address: '张家湾街道白沙三路48号龙湖武汉白沙天街A馆1层', lat: 30.476313, lng: 114.292476, walkM: 315, minutes: 4, path: null }
      ]
    },
    {
      id: 'wh-8', name: '徐家棚', category: '地铁站',
      lat: 30.588494, lng: 114.332095, address: '5号线;7号线;8号线',
      intro: '', malls: [],
      metro: { line: '', station: '徐家棚', exit: '', walkM: 0 },
      brands: [
        { brand: '九木杂物社', name: '九木杂物社(武汉龙湖滨江天街店)', address: '和平大道659号武汉滨江天街B1层', lat: 30.590325, lng: 114.331875, walkM: 256, minutes: 3, path: null },
        { brand: 'KKV', name: 'KKV(武汉滨江龙湖天街主力店)', address: '徐家棚街道和平大道659号龙湖武汉滨江天街B1层05、06、07、08号商铺', lat: 30.590802, lng: 114.332721, walkM: 329, minutes: 4, path: null }
      ]
    },
    {
      id: 'wh-9', name: '和平公园', category: '地铁站',
      lat: 30.631463, lng: 114.386836, address: '5号线',
      intro: '', malls: [],
      metro: { line: '', station: '和平公园', exit: '', walkM: 0 },
      brands: [
        { brand: '三福', name: '三福时尚(武汉青山印象城店)', address: '和平大道1278号武汉青山印象城F2层', lat: 30.631977, lng: 114.389011, walkM: 270, minutes: 4, path: null },
        { brand: '九木杂物社', name: '九木杂物社(武汉青山印象城店)', address: '和平大道1278号武汉青山印象城B1层', lat: 30.631938, lng: 114.390137, walkM: 400, minutes: 5, path: null }
      ]
    },
    {
      id: 'wh-10', name: '仁和路', category: '地铁站',
      lat: 30.605179, lng: 114.38909, address: '4号线',
      intro: '', malls: [],
      metro: { line: '', station: '仁和路', exit: '', walkM: 0 },
      brands: [
        { brand: '三福', name: '三福时尚(金地广场店)', address: '团结大道1335号金地广场F2层', lat: 30.603975, lng: 114.384375, walkM: 588, minutes: 8, path: null },
        { brand: '九木杂物社', name: '九木杂物社(武汉金地广场购物中心店)', address: '和平街道团结大道1335号金地广场一楼L1019号商铺', lat: 30.603275, lng: 114.383375, walkM: 733, minutes: 10, path: null }
      ]
    },
    {
      id: 'wh-11', name: '金银潭', category: '地铁站',
      lat: 30.650412, lng: 114.242807, address: '2号线',
      intro: '', malls: [],
      metro: { line: '', station: '金银潭', exit: '', walkM: 0 },
      brands: [
        { brand: 'KKV', name: 'KKV(东西湖永旺梦乐城主力)', address: '金银潭大道1号永旺梦乐城(武汉金银潭店)1F层(A2门附近)', lat: 30.650574, lng: 114.236931, walkM: 703, minutes: 9, path: null },
        { brand: '三福', name: '三福时尚', address: '金银潭大道18号', lat: 30.650469, lng: 114.236166, walkM: 794, minutes: 11, path: null }
      ]
    },
    {
      id: 'wh-12', name: '三眼桥', category: '地铁站',
      lat: 30.610324, lng: 114.275743, address: '6号线',
      intro: '', malls: [],
      metro: { line: '', station: '三眼桥', exit: '', walkM: 0 },
      brands: [
        { brand: 'KKV', name: 'KKV(武汉菱角湖万达广场主力店)', address: '唐家墩5号武汉菱角湖万达广场A区栋二楼综合楼-2FAB', lat: 30.60997, lng: 114.268556, walkM: 861, minutes: 11, path: null },
        { brand: '三福', name: 'SANFU(万达广场武汉菱角湖店)', address: '唐家墩路5号万达广场(武汉菱角湖店)2F层', lat: 30.610256, lng: 114.268419, walkM: 876, minutes: 12, path: null }
      ]
    },
    {
      id: 'wh-13', name: '佛祖岭', category: '地铁站',
      lat: 30.438671, lng: 114.439777, address: '2号线',
      intro: '', malls: [],
      metro: { line: '', station: '佛祖岭', exit: '', walkM: 0 },
      brands: [
        { brand: '九木杂物社', name: '九木杂物社(武汉伟星星悦广场店)', address: '流芳路84号伟星光谷星悦广场', lat: 30.437775, lng: 114.449125, walkM: 1127, minutes: 15, path: null },
        { brand: 'KKV', name: 'KKV(武汉伟星光谷星悦广场主力店)', address: '伟星光谷星悦广场1层02', lat: 30.438275, lng: 114.450075, walkM: 1235, minutes: 16, path: null }
      ]
    },
    {
      id: 'wh-14', name: '江城大道', category: '地铁站',
      lat: 30.496388, lng: 114.202216, address: '6号线',
      intro: '', malls: [],
      metro: { line: '', station: '江城大道', exit: '', walkM: 0 },
      brands: [
        { brand: '三福', name: 'SANFU三福(永旺梦乐城武汉经开店A馆店)', address: '武汉经济技术开发区江城大道408号永旺梦乐城A馆3F层', lat: 30.50433, lng: 114.205402, walkM: 1168, minutes: 16, path: null },
        { brand: '九木杂物社', name: '九木杂物社(武汉杉杉奥特莱斯店)', address: '青枫路88号武汉杉杉奥特莱斯广场F1层', lat: 30.491525, lng: 114.213325, walkM: 1492, minutes: 20, path: null }
      ]
    },
    {
      id: 'wh-15', name: '范湖', category: '地铁站',
      lat: 30.607701, lng: 114.261118, address: '2号线;3号线',
      intro: '', malls: [],
      metro: { line: '', station: '范湖', exit: '', walkM: 0 },
      brands: [
        { brand: '九木杂物社', name: '九木杂物社(武汉龙湖江宸天街店)(暂停营业)', address: '航测村青年路与马场角小路交汇处的武汉江宸天街A-B1-22b号房屋', lat: 30.606684, lng: 114.260968, walkM: 142, minutes: 2, path: null }
      ]
    },
    {
      id: 'wh-16', name: '头道街', category: '地铁站',
      lat: 30.617818, lng: 114.313923, address: '1号线',
      intro: '', malls: [],
      metro: { line: '', station: '头道街', exit: '', walkM: 0 },
      brands: [
        { brand: '九木杂物社', name: '九木杂物社(武汉天地壹方北馆店)', address: '永和路8号武汉新天地北馆F1层', lat: 30.616454, lng: 114.314177, walkM: 192, minutes: 3, path: null }
      ]
    },
    {
      id: 'wh-17', name: '楚河汉街', category: '地铁站',
      lat: 30.553848, lng: 114.341415, address: '4号线',
      intro: '', malls: [],
      metro: { line: '', station: '楚河汉街', exit: '', walkM: 0 },
      brands: [
        { brand: '九木杂物社', name: '九木杂物社(武汉凯德18广场店)', address: '水果湖街街道中北路88号凯德1818商场负一楼', lat: 30.553102, lng: 114.339977, walkM: 201, minutes: 3, path: null }
      ]
    },
    {
      id: 'wh-18', name: '中南路', category: '地铁站',
      lat: 30.537528, lng: 114.332959, address: '2号线;4号线',
      intro: '', malls: [],
      metro: { line: '', station: '中南路', exit: '', walkM: 0 },
      brands: [
        { brand: '九木杂物社', name: '九木杂物社(武汉中商广场店)', address: '中南路9号中商广场F1层(4号门附近)', lat: 30.53663, lng: 114.331582, walkM: 207, minutes: 3, path: null }
      ]
    },
    {
      id: 'wh-19', name: '武胜路', category: '地铁站',
      lat: 30.569459, lng: 114.268958, address: '6号线',
      intro: '', malls: [],
      metro: { line: '', station: '武胜路', exit: '', walkM: 0 },
      brands: [
        { brand: 'KKV', name: 'KKV(武汉武胜凯德广场主力店)', address: '中山大道238号凯德广场(武胜路店)B1层(B门进入直行30m,扶梯下到B1可见)', lat: 30.568552, lng: 114.267297, walkM: 235, minutes: 3, path: null }
      ]
    },
    {
      id: 'wh-20', name: '体育中心', category: '地铁站',
      lat: 30.506039, lng: 114.170981, address: '3号线',
      intro: '', malls: [],
      metro: { line: '', station: '体育中心', exit: '', walkM: 0 },
      brands: [
        { brand: '三福', name: '三福时尚(万达广场店)', address: '沌阳街道武汉市经济技术开发区东风大道111号万达广场3楼3020号', lat: 30.506649, lng: 114.173579, walkM: 322, minutes: 4, path: null }
      ]
    },
    {
      id: 'wh-21', name: '王家湾', category: '地铁站',
      lat: 30.562121, lng: 114.210348, address: '3号线;4号线',
      intro: '', malls: [],
      metro: { line: '', station: '王家湾', exit: '', walkM: 0 },
      brands: [
        { brand: '三福', name: '三福百货(赏新园店)', address: '龙阳三路6号赏新园(王家湾地铁站附近)', lat: 30.560339, lng: 114.208594, walkM: 325, minutes: 4, path: null }
      ]
    },
    {
      id: 'wh-22', name: '黄浦路', category: '地铁站',
      lat: 30.608404, lng: 114.308156, address: '1号线;8号线',
      intro: '', malls: [],
      metro: { line: '', station: '黄浦路', exit: '', walkM: 0 },
      brands: [
        { brand: '九木杂物社', name: '九木杂物社(武汉壹方购物中心店)', address: '京汉大道1398号武汉天地壹方南馆L3层', lat: 30.610182, lng: 114.310174, walkM: 345, minutes: 5, path: null }
      ]
    },
    {
      id: 'wh-23', name: '公正路', category: '地铁站',
      lat: 30.556218, lng: 114.337083, address: '12号线',
      intro: '', malls: [],
      metro: { line: '', station: '公正路', exit: '', walkM: 0 },
      brands: [
        { brand: '三福', name: '三福时尚(武汉楚河汉街店)', address: '中北路楚河汉街J4-1号三福时尚', lat: 30.558933, lng: 114.336664, walkM: 381, minutes: 5, path: null }
      ]
    },
    {
      id: 'wh-24', name: '光谷广场', category: '地铁站',
      lat: 30.506016, lng: 114.398936, address: '11号线;2号线',
      intro: '', malls: [],
      metro: { line: '', station: '光谷广场', exit: '', walkM: 0 },
      brands: [
        { brand: '三福', name: '三福时尚(光谷步行街4店)', address: '珞喻路766号光谷世界城F3层', lat: 30.505075, lng: 114.402075, walkM: 398, minutes: 5, path: null }
      ]
    },
    {
      id: 'wh-25', name: '六渡桥', category: '地铁站',
      lat: 30.574991, lng: 114.28427, address: '6号线',
      intro: '', malls: [],
      metro: { line: '', station: '六渡桥', exit: '', walkM: 0 },
      brands: [
        { brand: 'KKV', name: 'KKV(楚宝天地)(暂停营业)', address: '前进四路与中山大道交叉口西北60米楚宝天地S101、S201号商铺', lat: 30.576759, lng: 114.287084, walkM: 417, minutes: 6, path: null }
      ]
    },
    {
      id: 'wh-26', name: '古田二路', category: '地铁站',
      lat: 30.597536, lng: 114.196667, address: '1号线',
      intro: '', malls: [],
      metro: { line: '', station: '古田二路', exit: '', walkM: 0 },
      brands: [
        { brand: 'KKV', name: 'KKV(西城凯德广场店)', address: '解放大道18号凯德广场西城L1 层k01号凯德广场', lat: 30.59664, lng: 114.193317, walkM: 420, minutes: 6, path: null }
      ]
    },
    {
      id: 'wh-27', name: '三角路', category: '地铁站',
      lat: 30.58134, lng: 114.325308, address: '5号线',
      intro: '', malls: [],
      metro: { line: '', station: '三角路', exit: '', walkM: 0 },
      brands: [
        { brand: '九木杂物社', name: '九木杂物社(武汉武昌万象城)', address: '和平大道619号(三角路地铁站C口旁)武汉武昌万象城B1层', lat: 30.584413, lng: 114.326079, walkM: 437, minutes: 6, path: null }
      ]
    },
    {
      id: 'wh-28', name: '利济北路', category: '地铁站',
      lat: 30.577433, lng: 114.270119, address: '1号线',
      intro: '', malls: [],
      metro: { line: '', station: '利济北路', exit: '', walkM: 0 },
      brands: [
        { brand: '九木杂物社', name: '杂物社(武汉恒隆广场东区店)', address: '京汉大道武汉恒隆广场负B132', lat: 30.577641, lng: 114.273887, walkM: 452, minutes: 6, path: null }
      ]
    },
    {
      id: 'wh-29', name: '金银湖公园', category: '地铁站',
      lat: 30.636899, lng: 114.180894, address: '6号线',
      intro: '', malls: [],
      metro: { line: '', station: '金银湖公园', exit: '', walkM: 0 },
      brands: [
        { brand: '三福', name: '三福时尚(武汉金银湖万达广场店)', address: '金山大道1239号万达广场武汉金银湖店F2层', lat: 30.63771, lng: 114.177222, walkM: 453, minutes: 6, path: null }
      ]
    },
    {
      id: 'wh-30', name: '五里墩', category: '地铁站',
      lat: 30.553977, lng: 114.241105, address: '4号线',
      intro: '', malls: [],
      metro: { line: '', station: '五里墩', exit: '', walkM: 0 },
      brands: [
        { brand: '九木杂物社', name: '九木杂物社(武汉万科未来中心店)', address: '汉阳大道408号万科未来中心VFCL2层', lat: 30.553714, lng: 114.244933, walkM: 460, minutes: 6, path: null }
      ]
    },
    {
      id: 'wh-31', name: '循礼门', category: '地铁站',
      lat: 30.585234, lng: 114.285992, address: '1号线;2号线',
      intro: '', malls: [],
      metro: { line: '', station: '循礼门', exit: '', walkM: 0 },
      brands: [
        { brand: '三福', name: '三福时尚(江汉路步行街1店)', address: '江汉路155号(循礼门地铁站附近)', lat: 30.582665, lng: 114.288796, walkM: 490, minutes: 7, path: null }
      ]
    },
    {
      id: 'wh-32', name: '关山大道', category: '地铁站',
      lat: 30.497038, lng: 114.413429, address: '11号线',
      intro: '', malls: [],
      metro: { line: '', station: '关山大道', exit: '', walkM: 0 },
      brands: [
        { brand: '九木杂物社', name: '九木杂物社(武汉光谷K11店)', address: '关山大道355号武汉光谷K11-2FL211铺位', lat: 30.493425, lng: 114.412825, walkM: 507, minutes: 7, path: null }
      ]
    },
    {
      id: 'wh-33', name: '光谷五路', category: '地铁站',
      lat: 30.485101, lng: 114.502876, address: '11号线;19号线',
      intro: '', malls: [],
      metro: { line: '', station: '光谷五路', exit: '', walkM: 0 },
      brands: [
        { brand: 'KKV', name: 'KKV(武汉大悦城主力店)', address: '高新大道718号武汉大悦城L2层', lat: 30.488702, lng: 114.499191, walkM: 667, minutes: 9, path: null }
      ]
    },
    {
      id: 'wh-34', name: '取水楼', category: '地铁站',
      lat: 30.597634, lng: 114.274655, address: '7号线',
      intro: '', malls: [],
      metro: { line: '', station: '取水楼', exit: '', walkM: 0 },
      brands: [
        { brand: '九木杂物社', name: '九木杂物社(武汉万象城店)', address: '建设大道668号武汉万象城L6层', lat: 30.598998, lng: 114.280207, walkM: 691, minutes: 9, path: null }
      ]
    },
    {
      id: 'wh-35', name: '光谷四路', category: '地铁站',
      lat: 30.489155, lng: 114.492018, address: '11号线',
      intro: '', malls: [],
      metro: { line: '', station: '光谷四路', exit: '', walkM: 0 },
      brands: [
        { brand: '九木杂物社', name: '九木杂物社(武汉大悦城店)', address: '高新大道718号武汉大悦城B1层', lat: 30.487985, lng: 114.497649, walkM: 694, minutes: 9, path: null }
      ]
    },
    {
      id: 'wh-36', name: '竹叶山', category: '地铁站',
      lat: 30.625318, lng: 114.287104, address: '(在建)10号线新港线西延线;8号线',
      intro: '', malls: [],
      metro: { line: '', station: '竹叶山', exit: '', walkM: 0 },
      brands: [
        { brand: 'KKV', name: 'KKV(武汉金桥永旺梦乐城主力店)', address: '金桥大道15号永旺梦乐城(武汉金桥店)1F层', lat: 30.629924, lng: 114.283875, walkM: 748, minutes: 10, path: null }
      ]
    },
    {
      id: 'wh-37', name: '富安街', category: '地铁站',
      lat: 30.499634, lng: 114.320406, address: '12号线',
      intro: '', malls: [],
      metro: { line: '', station: '富安街', exit: '', walkM: 0 },
      brands: [
        { brand: '三福', name: '三福时尚(武汉维佳·佰港城店)', address: '丁字桥南路525号维佳·佰港城F1层', lat: 30.503247, lng: 114.326287, walkM: 865, minutes: 12, path: null }
      ]
    },
    {
      id: 'wh-38', name: '石桥', category: '地铁站',
      lat: 30.629861, lng: 114.264413, address: '12号线;6号线',
      intro: '', malls: [],
      metro: { line: '', station: '石桥', exit: '', walkM: 0 },
      brands: [
        { brand: '九木杂物社', name: '九木杂物社(武汉新唐万芊荟店)', address: '常青一路191号新唐万芊荟', lat: 30.623651, lng: 114.262753, walkM: 886, minutes: 12, path: null }
      ]
    },
    {
      id: 'wh-39', name: '纸坊大街', category: '地铁站',
      lat: 30.344775, lng: 114.324577, address: '7号线',
      intro: '', malls: [],
      metro: { line: '', station: '纸坊大街', exit: '', walkM: 0 },
      brands: [
        { brand: '三福', name: '三福时尚(江夏休闲佰惠购物广场店)', address: '铜锣湾休闲佰惠江夏广场4层', lat: 30.347842, lng: 114.315427, walkM: 1177, minutes: 16, path: null }
      ]
    },
    {
      id: 'wh-40', name: '江夏客厅', category: '地铁站',
      lat: 30.389156, lng: 114.321746, address: '7号线',
      intro: '', malls: [],
      metro: { line: '', station: '江夏客厅', exit: '', walkM: 0 },
      brands: [
        { brand: 'KKV', name: 'KKV(武汉江夏永旺梦乐城店)', address: '文化大道199号永旺梦乐城1楼KKV店(7号门)', lat: 30.396654, lng: 114.315166, walkM: 1307, minutes: 17, path: null }
      ]
    },
    {
      id: 'wh-41', name: '四新南路', category: '地铁站',
      lat: 30.512824, lng: 114.215734, address: '12号线',
      intro: '', malls: [],
      metro: { line: '', station: '四新南路', exit: '', walkM: 0 },
      brands: [
        { brand: 'KKV', name: 'KKV(武汉经开永旺梦乐城主力店)', address: '经开永旺梦乐城A馆北广场2层A253b', lat: 30.506309, lng: 114.207156, walkM: 1369, minutes: 18, path: null }
      ]
    }
  ]
};
