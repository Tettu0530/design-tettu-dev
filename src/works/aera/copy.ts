import type { FinishId } from "./colors";

export type Lang = "ja" | "en";

export interface ApertureMode {
  id: "f1.6" | "f2.0" | "f2.8" | "f4.0";
  label: string;
  lead: Record<Lang, string>;
  body: Record<Lang, string>;
  /** Subtle optical exposure & depth simulation on the editorial showcase */
  brightness: number;
  contrast: number;
  vignette: number;
  scale: number;
}

export const APERTURE_MODES: readonly ApertureMode[] = [
  {
    id: "f1.6",
    label: "ƒ/1.6",
    lead: {
      ja: "ƒ/1.6 開放の明るさ。",
      en: "ƒ/1.6 Wide open.",
    },
    body: {
      ja: "取り込む光量を最大化しながら背景を柔らかく溶かし、薄暗い室内や夜の人物描写に深みを与えます。",
      en: "Maximizes light gathering with velvety background falloff—built for dim interiors and evening portraits.",
    },
    brightness: 1.08,
    contrast: 1.02,
    vignette: 0.22,
    scale: 1.03,
  },
  {
    id: "f2.0",
    label: "ƒ/2.0",
    lead: {
      ja: "ƒ/2.0 端正な立体感。",
      en: "ƒ/2.0 Balanced depth.",
    },
    body: {
      ja: "主役をくっきりと浮き立たせつつ、空間の奥行きや建築の陰影を自然に残すオールラウンドな絞り値です。",
      en: "Separates the subject cleanly while retaining the mood and geometry of the surrounding room.",
    },
    brightness: 1.01,
    contrast: 1.04,
    vignette: 0.14,
    scale: 1.015,
  },
  {
    id: "f2.8",
    label: "ƒ/2.8",
    lead: {
      ja: "ƒ/2.8 研ぎ澄まされた解像。",
      en: "ƒ/2.8 Peak optical acuity.",
    },
    body: {
      ja: "6層光学系のスイートスポットで周辺まで精緻に描写。衣類の織りや木目の質感まで克明に捉えます。",
      en: "Hits the optical sweet spot of the 6-layer stack, resolving fine fabric weaves and timber textures cleanly.",
    },
    brightness: 0.95,
    contrast: 1.08,
    vignette: 0.08,
    scale: 1.005,
  },
  {
    id: "f4.0",
    label: "ƒ/4.0",
    lead: {
      ja: "ƒ/4.0 全域パンフォーカス。",
      en: "ƒ/4.0 Deep clarity.",
    },
    body: {
      ja: "手前のディテールから遠景までピントを深く定着。建築撮影や複数人のスナップでも隅々まで鮮明です。",
      en: "Extends focus from foreground objects to distant planes—ideal for architecture and multi-subject frames.",
    },
    brightness: 0.9,
    contrast: 1.12,
    vignette: 0.04,
    scale: 1.0,
  },
];

export interface CompareModel {
  id: "gen-2023" | "gen-2024" | "gen-2025";
  labelJa: string;
  labelEn: string;
  batteryValJa: string;
  batteryValEn: string;
  batterySubJa: string;
  batterySubEn: string;
  cpuValJa: string;
  cpuValEn: string;
  gpuValJa: string;
  gpuValEn: string;
  /** The older model on its own: hours of playback, and how many times faster Aera 1 is. */
  hours: number;
  cpuX: number;
  gpuX: number;
}

