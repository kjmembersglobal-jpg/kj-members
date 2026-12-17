// 선택지 목록 (화면과 서버가 함께 사용)

export const PREFECTURES = [
  "北海道", "青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県",
  "茨城県", "栃木県", "群馬県", "埼玉県", "千葉県", "東京都", "神奈川県",
  "新潟県", "富山県", "石川県", "福井県", "山梨県", "長野県", "岐阜県",
  "静岡県", "愛知県", "三重県", "滋賀県", "京都府", "大阪府", "兵庫県",
  "奈良県", "和歌山県", "鳥取県", "島根県", "岡山県", "広島県", "山口県",
  "徳島県", "香川県", "愛媛県", "高知県", "福岡県", "佐賀県", "長崎県",
  "熊本県", "大分県", "宮崎県", "鹿児島県", "沖縄県",
];
export const REGION_KOREA = "韓国";
export const REGION_OTHER = "その他の国・地域";
export const REGIONS = [...PREFECTURES, REGION_KOREA, REGION_OTHER];

export const MARITAL = ["独身（婚姻歴なし）", "独身（離婚歴あり）", "独身（死別）", "現在婚姻中", "その他"];
export const CHILDREN = ["いない", "いる（同居）", "いる（別居）", "相談時にお話ししたい"];
export const INTENTION = [
  "韓国人男性との結婚を希望している",
  "韓国人男性を優先して婚活したい",
  "日本人・韓国人問わず、良いご縁があれば結婚したい",
  "興味があり、まずは話を聞いてみたい",
];
export const TIMING = ["半年以内", "1年以内", "2年以内", "良いご縁があれば時期は問わない", "まだ具体的には考えていない"];
export const RESIDENCE = [
  "韓国での生活を希望している",
  "韓国への移住も可能",
  "日本での生活を希望している",
  "お相手と相談して決めたい",
  "まだ決めていない",
];
export const KOREAN_LEVEL = ["話せない", "現在勉強中", "簡単な会話ができる", "日常会話ができる", "不自由なく話せる"];
export const KOREA_EXP = [
  "一度もない",
  "旅行で行ったことがある",
  "何度も訪れたことがある",
  "留学・仕事などで住んだことがある",
  "現在韓国に住んでいる",
];
export const AGENCY = ["現在活動している", "過去に活動したことがある", "利用したことがない"];
export const AGE_ANY = "年齢にはこだわらない";
export const AGES = ["20代", "30代前半", "30代後半", "40代前半", "40代後半", "50代以上", AGE_ANY];
export const PRIORITY_OTHER = "その他";
export const PRIORITIES = [
  "性格・人柄", "価値観", "経済力・安定性", "外見・清潔感", "年齢", "日本語能力",
  "居住地", "家族に対する考え方", "仕事への理解", PRIORITY_OTHER,
];
export const METHODS = ["Zoom（オンライン相談）", "LINE通話", "LINE・メールでの相談"];
export const CONTACTS = ["メール", "LINE", "電話"];
export const SOURCE_OTHER = "その他";
export const SOURCES = [
  "Instagram", "YouTube", "TikTok", "X（旧Twitter）", "Google検索",
  "公式ホームページ", "知人・友人からの紹介", SOURCE_OTHER,
];

export type JpForm = {
  name: string;
  furigana: string;
  birthY: string;
  birthM: string;
  birthD: string;
  region: string;
  regionDetail: string;
  job: string;
  email: string;
  lineId: string;
  phone: string;
  marital: string;
  children: string;
  intention: string;
  timing: string;
  residence: string;
  koreanLevel: string;
  koreaExp: string;
  agency: string;
  agencyName: string;
  reason: string;
  ages: string[];
  priorities: string[];
  priorityOther: string;
  partnerOther: string;
  method: string;
  slots: { date: string; time: string }[];
  contact: string;
  source: string;
  sourceOther: string;
  question: string;
  agree: boolean;
};

