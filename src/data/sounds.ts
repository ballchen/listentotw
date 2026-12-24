import type { LonLat } from './geo'

export type Side = 'left' | 'right'

export interface Chapter {
  lines: string[]
  panel: Side
  alt: string
}

export interface Sound {
  id: number
  slug: string
  name: string
  place: string
  site: LonLat
  labelSide: Side
  belongsTo: string
  duration: number
  /** Turns of the groove; must divide LINES so each turn holds whole strands. */
  turns: number
  ground: string
  ink: string
  accent: string
  pin: string
  opening: string[]
  chapters: [Chapter, Chapter, Chapter]
}

export const SOUNDS: Sound[] = [
  {
    id: 1,
    slug: 'letterpress',
    name: '活字印刷',
    place: '雲林北港',
    site: [120.3, 23.575],
    labelSide: 'left',
    belongsTo: '文化',
    duration: 25.84,
    turns: 16,
    ground: '#3d4650',
    ink: '#eef1f2',
    accent: '#e3ab6b',
    pin: '#ecd0a4',
    opening: ['「喀拉喀拉」的齒輪傳動聲', '是活字印刷時的響聲', '曾經作為號角聲 帶動著文化前進'],
    chapters: [
      {
        panel: 'right',
        alt: '佔滿整面牆的鉛字架，像一幅巨型字畫',
        lines: ['進入老舊的倉庫', '映入眼簾的是一幅巨型的「字畫」', '老師傅迅速找到我們所說的字', '驚嘆之餘看到在溝槽中零落的字', '意味著這些聲音或許已被時代遺忘'],
      },
      {
        panel: 'left',
        alt: '白髮老師傅伸手在鉛字架上找字',
        lines: ['在沒有電腦的年代', '印刷不是件人人可以做的事', '專業的印刷店裡有兩三具活字印刷機', '不停地反覆印製表格、帖子', '光是聲音就很熱鬧了'],
      },
      {
        panel: 'right',
        alt: '倉庫裡的老活字印刷機，滾筒上還有一張黃色印件',
        lines: ['規律的齒輪轉動聲 跟不上時代的齒輪速度', '剩下的只有零零散散的鉛塊', '這些聲音沉睡在北港的某間舊倉庫裡', '過不久可能就再也聽不到了'],
      },
    ],
  },
  {
    id: 2,
    slug: 'blacksmith',
    name: '打鐵街',
    place: '台北大同',
    site: [121.511, 25.056],
    labelSide: 'left',
    belongsTo: '工藝',
    duration: 40.68,
    turns: 24,
    ground: '#5a1f12',
    ink: '#ffd9bd',
    accent: '#ff7430',
    pin: '#ff8a4c',
    opening: ['規律的金屬敲擊聲', '陳日新老先生 阿龍打鐵舖', '興城街現存唯一真正的「打鐵」店鋪'],
    chapters: [
      {
        panel: 'left',
        alt: '釘在木柱上的藍色搪瓷門牌：建成區興城街 2 號',
        lines: ['尾隨著固定頻率的聲聲震響', '找到了這最傳統的打鐵舖', '只一名身形消瘦的老先生', '重複著同樣卻又有些微差距的動作', '只為在一次次微調讓鑽頭更完美'],
      },
      {
        panel: 'right',
        alt: '戴帽子的打鐵師傅把鋼條排進火爐',
        lines: ['打鐵是大量體力流失的工作', '待在高溫的火爐旁，長期吸進燒後的廢氣', '讓打鐵師傅經常有肺病，而腰部也不堪重負', '在今日更是無人承接此類苦勞'],
      },
      {
        panel: 'left',
        alt: '堆成小山的鋼製鑽頭',
        lines: ['在一聲聲鋼與鐵相互敲擊的脆響', '彷彿聽到了師父鏗鏘不屈的堅持', '卻同時也聽到了無奈的嘆息聲'],
      },
    ],
  },
  {
    id: 3,
    slug: 'firecrackers',
    name: '後壁呎炮',
    place: '台南後壁',
    site: [120.39, 23.37],
    labelSide: 'left',
    belongsTo: '民間',
    duration: 38.89,
    turns: 24,
    ground: '#b9151c',
    ink: '#fff0e4',
    accent: '#ffc46b',
    pin: '#ff6a6a',
    opening: ['轟隆隆的炮竹響徹雲霄', '這是廟會不可或缺的呎炮習俗', '炮聲、火光、灰煙', '呎炮承載著信徒的記憶'],
    chapters: [
      {
        panel: 'right',
        alt: '往後壁與上茄苳的綠色路牌',
        lines: ['把長長一串紅鞭炮平躺', '橫亙在馬路間、神轎下', '在人群中倏地炸開', '聲響劃過天際、留下深深印記'],
      },
      {
        panel: 'left',
        alt: '一串串紅色鞭炮鋪滿馬路',
        lines: ['廟會是台灣庶民文化中最重要的一環', '傳統的嗩吶、南北管樂器演奏出獨特的弦律', '道教文化中的神祇與習俗', '是台灣最豐富多元的文化盛宴'],
      },
      {
        panel: 'right',
        alt: '穿紅衣的信徒走過滿地炮屑的林蔭路',
        lines: ['呎炮常綿延數里', '伴隨眾信徒的步伐', '隱含著消災、迎神的意義'],
      },
    ],
  },
  {
    id: 4,
    slug: 'clocks',
    name: '老爺鐘店',
    place: '台南後壁',
    site: [120.34, 23.35],
    labelSide: 'left',
    belongsTo: '時間',
    duration: 41.12,
    turns: 24,
    ground: '#eeb6b8',
    ink: '#43150f',
    accent: '#a3251d',
    pin: '#ffc3cb',
    opening: ['此起彼落的鐘聲', '構成美妙的交響曲', '每天都在台南後壁'],
    chapters: [
      {
        panel: 'right',
        alt: '牆上並排的四座老式擺鐘',
        lines: ['一間乍看不甚起眼的鐘表行', '牆上掛滿早期的鐘擺掛鐘', '每到整點，隨著第一聲鐘響', '就可以聽到機械敲打銅條的協奏曲'],
      },
      {
        panel: 'left',
        alt: '老闆殷瑞祥坐在滿牆古鐘前笑著',
        lines: ['日據時代的台灣壁鐘', '逾三百年歷史的英、法古鐘', '這裡有著各式各樣的鐘', '這些全都是老闆殷瑞祥的寶貝'],
      },
      {
        panel: 'right',
        alt: '鐘表行店內，玻璃櫃與落地鐘',
        lines: ['高齡八十六歲的殷瑞祥開店已超過六十年', '十五歲開始學習鐘表技術', '紮實的訓練讓他修復鐘表的手藝，聞名全台'],
      },
    ],
  },
  {
    id: 5,
    slug: 'beach-seine',
    name: '外澳牽罟',
    place: '宜蘭外澳',
    site: [121.842, 24.874],
    labelSide: 'right',
    belongsTo: '漁村',
    duration: 15.84,
    turns: 8,
    ground: '#93abb8',
    ink: '#10242f',
    accent: '#9c1420',
    pin: '#a9e3ea',
    opening: ['滄海一聲海螺響', '村內的罟仔腳們魚貫而出', '赤腳踏浪 吆喝著 期待豐收'],
    chapters: [
      {
        panel: 'right',
        alt: '漁人站在浪裡拉著紅色漁網',
        lines: ['牽罟以風平浪靜的三月到十月間為主', '於漲潮時用漁筏將漁網帶到海中投放', '退潮時魚群陷落於網內', '在牽罟捕魚的日子', '各罟槽的負責人會到漁場等候', '等魚群出現時 就立刻吹「罟螺」', '招集罟仔腳來牽罟捕魚'],
      },
      {
        panel: 'right',
        alt: '沙灘上一大群人合力拖網',
        lines: ['作業時，由幾人乘罟仔船載罟網出海環繞半圈', '順序下網後 船再開回岸邊', '由一人入水牽網繩的另一端上岸後', '「罟腳」們排成兩排合力拖拉網繩的二端'],
      },
      {
        panel: 'left',
        alt: '灰色海面上獨自收網的人，遠方是龜山島',
        lines: ['「牽罟」是先人篳路藍縷與自然共存的回憶', '現在當我們聽著響徹海岸的螺聲', '似乎已經不見罟腳們為生活出門捕魚去的景象', '或許只是哪個遊客剛好吹出了聲響'],
      },
    ],
  },
  {
    id: 6,
    slug: 'rice-dumpling',
    name: '燒肉粽',
    place: '宜蘭',
    site: [121.753, 24.757],
    labelSide: 'right',
    belongsTo: '童年',
    duration: 15.61,
    turns: 8,
    ground: '#173d33',
    ink: '#ffe6b8',
    accent: '#ff9d42',
    pin: '#ffb655',
    opening: ['小時候每到放學傍晚', '「燒～肉粽～～」', '中氣十足的召喚聲總隨著香氣傳遍大街小巷'],
    chapters: [
      {
        panel: 'right',
        alt: '夜裡載著肉粽鐵箱的機車，一旁有人在拍攝',
        lines: ['載著熱騰騰肉粽的小機車', '後面總跟著一群興奮的孩童', '那是一種簡單知足的快樂'],
      },
      {
        panel: 'left',
        alt: '賣肉粽的阿伯騎著紅白機車停在路邊',
        lines: ['賣肉粽的阿伯打開熱騰騰的蒸籠', '眾人的期待化為笑靨', '蒸氣由籠內竄出', '讓肉粽多了點神祕美'],
      },
      {
        panel: 'right',
        alt: '寫著紅色「肉粽」大字的鐵箱',
        lines: ['終於香氣散去', '大夥捧著肉粽、手舞足蹈', '口齒留香之時', '總在盼望下一次「燒～肉粽～～」的叫賣聲'],
      },
    ],
  },
  {
    id: 7,
    slug: 'flour-tea',
    name: '老街麵茶',
    place: '宜蘭',
    site: [121.76, 24.69],
    labelSide: 'right',
    belongsTo: '味覺',
    duration: 38.01,
    turns: 24,
    ground: '#cf9450',
    ink: '#2c1605',
    accent: '#fff3da',
    pin: '#f0c07c',
    opening: ['「逼─逼─逼─」熟悉的汽笛聲在清晨響起', '這是比公雞還早起的麵茶攤汽笛', '好似燒開水的熱水壺', '麵茶攤的聲響總能穿越鄰里'],
    chapters: [
      {
        panel: 'right',
        alt: '老闆高舉大水壺沖熱水',
        lines: ['老闆熟練地抓起麵茶粉', '撒上芝麻、佐上麻醬與花椒', '倒入滾燙熱水', '剎那間煙霧瀰漫、香味撲鼻'],
      },
      {
        panel: 'left',
        alt: '老闆在攤車前繫緊熱水桶上的紅布條',
        lines: ['端著一碗糊糊香香的麵茶', '遠方的天空泛起魚肚白', '熱氣逼走陣陣寒意', '讓人肚子和心都暖暖的'],
      },
      {
        panel: 'right',
        alt: '一碗正在攪拌的麵茶',
        lines: ['麵茶一定要用最滾燙的熱水沖泡', '因此熱水壺的溫度總是很高', '也讓汽笛聲綿延不斷'],
      },
    ],
  },
  {
    id: 8,
    slug: 'sugar-train',
    name: '五分車',
    place: '雲林虎尾',
    site: [120.432, 23.708],
    labelSide: 'left',
    belongsTo: '阡陌',
    duration: 71.88,
    turns: 32,
    ground: '#f2a51c',
    ink: '#23180a',
    accent: '#b0201a',
    pin: '#ffc72e',
    opening: ['五分車是台糖運送蔗糖的小火車', '軌距僅有一般鐵路的一半而得名', '五分車走過台灣南部田野', '伴隨著蔗田、稻田與香蕉樹'],
    chapters: [
      {
        panel: 'left',
        alt: '蔗田旁的窄軌鐵路與轉轍器標誌',
        lines: ['雲林的虎尾糖廠', '留存著全台僅存仍在使用的五分車', '獨特的車體設計、運行聲與鳴笛', '是屬於所有糖廠人的回憶'],
      },
      {
        panel: 'right',
        alt: '揚起塵土的橘黃色五分車車頭',
        lines: ['從日治時代至今', '五分車的軌道彎彎長長', '在台灣的土地上留下甜甜的一條線'],
      },
      {
        panel: 'left',
        alt: '一長列載滿甘蔗的車廂',
        lines: ['走在鐵路上、揹著一把木吉他', '火車是許多人的青春記憶', '而五分車更是台灣特有糖廠文化的遺跡', '在長長的軌道上慢慢運行'],
      },
    ],
  },
  {
    id: 9,
    slug: 'fish-market',
    name: '魚市場',
    place: '基隆',
    site: [121.743, 25.129],
    labelSide: 'right',
    belongsTo: '糶手',
    duration: 42.6,
    turns: 24,
    ground: '#0b4552',
    ink: '#eafaf4',
    accent: '#ffd057',
    pin: '#6fe6c8',
    opening: ['「魚仔八十八十八十、百五百五百五⋯⋯」', '黎明時分 叫賣聲像是一齣脫口秀', '在漁港旁的市場 激烈的上演著'],
    chapters: [
      {
        panel: 'left',
        alt: '凌晨燈火通明、擠滿人的魚市場',
        lines: ['作為買家和賣家間的仲介', '「糶（ㄊㄧㄠˋ）手」', '往往是老闆是否能獲利、顧客是否能划算的主因', '須掌握漁貨的重量及品質，天氣、節日、漁獲量等各種因素', '即便是現在，也僅止於磅秤的使用來避免爭端'],
      },
      {
        panel: 'right',
        alt: '糶手提著秤，秤著一條紅色大魚',
        lines: ['深夜的叫賣、加上手提至少三十台斤以上漁貨', '糶手工作之吃力可想而知', '聲音之餘，糶手的手勢、記帳員使用的傳統代碼', '更是隱藏著漁市這個環境吸引人的地方'],
      },
      {
        panel: 'left',
        alt: '攤位上一籃籃漁獲，穿雨衣的人走過濕地板',
        lines: ['傳統的漁市場穿梭著討海人的身影', '更寫下台灣奮鬥不懈的精神', '與基隆海岸最美麗的風景'],
      },
    ],
  },
  {
    id: 10,
    slug: 'puffed-rice',
    name: '爆米香',
    place: '台北城南',
    site: [121.525, 25.015],
    labelSide: 'left',
    belongsTo: '巷口',
    duration: 24.25,
    turns: 16,
    ground: '#f3dbe4',
    ink: '#4d1236',
    accent: '#c22a72',
    pin: '#ffffff',
    opening: ['走訪台北城南常聽到一聲嚇人的巨響', '這是爆米香的獨特聲音', '「砰！」氣爆聲過後', '空氣中便瀰漫濃濃的米香'],
    chapters: [
      {
        panel: 'right',
        alt: '師傅把壓力爐對準鋼盆，準備爆米香',
        lines: ['爆米香是台灣傳統的點心', '更是東方的爆米花', '記錄著台灣巷口文化的變遷'],
      },
      {
        panel: 'right',
        alt: '師傅在攤車上把爆好的米香攤開',
        lines: ['爆米香是以稻米為主材', '放入壓力爐加熱加壓', '打開爐前的一句閩南話', '「要爆阿！」', '伴隨著壓力釋放的轟然巨響'],
      },
      {
        panel: 'right',
        alt: '夜裡的攤車，切好的米香堆成一疊',
        lines: ['爆米香常切為條狀', '有些還加入花生芝麻等口味', '是尋常卻富有滋味的小吃'],
      },
    ],
  },
]

export const soundBySlug = (slug: string | undefined) => SOUNDS.find((s) => s.slug === slug)
export const soundAfter = (sound: Sound) => SOUNDS[(SOUNDS.indexOf(sound) + 1) % SOUNDS.length]

export const photoUrl = (sound: Sound, chapter: number, small = false) =>
  `/photos/${sound.id}-${chapter + 1}${small ? '-s' : ''}.webp`
export const audioUrl = (sound: Sound) => `/audio/${sound.id}.mp3`

const envelopes = new Map<number, Promise<Uint8Array>>()
export function loadEnvelope(sound: Sound): Promise<Uint8Array> {
  let pending = envelopes.get(sound.id)
  if (!pending) {
    pending = fetch(`/envelopes/${sound.id}.bin`).then(async (response) => {
      if (!response.ok) throw new Error(`Envelope ${sound.id}: HTTP ${response.status}`)
      return new Uint8Array(await response.arrayBuffer())
    })
    pending.catch(() => envelopes.delete(sound.id))
    envelopes.set(sound.id, pending)
  }
  return pending
}