export const COMPARE_MODELS: readonly CompareModel[] = [
  {
    id: "gen-2023",
    labelJa: "Aera 0 Pro（2023年モデル）",
    labelEn: "Aera 0 Pro (2023)",
    batteryValJa: "+96時間",
    batteryValEn: "+96 hrs",
    batterySubJa: "連続映像再生",
    batterySubEn: "video playback",
    cpuValJa: "4.2倍高速",
    cpuValEn: "4.2× faster",
    gpuValJa: "8.5倍高速",
    gpuValEn: "8.5× faster",
    hours: 72,
    cpuX: 4.2,
    gpuX: 8.5,
  },
  {
    id: "gen-2024",
    labelJa: "Aera Air（2024年モデル）",
    labelEn: "Aera Air (2024)",
    batteryValJa: "+72時間",
    batteryValEn: "+72 hrs",
    batterySubJa: "連続映像再生",
    batterySubEn: "video playback",
    cpuValJa: "3.1倍高速",
    cpuValEn: "3.1× faster",
    gpuValJa: "6.2倍高速",
    gpuValEn: "6.2× faster",
    hours: 96,
    cpuX: 3.1,
    gpuX: 6.2,
  },
  {
    id: "gen-2025",
    labelJa: "Aera S（2025年モデル）",
    labelEn: "Aera S (2025)",
    batteryValJa: "+48時間",
    batteryValEn: "+48 hrs",
    batterySubJa: "連続映像再生",
    batterySubEn: "video playback",
    cpuValJa: "2.2倍高速",
    cpuValEn: "2.2× faster",
    gpuValJa: "3.8倍高速",
    gpuValEn: "3.8× faster",
    hours: 120,
    cpuX: 2.2,
    gpuX: 3.8,
  },
];

export const FINISH_DESCRIPTIONS: Record<FinishId, Record<Lang, string>> = {
  "raw-titanium": {
    ja: "微細ジルコニアブラストで整えた無垢に近いグレード5チタニウム。光の角度ごとに静かな金属の陰影を描きます。",
    en: "Fine zirconia-blasted Grade-5 titanium in its purest neutral tone, catching subtle studio reflections along every chamfer.",
  },
  "warm-sand": {
    ja: "やわらかな陽光を帯びたサンドシャンパンのチタニウム。シルクマットガラスと穏やかに調和する温かみのある佇まいです。",
    en: "A calm champagne-sand titanium finish infused with warm undertones, seamlessly paired with color-matched frosted rear glass.",
  },
  "deep-slate": {
    ja: "夜明け前の海面を思わせる深みのあるブルーグレーPVD仕上げ。静謐なトーンに精密なエッジの光沢が映えます。",
    en: "Deep blue-gray PVD titanium inspired by twilight stone, balancing quiet depth with machined specular edges.",
  },
  obsidian: {
    ja: "余分な反射を吸い込む漆黒のグラファイト＆オブシディアン。アルマイトリングとスモークドレンズが一体の塊のように溶け合います。",
    en: "Light-absorbing graphite obsidian with color-matched anodized camera rings and smoked sapphire optics for monolithic stealth.",
  },
};

export interface StorageOption {
  id: "48tb" | "64tb" | "96tb";
  label: string;
  priceJa: string;
  priceEn: string;
  monthlyJa: string;
  monthlyEn: string;
}

export const STORAGE_OPTIONS: readonly StorageOption[] = [
  {
    id: "48tb",
    label: "48TB",
    priceJa: "¥148,000",
    priceEn: "$999",
    monthlyJa: "¥6,166 / 月（24回分割・参考値）",
    monthlyEn: "$41.62/mo. for 24 mo.",
  },
  {
    id: "64tb",
    label: "64TB",
    priceJa: "¥178,000",
    priceEn: "$1,199",
    monthlyJa: "¥7,416 / 月（24回分割・参考値）",
    monthlyEn: "$49.95/mo. for 24 mo.",
  },
  {
    id: "96tb",
    label: "96TB",
    priceJa: "¥208,000",
    priceEn: "$1,399",
    monthlyJa: "¥8,666 / 月（24回分割・参考値）",
    monthlyEn: "$58.29/mo. for 24 mo.",
  },
];