export const EMPTY_FORM: JpForm = {
  name: "", furigana: "", birthY: "", birthM: "", birthD: "",
  region: "", regionDetail: "", job: "", email: "", lineId: "", phone: "",
  marital: "", children: "", intention: "", timing: "", residence: "",
  koreanLevel: "", koreaExp: "", agency: "", agencyName: "", reason: "",
  ages: [], priorities: [], priorityOther: "", partnerOther: "",
  method: "",
  slots: [{ date: "", time: "" }, { date: "", time: "" }, { date: "", time: "" }],
  contact: "", source: "", sourceOther: "", question: "", agree: false,
};

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_RE = /^[0-9+\-() ]{8,20}$/;

// 오늘 날짜 (일본 시간 기준) YYYY-MM-DD
export function todayJST(): string {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

// 입력 검사 (화면과 서버 공통). 오류 메시지 목록을 돌려줍니다.
export function validateStep(f: JpForm, step: number): Record<string, string> {
  const e: Record<string, string> = {};
  const req = (k: string, v: string, msg = "必須項目です。") => {
    if (!v || !v.trim()) e[k] = msg;
  };
  if (step === 1) {
    req("name", f.name);
    req("furigana", f.furigana);
    if (!f.birthY || !f.birthM || !f.birthD) e.birth = "生年月日を選択してください。";
    if (!REGIONS.includes(f.region)) e.region = "お住まいの地域を選択してください。";
    if ((f.region === REGION_KOREA || f.region === REGION_OTHER) && !f.regionDetail.trim())
      e.regionDetail = "詳しい地域をご記入ください。";
    if (!EMAIL_RE.test(f.email)) e.email = "正しいメールアドレスをご入力ください。";
    if (f.phone && !PHONE_RE.test(f.phone)) e.phone = "正しい電話番号をご入力ください。";
  }
  if (step === 2) {
    if (!MARITAL.includes(f.marital)) e.marital = "選択してください。";
    if (!INTENTION.includes(f.intention)) e.intention = "選択してください。";
    if (!TIMING.includes(f.timing)) e.timing = "選択してください。";
    if (!RESIDENCE.includes(f.residence)) e.residence = "選択してください。";
    if (!KOREAN_LEVEL.includes(f.koreanLevel)) e.koreanLevel = "選択してください。";
    if (!KOREA_EXP.includes(f.koreaExp)) e.koreaExp = "選択してください。";
    if (!AGENCY.includes(f.agency)) e.agency = "選択してください。";
  }
  if (step === 3) {
    if (f.priorities.includes(PRIORITY_OTHER) && !f.priorityOther.trim())
      e.priorityOther = "「その他」の内容をご記入ください。";
  }
  if (step === 4) {
    if (!METHODS.includes(f.method)) e.method = "選択してください。";
    const today = todayJST();
    const seen = new Set<string>();
    f.slots.forEach((s, i) => {
      const k = `slot${i}`;
      if (i === 0 && (!s.date || !s.time)) e[k] = "第1希望の日付と時間を選択してください。";
      if ((s.date && !s.time) || (!s.date && s.time)) e[k] = "日付と時間を両方選択してください。";
      if (s.date && s.date < today) e[k] = "過去の日付は選択できません。";
      if (s.date && s.time) {
        const key = `${s.date} ${s.time}`;
        if (seen.has(key)) e[k] = "同じ日時は選択できません。";
        seen.add(key);
      }
    });
    if (!CONTACTS.includes(f.contact)) e.contact = "選択してください。";
    if (f.contact === "LINE" && !f.lineId.trim()) e.lineId = "LINE IDまたは招待リンクをご入力ください（STEP 01）。";
    if (f.contact === "電話" && !f.phone.trim()) e.phone = "お電話番号をご入力ください（STEP 01）。";
    if (!SOURCES.includes(f.source)) e.source = "選択してください。";
    if (f.source === SOURCE_OTHER && !f.sourceOther.trim()) e.sourceOther = "内容をご記入ください。";
  }
  if (step === 5) {
    if (!f.agree) e.agree = "個人情報の取り扱いへの同意が必要です。";
  }
  return e;
}

export function validateAll(f: JpForm): Record<string, string> {
  return { ...validateStep(f, 1), ...validateStep(f, 2), ...validateStep(f, 3), ...validateStep(f, 4), ...validateStep(f, 5) };
}
