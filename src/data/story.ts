import type { ZoneId } from '../game/run';

export interface StoryPage {
  art: 'port' | 'boarding' | 'renJump' | 'boat' | 'reunion' | 'sea' | 'guardian';
  speaker: string;
  sound: 'enter' | 'cast' | 'splash' | 'reveal' | 'story-rope' | 'story-paw';
  lines: string[];
}

export const OPENING: StoryPage[] = [
  { art: 'port', speaker: '旁白', sound: 'enter', lines: [
    '每天早上，你都替港口搬空木箱。傍晚，你看燈塔亮起，潮水把空船送回原位。',
    '有一天，你望著同一片海，忽然想知道浪線的另一頭有什麼。',
  ] },
  { art: 'boarding', speaker: '旁白', sound: 'story-rope', lines: [
    '你拿起靠在門邊的舊釣竿，解開纜繩，踩進小船。',
    '船滑出港口時，一道浪逆著風，輕輕推了你一下。',
  ] },
  { art: 'renJump', speaker: 'Ren', sound: 'story-paw', lines: [
    '喵！你想成為潮汐英雄嗎？想的話，就拋釣竿吧。看到浮標沉下去再收竿。',
    '別怕。這艘船有兩個位置，我剛好佔了一個。',
  ] },
];

export const DEPARTURE: StoryPage[] = [
  { art: 'boat', speaker: 'Ren', sound: 'reveal', lines: [
    '選好了？記住牠回頭看你的樣子，等下遇到大浪，牠也會找這個眼神。',
    '你的潮汐旅途，就此展開。先往碧藍淺灘，那裡的退潮比昨天晚了一刻。',
  ] },
];

export function replayDeparture(partner?: string): StoryPage[] {
  return [
    { art: 'reunion', speaker: 'Ren', sound: 'reveal', lines: [partner
      ? `是 ${partner}！你第一天出海時，就在這裡遇見了牠。`
      : '看，魚線動了！你的旅途，就是從這道漣漪開始的。',
    ] },
    { ...DEPARTURE[0], lines: [
      '記住這一刻。等下遇到大浪，你們可要互相照應。',
      DEPARTURE[0].lines[1],
    ] },
  ];
}

export const CHAPTERS: Record<ZoneId, { intro: StoryPage[]; end: StoryPage[] }> = {
  shallows: {
    intro: [
      { art: 'sea', speaker: 'Ren', sound: 'enter', lines: [
        '淺灘的浮標整整一早都指著同一個方向。先看看是什麼把潮水留住了。',
      ] },
    ],
    end: [
      { art: 'guardian', speaker: '鯨嘯', sound: 'reveal', lines: [
        '潮門原有五座。每片海放走自己的潮，港口的燈才照得到回家的船。',
        '今早三聲退潮鐘，全敲在同一刻。往冰封峽灣或熔岩裂谷去，問牠們何時開始聽不見自己的潮。',
      ] },
    ],
  },
  ice: {
    intro: [
      { art: 'sea', speaker: 'Ren', sound: 'enter', lines: [
        '每年第一塊浮冰離開時，峽灣會敲一次鐘。現在鐘下結了一整圈冰，連風都吹不動。',
      ] },
    ],
    end: [
      { art: 'guardian', speaker: '冰冠海豹王', sound: 'reveal', lines: [
        '我把鐘封住，是因為它敲出的退潮會把漁村的船拖向外海。但冰越封越厚，海也開始忘記怎麼流。',
        '鐘背刻著兩個地方：電子海域的潮汐紀錄，與深淵的回聲鐘。走哪邊，都能追到發號施令的那一道潮。',
      ] },
    ],
  },
  lava: {
    intro: [
      { art: 'sea', speaker: 'Ren', sound: 'enter', lines: [
        '這裡平常一退潮，熱水就往外海散。今天熱氣全回灌進裂谷，連這艘船都能感到船底發熱。',
      ] },
    ],
    end: [
      { art: 'guardian', speaker: '熔岩海龍王', sound: 'reveal', lines: [
        '我壓住裂谷的熱，是為了讓岸邊的人還有路可走。潮卻一再回頭，把熱帶回岸上。',
        '去電子海域查潮門的紀錄，或下深淵找那口鐘。潮聲在那裡回頭，我聽得很清楚。',
      ] },
    ],
  },
  cyber: {
    intro: [
      { art: 'sea', speaker: 'Ren', sound: 'enter', lines: [
        '這裡每道潮都有編號。奇怪的是，下一波和上一波的編號完全一樣。',
      ] },
    ],
    end: [
      { art: 'guardian', speaker: '主機海皇', sound: 'reveal', lines: [
        '紀錄找到了。五座潮門同時收到同一道指令：維持最後一次退潮。署名是潮汐・默旭。',
        '祂想把風暴鎖在一刻鐘裡，但一起被鎖住的，還有船回港的路。沿著逆流走，那是指令的源頭。',
      ] },
    ],
  },
  abyss: {
    intro: [
      { art: 'sea', speaker: 'Ren', sound: 'enter', lines: [
        '這裡的鐘每敲一下，都會傳回五聲回音。今天只有一道，而且越來越近。',
      ] },
    ],
    end: [
      { art: 'guardian', speaker: '冥海巨鯨', sound: 'reveal', lines: [
        '我替沉船記住最後的鐘聲。這一次，重複的聲音來自默旭。祂把五座潮門的回聲疊成了一道。',
        '祂想護住岸上的人，可是沒有船能沿著同一聲鐘回家。往逆流的起點去。那裡還有一艘船在等。',
      ] },
    ],
  },
  forest: {
    intro: [
      { art: 'sea', speaker: 'Ren', sound: 'enter', lines: [
        '樹根纏著船名牌。看，有些字已經長進年輪裡了。',
      ] },
    ],
    end: [
      { art: 'guardian', speaker: '藤角鹿', sound: 'reveal', lines: [
        '每一艘回過港的船，樹都替牠留下名字。把這片樹皮帶走。你們要救的，有人在岸上等。',
      ] },
    ],
  },
  void: {
    intro: [
      { art: 'sea', speaker: 'Ren', sound: 'enter', lines: [
        '倒過來的星空裡，只有港口的光還指著原來的方向。抓緊船邊，我們用它認路。',
      ] },
    ],
    end: [
      { art: 'guardian', speaker: '虛無星龍', sound: 'reveal', lines: [
        '你看到那些空空的星位了嗎？它們是每一艘找不到歸路的船。把那盞燈的位置記住，別讓它也變成一個空位。',
      ] },
    ],
  },
  core: {
    intro: [
      { art: 'sea', speaker: 'Ren', sound: 'enter', lines: [
        '核心還在算同一件事：如果海永遠停在平靜那一刻，會不會就再也沒有沉船？',
      ] },
    ],
    end: [
      { art: 'guardian', speaker: '域界核心', sound: 'reveal', lines: [
        '重算完成。固定潮水能延後風暴，卻讓歸航的機率逐日下降。把這份結果帶給默旭。',
      ] },
    ],
  },
};