export const COPY = {
  ja: {
    nav: {
      more: "仕様を見る",
      studio: "3Dスタジオ",
      buy: "構成する",
    },
    hero: {
      eyebrow: "Aera 1",
      headline: "薄さという、|彫刻。",
      ctaPrimary: "構成する",
      pricePill: "48TB〜 · 参考価格 ¥148,000〜 · 24回分割 ¥6,166/月*",
    },
    thin: {
      body: "横から見た Aera 1 を、実物と同じ比率で描いた図です。ボディの厚さは、500円硬貨3枚とほぼ変わりません。カメラだけが、そこからわずかに立ち上がります。",
      length: "長さ 149.6 mm",
      coins: "500円硬貨3枚、約5.4 mm",
      pick: "仕上げ",
    },
    highlights: {
      heading: "見どころを、|ひと目で。",
      watchLink: "3Dスタジオで検証する",
      items: [
        {
          id: "camera-macro",
          tag: "Union カメラシステム",
          caption: "150MP メイン広角＋96MP 超広角の Union 光学。\n可変絞りで光量もボケ味も自在に。\nフロント 48MP まで抜かりない描写力。",
        },
        {
          id: "four-finishes",
          tag: "4つのチタニウム仕上げ",
          caption: "息をのむ4つのチタニウム仕上げ。\n微細ブラスト加工とサテンガラスが織りなす、\n静謐なカラーパレット。",
        },
        {
          id: "side-edge",
          tag: "5.6 mm チタニウム",
          caption: "わずか 5.6 mm のフラットエッジ。\nグレード5チタニウムと 400Gbps Lightbeam が、\n継ぎ目なく溶け合う造形。",
        },
        {
          id: "display-island",
          tag: "Aera Lumina Display",
          caption: "8K級 Aera Lumina Display。\n最大 360Hz・24,000 ニトの極致パネルが、\n映像だけを空中に浮かび上がらせる。",
        },
        {
          id: "titanium-back",
          tag: "Aera A1 シリコン",
          caption: "10コアCPU・24コアGPUの Aera A1 シリコン。\n142 g の軽やかな筐体に、\n20,650 mAh の超高密度電源を凝縮。",
        },
      ],
    },
    closerLook: {
      heading: "どこから見ても|傑作。",
      closeLabel: "詳細を閉じる",
      prevLabel: "前の項目",
      nextLabel: "次の項目",
      dragHint: "ドラッグで7視点にスナップ",
      snapViews: {
        angled: "斜め",
        front: "前面",
        back: "背面",
        left: "左",
        right: "右",
        top: "上",
        bottom: "下",
      },
      features: [
        {
          id: "colors" as const,
          label: "カラー",
          lead: "4つのチタニウム仕上げ。",
          body: "グレード5チタニウムとシルクマットガラスが織りなす4つの佇まい。好きなカラーを選んで角度ごとに光の表情を確かめられます。",
        },
        {
          id: "slim" as const,
          label: "5.6 mm チタニウム設計",
          lead: "5.6 mm チタニウム設計。",
          body: "高密度3D積層基板とグレード5チタニウムフレームにより、わずか5.6 mm・142 gの筐体に最大96TBストレージと20,650 mAh電源を収めました。",
        },
        {
          id: "camera" as const,
          label: "新しいメインカメラ",
          lead: "Union カメラシステム。",
          body: "背面ガラスから滑らかに立ち上がる曲面マットプラトーに、150MP メイン広角・96MP 超広角の Union 光学と f/1.6–f/4.0 可変絞りを精密に統合しています。",
        },
        {
          id: "island" as const,
          label: "生まれ変わったAera Isle",
          lead: "生まれ変わったAera Isle。",
          body: "48MP インカメラを内蔵しつつ、音楽コントロール、ナビゲーション、タイマーなど最大3つのライブアクティビティを360Hz表示で滑らかに同時展開します。",
        },
        {
          id: "durability" as const,
          label: "耐久性",
          lead: "耐久性。",
          body: "微細ブラスト加工のグレード5チタニウムと超低反射Ceramic Shieldが傷と衝撃を抑え、IP68等級の防塵・耐水性能を備えています。",
        },
        {
          id: "controls" as const,
          label: "カメラコントロール",
          lead: "カメラコントロール。",
          body: "サイドフレームにシームレスに統合されたピル型CNCボタンから、150MP Union カメラのシャッター・絞り・露出へ指先ひとつで瞬時にアクセスできます。",
        },
        {
          id: "action" as const,
          label: "アクションボタン",
          lead: "アクションボタン。",
          body: "消音モード、カメラ起動、ボイスメモ、集中モードなど、よく使う操作を割り当ててひと押しで呼び出せる精密削り出しのピル型ボタンです。",
        },
      ],
    },
    cameraHero: {
      heading: "光を、|意のままに|操る。",
      introBefore: "150MP メイン広角と 96MP サブ超広角、さらに 48MP インカメラで構成された Union カメラシステムが、",
      introStrong: "周囲の光量と被写界深度を瞬時に最適化",
      introAfter:
        "。静謐なポートレートから 8K・360fps のシネマ映像まで、意図した通りの空気感をそのまま定着させます。さらに絞り・シャッター・露出を細かく追い込めるマニュアル操作も備え、一瞬の表情や陰影を迷わず切り取れます。",
    },
    controls: {
      heading: "直感に応える、|撮影ツール。",
      cards: [
        {
          id: "stilllife",
          strong: "クイックマニュアル操作。",
          body: "よく使う絞り値・シャッター速度・色温度・ヒストグラムをファインダー上に自在に配置。150MP Union センサーの撮影リズムを途切れさせず、指先ひとつで露出を追い込めます。",
          badge: "icons" as const,
        },
        {
          id: "portrait",
          strong: "ルック＆グレイン調整。",
          body: "色調やコントラストに加え、質感のなめらかさや粒状感までリアルタイムに制御。96TB の余裕あるストレージへ非破壊 RAW のまま無制限に保存し、後から何度でも微調整できます。",
          badge: "tone" as const,
          badgeLabel: "質感\nバランス",
        },
        {
          id: "night",
          strong: "ダーク光学ナイト撮影。",
          body: "スモークドサファイアと28本同心V溝バッフルが迷光を徹底的に遮断。150MP メインと 96MP 超広角の合算サンプリングで、雨夜の街灯りや深い影まで濁りのない階調で描き出します。",
          badge: "night" as const,
          badgeLabel: "UNION RAW · 16-BIT",
        },
      ],
    },
    silicon: {
      heading: "静けさの|中心にある、\n圧倒的な|演算力。",
      body: "5.6 mm という極薄筐体のためにゼロから設計された Aera A1 シリコン。10コアCPUと24コアGPUに加え、20コアの Intelligent Engine を立体積層パッケージへ凝縮。8K・360Hz 表示の描画から 150MP RAW 処理、ローカル推論まで端末内だけで軽やかに完結させます。",
      pillars: [
        {
          figure: "20",
          title: "コア Intelligent Engine",
          body: "20コア Intelligent Engine と超広帯域ユニファイドメモリにより、150MP Union RAW 現像や高度なオンデバイス推論をクラウドに頼らず瞬時に処理します。",
        },
        {
          figure: "10+24",
          title: "コア CPU と GPU",
          body: "演算ダイと最大96TBの超高密度ストレージを近接実装。24コアGPUが 8K級 Aera Lumina Display の 360Hz 描画を余裕で駆動します。",
        },
        {
          figure: "400",
          title: "Gbps、世界最速の Lightbeam 規格",
          body: "底面 USB-C に独自高速規格「Lightbeam」を統合。最大 400Gbps のデータ転送と 2.5kW 超急速給電をケーブル1本で同時にこなします。",
        },
      ],
    },
    vapor: {
      heading: "熱を逃がす、|極薄構造。\nピーク性能が、|途切れない。",
      bodyBefore: "チタンフレームへ直接接合した新設計ベイパーチャンバーが、放熱面積を従来比4.8倍へ拡張。高熱伝導グラファイト層と Aera A1 の高効率設計が組み合わさることで、10コアCPU・24コアGPUの",
      bodyStrong: "フルパワーを途切れず維持する持続パフォーマンス",
      bodyAfter: "を実現。24,000 ニト HDR の 8K 編集、360Hz ゲーム、Lightbeam 400Gbps 転送中でもフレームが乱れません。",
    },
    battery: {
      topLabel: "20,650 mAh · 最長",
      heroMetric: "168時間再生",
      subLabel: "フル充電時の連続映像再生（架空スペック想定値）*",
      pBefore: "異次元のエネルギー密度を誇る次世代セルにより、バッテリー設計を根本から刷新。",
      pStrong: "厚さ 5.6 mm の筐体に 20,650 mAh を収め、最長168時間（丸1週間）の連続再生",
      pAfter: "を達成しました。8K・360Hz 鑑賞も 150MP 撮影も、残量表示を忘れるほど使い切れます。",
      chargeHeading: "約2分で、|ほぼ満充電。",
      scaleNote: "左端の線が、その充電時間です。上の1週間と同じ縮尺では1ピクセルにも満たないため、見える太さで描いています。",
      chargePBefore: "400Gbps Lightbeam（USB-C）経由の 2.5kW 超急速充電に対応し、20,650 mAh の大容量をわずか約2分でほぼ満充電まで一気にチャージ。",
      chargePStrong: "さらに 100W のマグネットワイヤレス充電にも対応します。",
      chargePAfter: "出かける直前にケーブルを挿すほんの一瞬で、一週間分の電力を確保できます。",
      chargeMetricTop: "2.5kW 超急速充電",
    },
    upgrade: {
      heading: "現実の枠を|超える、\n架空|フラッグシップ。",
      p1Before: "Aera 1 は、",
      p1Strong: "現実の物理法則を軽やかに飛び越えるコンセプトモデル",
      p1Mid: "として生まれました。5.6 mm のボディに収まる 20,650 mAh・最長168時間駆動と、約2分でほぼ満充電できる 2.5kW 超急速充電・100W ワイヤレス充電。",
      p2Strong: "8K・360Hz・24,000 ニトを軽々と駆動する",
      p2After:
        "10コアCPU・24コアGPU・20コア Intelligent Engine。150MP＋96MP の Union カメラシステム、48MP インカメラ、48TB〜96TB 容量、そして世界最速 400Gbps Lightbeam（USB-C）を一台に凝縮しました。",
      compareLabel: "比べるモデル",
      cpuSub: "10コアCPU",
      gpuSub: "24コアGPU",
    },
    specs: {
      heading: "主な仕様|（架空スペック）",
      rows: [
        { k: "仕上げ", v: "Raw Titanium / Warm Sand / Deep Slate / Obsidian" },
        { k: "容量", v: "48TB / 64TB / 96TB" },
        { k: "サイズと重量", v: "幅 71.5 mm × 高さ 149.6 mm × 厚さ 5.6 mm · 重量 142 g" },
        { k: "筐体素材", v: "グレード5チタニウム（マイクロブラスト）、シルクマット背面ガラス、超低反射前面ガラス" },
        { k: "ディスプレイ", v: "6.4インチ Aera Lumina Display（8K級 7680×3540、1–360Hz、ピーク輝度 24,000 nit、Aera Isle）" },
        { k: "チップ", v: "Aera A1（10コアCPU、24コアGPU、20コア Intelligent Engine）" },
        { k: "Union カメラシステム", v: "150MP メイン広角（26mm, 可変絞り ƒ/1.6–ƒ/4.0, センサーシフトOIS）＋ 96MP サブ超広角＆マクロ（14mm, ƒ/2.0）" },
        { k: "フロントカメラ", v: "48MP インカメラ（Aera Isle 内蔵、オートフォーカス対応）" },
        { k: "バッテリーと充電", v: "20,650 mAh 超高密度セル（最長168時間映像再生）、2.5kW 超急速充電（約2分でほぼ満充電）、100W マグネットワイヤレス充電" },
        { k: "外部接続（USB-C）", v: "Lightbeam 規格（USB-C · 世界最速 最大 400Gbps データ転送・2.5kW 給電対応）" },
        { k: "防塵・耐水", v: "IP68等級（最大水深6メートル・最大30分間）" },
      ],
    },
    modal: {
      title: "Aera 1 を構成する",
      subtitle: "仕上げと超高密度ストレージ容量（48TB〜96TB）をお選びください。",
      finishLabel: "1. 仕上げを選ぶ",
      storageLabel: "2. ストレージを選ぶ",
      confirmBtn: "構成を保存する（デモ）",
      close: "閉じる",
      confirmedTitle: "構成が保存されました（架空プロダクト）",
      confirmedBody: "Aera 1 は design.tettu.dev のために制作された架空のコンセプトスマートフォンです。実物の販売・決済は行われません。",
      reset: "構成を変更する",
    },
    footer: {
      note: "* 記載の 96TB ストレージ・24,000 nit・20,650 mAh・400Gbps Lightbeam 等のスペックおよび価格は、実在製品と誤認されないよう設計された架空プロダクト Aera 1 の設定値です。3Dハードウェアは Three.js によるリアルタイムプロシージャル生成で描画されています。",
      studioLink: "フルスクリーン 3D スタジオを開く",
      galleryLink: "design.tettu.dev ギャラリーへ戻る",
    },
  },
  en: {
    nav: {
      more: "Specs",
      studio: "3D Studio",
      buy: "Configure",
    },
    hero: {
      eyebrow: "Aera 1",
      headline: "Thinness, sculpted.",
      ctaPrimary: "Configure",
      pricePill: "From 48TB · $999 · $41.62/mo. for 24 mo.*",
    },
    thin: {
      body: "This is Aera 1 from the side, drawn in true proportion. The body is about as thick as three 500-yen coins. Only the camera rises above it.",
      length: "149.6 mm long",
      coins: "Three 500-yen coins, about 5.4 mm",
      pick: "Finish",
    },
    highlights: {
      heading: "Highlights, at a glance.",
      watchLink: "Inspect in 3D Studio",
      items: [
        {
          id: "camera-macro",
          tag: "Union Camera System",
          caption: "150MP Main + 96MP Ultra Wide Union optics.\nVariable aperture shapes light with intent.\nPlus a 48MP front camera.",
        },
        {
          id: "four-finishes",
          tag: "Four Titanium Finishes",
          caption: "Four sculpted titanium finishes.\nMicro-blasted Grade-5 titanium and satin glass,\ncrafted into a serene palette.",
        },
        {
          id: "side-edge",
          tag: "5.6 mm Titanium",
          caption: "A crisp 5.6 mm flat edge.\nGrade-5 titanium and 400Gbps Lightbeam\nflowing into one uninterrupted form.",
        },
        {
          id: "display-island",
          tag: "Aera Lumina Display",
          caption: "8K-class Aera Lumina Display.\nUp to 360Hz and 24,000 nits peak let\nvisuals float effortlessly in space.",
        },
        {
          id: "titanium-back",
          tag: "Aera A1 Silicon",
          caption: "10-core CPU & 24-core GPU Aera A1 silicon.\nFeatherlight 142 g craft paired with\n20,650 mAh endurance.",
        },
      ],
    },
    closerLook: {
      heading: "A masterpiece from every angle.",
      closeLabel: "Close details",
      prevLabel: "Previous feature",
      nextLabel: "Next feature",
      dragHint: "Drag to snap across 7 angles",
      snapViews: {
        angled: "Angled",
        front: "Front",
        back: "Back",
        left: "Left",
        right: "Right",
        top: "Top",
        bottom: "Bottom",
      },
      features: [
        {
          id: "colors" as const,
          label: "Colors",
          lead: "Four titanium finishes.",
          body: "Micro-blasted Grade-5 titanium meets silk-matte glass across four serene finishes. Switch colors live and inspect every snapped angle.",
        },
        {
          id: "slim" as const,
          label: "5.6 mm Titanium",
          lead: "5.6 mm Titanium.",
          body: "3D-stacked architecture and a Grade-5 titanium rail pack up to 96TB of storage and a 20,650 mAh battery into a crisp 5.6 mm, 142 g form.",
        },
        {
          id: "camera" as const,
          label: "New Main Camera",
          lead: "Union Camera System.",
          body: "A sculpted matte-glass plateau houses the 150MP Main Wide and 96MP Ultra Wide Union optics with f/1.6–f/4.0 variable aperture.",
        },
        {
          id: "island" as const,
          label: "Redesigned Aera Isle",
          lead: "Redesigned Aera Isle.",
          body: "Houses a 48MP front camera while keeping music, navigation, and timers alive simultaneously at a silky 360Hz refresh rate.",
        },
        {
          id: "durability" as const,
          label: "Durability",
          lead: "Durability.",
          body: "Micro-blasted Grade-5 titanium and ultra-low-reflection Ceramic Shield resist everyday scratches and drops with IP68 protection.",
        },
        {
          id: "controls" as const,
          label: "Camera Control",
          lead: "Camera Control.",
          body: "A flush pill-shaped CNC side button gives instant fingertip access to the 150MP Union camera's shutter, aperture, and exposure.",
        },
        {
          id: "action" as const,
          label: "Action Button",
          lead: "Action Button.",
          body: "Customize the precision-milled pill-shaped titanium Action Button for one-press access to Silent mode, Camera, Voice Memos, or Focus.",
        },
      ],
    },
    cameraHero: {
      heading: "Light, under your command.",
      introBefore: "Powered by a 150MP Main Wide, 96MP Ultra Wide, and 48MP Front Camera, the Union Camera System ",
      introStrong: "adapts exposure and depth of field on the fly",
      introAfter:
        ". Whether capturing quiet portraits or 8K 360fps cinema sequences, the lens preserves the atmosphere you see—with full manual control over aperture, shutter, and exposure whenever you want to dial it in yourself.",
    },
    controls: {
      heading: "Tools tuned to your instinct.",
      cards: [
        {
          id: "stilllife",
          strong: "Quick Manual Controls.",
          body: "Keep aperture, shutter speed, Kelvin balance, and live histogram pinned along the viewfinder so you can harness the 150MP Union sensor without breaking rhythm.",
          badge: "icons" as const,
        },
        {
          id: "portrait",
          strong: "Look & Grain Tuning.",
          body: "Sculpt tone, micro-contrast, surface softness, and organic film grain in real time—stored non-destructively across up to 96TB so you can revisit any frame later.",
          badge: "tone" as const,
          badgeLabel: "Texture\nBalance",
        },
        {
          id: "night",
          strong: "Dark-Optics Night Capture.",
          body: "Smoked sapphire crystal and 28 concentric V-groove baffles pair with 150MP + 96MP Union fusion sampling so rain-lit streets hold razor-clean tonal clarity.",
          badge: "night" as const,
          badgeLabel: "UNION RAW · 16-BIT",
        },
      ],
    },
    silicon: {
      heading: "Quiet form.\nImpossible silicon.",
      body: "Built from the ground up for a 5.6 mm enclosure, Aera A1 unites a 10-core CPU, 24-core GPU, and 20-core Intelligent Engine in a 3D-stacked package—driving 8K 360Hz visuals, 150MP RAW pipelines, and instant local inference with effortless poise.",
      pillars: [
        {
          figure: "20",
          title: "cores of Intelligent Engine",
          body: "A 20-core Intelligent Engine and ultra-wide unified memory accelerate 150MP Union RAW processing and on-device workflows without cloud round-trips.",
        },
        {
          figure: "10+24",
          title: "cores of CPU and GPU",
          body: "Logic die and up to 96TB high-density storage sit tightly integrated so the 24-core GPU drives the 8K-class Aera Lumina Display at a locked 360Hz.",
        },
        {
          figure: "400",
          title: "Gbps over Lightbeam I/O",
          body: "The bottom USB-C port debuts Lightbeam—the world's fastest 400Gbps interconnect, carrying massive 8K streams and 2.5kW Hyper-Charge over one cable.",
        },
      ],
    },
    vapor: {
      heading: "Micro-thin vapor cooling.\nPeak speed, sustained.",
      bodyBefore: "A titanium-bonded vapor chamber expands thermal dissipation area by 4.8×. Paired with high-conductivity graphite layers and Aera A1 efficiency, it lets the 10-core CPU and 24-core GPU sustain ",
      bodyStrong: "unthrottled continuous peak output",
      bodyAfter: " across 24,000-nit 8K editing, 360Hz gaming, and 400Gbps Lightbeam transfers.",
    },
    battery: {
      topLabel: "20,650 mAh · Up to",
      heroMetric: "168 hrs playback",
      subLabel: "Continuous video playback on a full charge (fictional concept)*",
      pBefore: "Next-generation ultra-dense cells rethink thin-form endurance completely. ",
      pStrong: "20,650 mAh inside a 5.6 mm chassis delivers up to 168 hours—a full week—of playback",
      pAfter: " so 8K 360Hz viewing and 150MP capture stay completely untethered.",
      chargeHeading: "Near-full in ~2 minutes.",
      scaleNote: "The line at the left edge is that charge. At the scale of the week above it is under one pixel, so it is thickened here to stay visible.",
      chargePBefore: "2.5kW Hyper-Charge over the 400Gbps Lightbeam (USB-C) port refills the 20,650 mAh battery to near-full in roughly 2 minutes. ",
      chargePStrong: "And 100W magnetic wireless charging keeps cable-free top-ups just as effortless.",
      chargePAfter: " Plug in for a brief breath before heading out and carry a week of power.",
      chargeMetricTop: "2.5kW Hyper-Charge",
    },
    upgrade: {
      heading: "A proudly impossible\nconcept flagship.",
      p1Before: "Aera 1 was crafted to ",
      p1Strong: "playfully leap past today's physical limits",
      p1Mid: ". A 20,650 mAh, 168-hour battery in 5.6 mm. 2.5kW wired charging to near-full in ~2 minutes plus 100W wireless. A 10-core CPU, 24-core GPU, and 20-core Intelligent Engine built to ",
      p2Strong: "power 8K, 360Hz, 24,000-nit visuals",
      p2After:
        ". Paired with the 150MP + 96MP Union Camera System, 48MP front camera, 48TB–96TB storage, and 400Gbps Lightbeam USB-C.",
      compareLabel: "Compare against",
      cpuSub: "10-core CPU",
      gpuSub: "24-core GPU",
    },
    specs: {
      heading: "Specifications (Fictional Concept)",
      rows: [
        { k: "Finishes", v: "Raw Titanium / Warm Sand / Deep Slate / Obsidian" },
        { k: "Capacity", v: "48TB / 64TB / 96TB" },
        { k: "Dimensions & Weight", v: "71.5 × 149.6 × 5.6 mm · 142 g" },
        { k: "Materials", v: "Micro-blasted Grade-5 titanium frame, silk-matte rear glass, ultra-low-reflection front glass" },
        { k: "Display", v: "6.4\" Aera Lumina Display (8K-class 7680×3540, 1–360Hz, 24,000 nits peak, Aera Isle)" },
        { k: "Chip", v: "Aera A1 (10-core CPU, 24-core GPU, 20-core Intelligent Engine)" },
        { k: "Union Camera System", v: "150MP Main Wide (26mm, variable aperture ƒ/1.6–ƒ/4.0, Sensor-Shift OIS) + 96MP Ultra Wide & Macro (14mm, ƒ/2.0)" },
        { k: "Front Camera", v: "48MP Front Camera (integrated in Aera Isle, autofocus)" },
        { k: "Power & Battery", v: "20,650 mAh ultra-dense cell (up to 168 hrs video), 2.5kW Hyper-Charge (near-full in ~2 min), 100W magnetic wireless charging" },
        { k: "Connectivity (USB-C)", v: "Lightbeam standard (USB-C · world's fastest up to 400Gbps transfer & 2.5kW power delivery)" },
        { k: "Splash, Water & Dust", v: "Rated IP68 (maximum depth of 6 meters up to 30 minutes)" },
      ],
    },
    modal: {
      title: "Configure Aera 1",
      subtitle: "Choose your titanium finish and storage capacity (48TB–96TB).",
      finishLabel: "1. Finish",
      storageLabel: "2. Storage",
      confirmBtn: "Save Configuration (Demo)",
      close: "Close",
      confirmedTitle: "Configuration saved (Fictional Product)",
      confirmedBody: "Aera 1 is a fictional concept smartphone created as a design study for design.tettu.dev. No real order has been placed.",
      reset: "Edit configuration",
    },
    footer: {
      note: "* The 96TB capacity, 24,000-nit display, 20,650 mAh battery, 400Gbps Lightbeam port, and pricing are intentionally impossible fictional specifications for the Aera 1 concept on design.tettu.dev. Every 3D device view is rendered procedurally in real time with Three.js.",
      studioLink: "Open Fullscreen 3D Studio",
      galleryLink: "Back to design.tettu.dev gallery",
    },
  },
} as const;
