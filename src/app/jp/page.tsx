"use client";

import { useRef, useState } from "react";
import {
  AGE_ANY, AGES, AGENCY, CHILDREN, CONTACTS, EMPTY_FORM, INTENTION, JpForm, KOREA_EXP,
  KOREAN_LEVEL, MARITAL, METHODS, PRIORITIES, PRIORITY_OTHER, REGION_KOREA, REGION_OTHER,
  REGIONS, RESIDENCE, SOURCES, SOURCE_OTHER, TIMING, todayJST, validateStep,
} from "./options";
import { CONSULT_END_HOUR, CONSULT_START_HOUR, OFFICIAL_SITE_URL, PRIVACY_POLICY, PRIVACY_POLICY_VERSION } from "./config";

const STEPS = ["基本情報", "結婚・婚活", "ご希望", "ご予約", "確認"];

const TIMES: string[] = [];
for (let h = CONSULT_START_HOUR; h <= CONSULT_END_HOUR; h++) {
  TIMES.push(`${String(h).padStart(2, "0")}:00`);
  if (h < CONSULT_END_HOUR) TIMES.push(`${String(h).padStart(2, "0")}:30`);
}
const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 60 }, (_, i) => String(THIS_YEAR - 18 - i));
const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1));
const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1));

const inputCls =
  "w-full rounded-lg border border-[#d8d2c6] bg-white px-3 py-3 text-base focus:border-[#C4AD80] focus:outline-none focus:ring-2 focus:ring-[#C4AD80]/40";

function Req() {
  return <span className="ml-1 rounded bg-[#18283F] px-1.5 py-0.5 text-[10px] font-bold text-white align-middle">必須</span>;
}
function Opt() {
  return <span className="ml-1 rounded bg-[#e7e2d8] px-1.5 py-0.5 text-[10px] font-bold text-[#6b6455] align-middle">任意</span>;
}
function Err({ msg }: { msg?: string }) {
  return msg ? <p role="alert" className="mt-1 text-sm text-red-600">{msg}</p> : null;
}

function Field({ label, required, error, children, id }: { label: string; required?: boolean; error?: string; children: React.ReactNode; id?: string }) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block font-bold">
        {label}
        {required ? <Req /> : <Opt />}
      </label>
      {children}
      <Err msg={error} />
    </div>
  );
}

function Radios({ name, label, options, value, onChange, required, error }: {
  name: string; label: string; options: string[]; value: string; onChange: (v: string) => void; required?: boolean; error?: string;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 font-bold">{label}{required ? <Req /> : <Opt />}</legend>
      <div className="grid gap-2">
        {options.map((o) => (
          <label key={o} className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 ${value === o ? "border-[#C4AD80] bg-[#fbf8f1]" : "border-[#d8d2c6] bg-white"}`}>
            <input type="radio" name={name} value={o} checked={value === o} onChange={() => onChange(o)} className="h-4 w-4 accent-[#18283F]" />
            <span>{o}</span>
          </label>
        ))}
      </div>
      <Err msg={error} />
    </fieldset>
  );
}

function Checks({ label, options, values, onToggle, error }: {
  label: string; options: string[]; values: string[]; onToggle: (v: string) => void; error?: string;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 font-bold">{label}<Opt /><span className="ml-2 text-xs font-normal text-[#6b6455]">（複数選択可）</span></legend>
      <div className="grid grid-cols-2 gap-2">
        {options.map((o) => (
          <label key={o} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-3 text-sm ${values.includes(o) ? "border-[#C4AD80] bg-[#fbf8f1]" : "border-[#d8d2c6] bg-white"}`}>
            <input type="checkbox" checked={values.includes(o)} onChange={() => onToggle(o)} className="h-4 w-4 accent-[#18283F]" />
            <span>{o}</span>
          </label>
        ))}
      </div>
      <Err msg={error} />
    </fieldset>
  );
}

export default function JpPage() {
  const [f, setF] = useState<JpForm>(EMPTY_FORM);
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPolicy, setShowPolicy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState("");
  const [website, setWebsite] = useState(""); // 봇 방지용 숨김 칸
  const startedAt = useRef(Date.now());
  const topRef = useRef<HTMLDivElement>(null);

  const set = <K extends keyof JpForm>(k: K, v: JpForm[K]) => setF((p) => ({ ...p, [k]: v }));
  const scrollTop = () => topRef.current?.scrollIntoView({ behavior: "smooth" });

  const toggleAge = (v: string) =>
    setF((p) => {
      if (v === AGE_ANY) return { ...p, ages: p.ages.includes(AGE_ANY) ? [] : [AGE_ANY] };
      const base = p.ages.filter((a) => a !== AGE_ANY);
      return { ...p, ages: base.includes(v) ? base.filter((a) => a !== v) : [...base, v] };
    });
  const togglePriority = (v: string) =>
    setF((p) => ({ ...p, priorities: p.priorities.includes(v) ? p.priorities.filter((a) => a !== v) : [...p.priorities, v] }));
  const setSlot = (i: number, k: "date" | "time", v: string) =>
    setF((p) => ({ ...p, slots: p.slots.map((s, j) => (j === i ? { ...s, [k]: v } : s)) }));

  const next = () => {
    const e = validateStep(f, step);
    setErrors(e);
    if (Object.keys(e).length) {
      setTimeout(() => document.querySelector('[role="alert"]')?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
      return;
    }
    setStep((s) => s + 1);
    scrollTop();
  };
  const prev = () => { setErrors({}); setStep((s) => s - 1); scrollTop(); };
  const goTo = (s: number) => { setErrors({}); setStep(s); scrollTop(); };

  const submit = async () => {
    if (submitting) return;
    const e = validateStep(f, 5);
    setErrors(e);
    if (Object.keys(e).length) return;
    setSubmitting(true);
    setServerError("");
    try {
      const res = await fetch("/api/jp/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ form: f, website, elapsed: Date.now() - startedAt.current }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setServerError(data.error || "送信に失敗しました。時間をおいて再度お試しください。");
        setSubmitting(false);
        return;
      }
      setDone(true);
      setF(EMPTY_FORM); // 개인정보를 화면 메모리에서 제거
      scrollTop();
    } catch {
      setServerError("通信エラーが発生しました。インターネット接続をご確認のうえ、再度お試しください。");
      setSubmitting(false);
    }
  };

  const slotText = (i: number) => (f.slots[i].date && f.slots[i].time ? `${f.slots[i].date.replaceAll("-", "/")} ${f.slots[i].time}（日本時間）` : "―");
  const v = (s: string) => s || "―";

  return (
    <div ref={topRef}>
      {/* Header */}
      <header className="border-b border-[#e7e2d8] bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-center px-4 py-4">
          <img src="/logo.png" alt="KJ MEMBERS" className="h-12 object-contain" />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-16">
        {done ? (
          <section className="mt-10 rounded-2xl bg-white p-6 text-center shadow-sm sm:p-10">
            <div className="mx-auto mb-6 h-px w-16 bg-[#C4AD80]" />
            <h1 className="text-xl font-bold sm:text-2xl">ご相談のお申し込みが完了しました。</h1>
            <div className="mt-6 space-y-4 text-left leading-relaxed text-[#3b4556]">
              <p>この度は、KJ MEMBERSへご相談のお申し込みをいただき、誠にありがとうございます。</p>
              <p>ご入力いただいた内容を確認のうえ、担当者より改めてご連絡させていただきます。</p>
              <p>韓国人男性との結婚や国際結婚について、ご不安なことや気になることがございましたら、どのようなことでもお気軽にご相談ください。</p>
              <p>お話しできることを楽しみにしております。</p>
              <p className="pt-2 text-right font-bold">KJ MEMBERS<br />代表　張 賢圭</p>
            </div>
            <a href={OFFICIAL_SITE_URL} className="mt-8 inline-block rounded-full bg-[#18283F] px-8 py-3 font-bold text-white hover:opacity-90">公式ホームページへ</a>
          </section>
        ) : (
          <>
            {/* Hero */}
            {step === 1 && (
              <section className="py-10 text-center">
                <p className="text-sm tracking-widest text-[#C4AD80]">KJ MEMBERS</p>
                <h1 className="mt-3 text-2xl font-bold leading-snug sm:text-3xl">
                  韓国人男性との結婚・婚活<br />
                  <span className="mt-2 inline-block text-lg sm:text-xl">日本人女性専用 無料相談予約</span>
                </h1>
                <div className="mx-auto my-6 h-px w-16 bg-[#C4AD80]" />
                <div className="space-y-3 text-left text-[15px] leading-relaxed text-[#3b4556] sm:text-center">
                  <p>KJ MEMBERSは、韓国人男性と日本人女性のご縁を専門にサポートする韓国の結婚相談所です。</p>
                  <p>韓国人男性との結婚に興味がある方、国際結婚を真剣に考えている方、まずはお話だけ聞いてみたいという方も、お気軽にご相談ください。</p>
                  <p>韓国語が話せない方でも、日本語でご相談いただけます。</p>
                  <p>ご相談は代表が直接対応し、お一人おひとりのご希望やご不安に寄り添いながら、活動方法について丁寧にご案内いたします。</p>
                  <p>無理な勧誘はございませんので、どうぞご安心ください。</p>
                </div>
              </section>
            )}

            {/* Progress */}
            <nav aria-label="進行状況" className="sticky top-0 z-10 -mx-4 bg-[#F7F5F1]/95 px-4 py-4 backdrop-blur">
              <ol className="flex items-center justify-between">
                {STEPS.map((s, i) => {
                  const n = i + 1;
                  const active = n === step;
                  const passed = n < step;
                  return (
                    <li key={s} className="flex flex-1 flex-col items-center" aria-current={active ? "step" : undefined}>
                      <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${active ? "bg-[#18283F] text-white" : passed ? "bg-[#C4AD80] text-white" : "bg-[#e7e2d8] text-[#8a8373]"}`}>{n}</span>
                      <span className={`mt-1 text-[11px] ${active ? "font-bold" : "text-[#8a8373]"}`}>{s}</span>
                    </li>
                  );
                })}
              </ol>
              <div className="mt-3 h-1 rounded bg-[#e7e2d8]">
                <div className="h-1 rounded bg-[#C4AD80] transition-all" style={{ width: `${(step / STEPS.length) * 100}%` }} />
              </div>
            </nav>

            <section className="mt-4 rounded-2xl bg-white p-5 shadow-sm sm:p-8">
              <p className="text-xs font-bold tracking-widest text-[#C4AD80]">STEP 0{step}</p>
              <h2 className="mb-6 mt-1 text-xl font-bold">
                {["基本情報", "結婚・婚活について", "お相手へのご希望", "無料相談のご予約", "入力内容の確認・個人情報の取り扱い"][step - 1]}
              </h2>

              {/* 봇 방지용 숨김 칸 (사람에게는 보이지 않음) */}
              <div aria-hidden="true" style={{ position: "absolute", left: "-9999px" }}>
                <label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
              </div>

              {step === 1 && (
                <div className="space-y-6">
                  <Field label="お名前（フルネーム）" required error={errors.name} id="name">
                    <input id="name" className={inputCls} value={f.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" placeholder="山田 花子" />
                  </Field>
                  <Field label="お名前（フリガナ）" required error={errors.furigana} id="furigana">
                    <input id="furigana" className={inputCls} value={f.furigana} onChange={(e) => set("furigana", e.target.value)} placeholder="ヤマダ ハナコ" />
                  </Field>
                  <Field label="生年月日" required error={errors.birth}>
                    <div className="grid grid-cols-3 gap-2">
                      <select aria-label="年" className={inputCls} value={f.birthY} onChange={(e) => set("birthY", e.target.value)}>
                        <option value="">年</option>{YEARS.map((y) => <option key={y} value={y}>{y}年</option>)}
                      </select>
                      <select aria-label="月" className={inputCls} value={f.birthM} onChange={(e) => set("birthM", e.target.value)}>
                        <option value="">月</option>{MONTHS.map((m) => <option key={m} value={m}>{m}月</option>)}
                      </select>
                      <select aria-label="日" className={inputCls} value={f.birthD} onChange={(e) => set("birthD", e.target.value)}>
                        <option value="">日</option>{DAYS.map((d) => <option key={d} value={d}>{d}日</option>)}
                      </select>
                    </div>
                  </Field>
                  <Field label="現在お住まいの地域" required error={errors.region} id="region">
                    <select id="region" className={inputCls} value={f.region} onChange={(e) => set("region", e.target.value)}>
                      <option value="">選択してください</option>
                      {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </Field>
                  {(f.region === REGION_KOREA || f.region === REGION_OTHER) && (
                    <Field label="詳しい地域（国・都市名など）" required error={errors.regionDetail} id="regionDetail">
                      <input id="regionDetail" className={inputCls} value={f.regionDetail} onChange={(e) => set("regionDetail", e.target.value)} placeholder="例：ソウル、釜山、アメリカ など" />
                    </Field>
                  )}
                  <Field label="ご職業" id="job">
                    <input id="job" className={inputCls} value={f.job} onChange={(e) => set("job", e.target.value)} />
                  </Field>
                  <Field label="メールアドレス" required error={errors.email} id="email">
                    <input id="email" type="email" inputMode="email" autoComplete="email" className={inputCls} value={f.email} onChange={(e) => set("email", e.target.value)} placeholder="example@mail.com" />
                  </Field>
                  <Field label="LINE ID" id="lineId" error={errors.lineId}>
                    <input id="lineId" className={inputCls} value={f.lineId} onChange={(e) => set("lineId", e.target.value)} placeholder="LINE IDまたは招待リンク" />
                  </Field>
                  <Field label="お電話番号" id="phone" error={errors.phone}>
                    <input id="phone" type="tel" inputMode="tel" autoComplete="tel" className={inputCls} value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="090-1234-5678" />
                  </Field>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-8">
                  <Radios name="marital" label="現在の婚姻状況を教えてください。" options={MARITAL} value={f.marital} onChange={(x) => set("marital", x)} required error={errors.marital} />
                  <Radios name="children" label="お子様はいらっしゃいますか？" options={CHILDREN} value={f.children} onChange={(x) => set("children", x)} />
                  <Radios name="intention" label="韓国人男性との結婚について、現在どのようにお考えですか？" options={INTENTION} value={f.intention} onChange={(x) => set("intention", x)} required error={errors.intention} />
                  <Radios name="timing" label="いつ頃までに結婚したいとお考えですか？" options={TIMING} value={f.timing} onChange={(x) => set("timing", x)} required error={errors.timing} />
                  <Radios name="residence" label="結婚後の居住地について、ご希望を教えてください。" options={RESIDENCE} value={f.residence} onChange={(x) => set("residence", x)} required error={errors.residence} />
                  <Radios name="koreanLevel" label="韓国語のレベルを教えてください。" options={KOREAN_LEVEL} value={f.koreanLevel} onChange={(x) => set("koreanLevel", x)} required error={errors.koreanLevel} />
                  <Radios name="koreaExp" label="韓国への渡航・滞在経験はありますか？" options={KOREA_EXP} value={f.koreaExp} onChange={(x) => set("koreaExp", x)} required error={errors.koreaExp} />
                  <Radios name="agency" label="現在、結婚相談所で活動されていますか？" options={AGENCY} value={f.agency} onChange={(x) => set("agency", x)} required error={errors.agency} />
                  {(f.agency === AGENCY[0] || f.agency === AGENCY[1]) && (
                    <Field label="現在または過去に利用された結婚相談所名" id="agencyName">
                      <input id="agencyName" className={inputCls} value={f.agencyName} onChange={(e) => set("agencyName", e.target.value)} />
                    </Field>
                  )}
                  <Field label="韓国人男性との結婚に興味を持ったきっかけを教えてください。" id="reason">
                    <textarea id="reason" rows={4} className={inputCls} value={f.reason} onChange={(e) => set("reason", e.target.value)} />
                  </Field>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-8">
                  <Checks label="お相手の希望年齢を教えてください。" options={AGES} values={f.ages} onToggle={toggleAge} />
                  <Checks label="結婚相手として重視することを教えてください。" options={PRIORITIES} values={f.priorities} onToggle={togglePriority} />
                  {f.priorities.includes(PRIORITY_OTHER) && (
                    <Field label="「その他」の内容" required error={errors.priorityOther} id="priorityOther">
                      <input id="priorityOther" className={inputCls} value={f.priorityOther} onChange={(e) => set("priorityOther", e.target.value)} />
                    </Field>
                  )}
                  <Field label="その他、お相手に対するご希望がございましたら、ご記入ください。" id="partnerOther">
                    <textarea id="partnerOther" rows={4} className={inputCls} value={f.partnerOther} onChange={(e) => set("partnerOther", e.target.value)} />
                  </Field>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-8">
                  <Radios name="method" label="ご希望の相談方法をお選びください。" options={METHODS} value={f.method} onChange={(x) => set("method", x)} required error={errors.method} />

                  <fieldset className="space-y-3">
                    <legend className="mb-1 font-bold">ご希望の相談日時を教えてください。</legend>
                    <p className="text-xs text-[#6b6455]">※時間はすべて日本時間（JST）です。受付時間 {CONSULT_START_HOUR}:00〜{CONSULT_END_HOUR}:00（30分単位）</p>
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="rounded-lg border border-[#e7e2d8] bg-[#fcfbf8] p-3">
                        <p className="mb-2 text-sm font-bold">第{i + 1}希望{i === 0 ? <Req /> : <Opt />}</p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <input type="date" aria-label={`第${i + 1}希望の日付`} min={todayJST()} className={inputCls} value={f.slots[i].date} onChange={(e) => setSlot(i, "date", e.target.value)} />
                          <select aria-label={`第${i + 1}希望の時間`} className={inputCls} value={f.slots[i].time} onChange={(e) => setSlot(i, "time", e.target.value)}>
                            <option value="">時間を選択</option>
                            {TIMES.map((t) => <option key={t} value={t}>{t}</option>)}
                          </select>
                        </div>
                        <Err msg={errors[`slot${i}`]} />
                      </div>
                    ))}
                    <div className="space-y-1 text-xs text-[#6b6455]">
                      <p>※ご希望の日時をもとに、改めて相談日時をご案内いたします。</p>
                      <p>※こちらのお申し込みをもって、相談日時が確定するものではございません。</p>
                    </div>
                  </fieldset>

                  <Radios name="contact" label="ご希望の連絡方法を教えてください。" options={CONTACTS} value={f.contact} onChange={(x) => set("contact", x)} required error={errors.contact} />
                  {f.contact === "LINE" && (
                    <Field label="LINE IDまたは招待リンク" required error={errors.lineId} id="lineId4">
                      <input id="lineId4" className={inputCls} value={f.lineId} onChange={(e) => set("lineId", e.target.value)} />
                    </Field>
                  )}
                  {f.contact === "電話" && (
                    <Field label="お電話番号" required error={errors.phone} id="phone4">
                      <input id="phone4" type="tel" inputMode="tel" className={inputCls} value={f.phone} onChange={(e) => set("phone", e.target.value)} />
                    </Field>
                  )}

                  <Radios name="source" label="KJ MEMBERSをどちらでお知りになりましたか？" options={SOURCES} value={f.source} onChange={(x) => set("source", x)} required error={errors.source} />
                  {f.source === SOURCE_OTHER && (
                    <Field label="「その他」の内容" required error={errors.sourceOther} id="sourceOther">
                      <input id="sourceOther" className={inputCls} value={f.sourceOther} onChange={(e) => set("sourceOther", e.target.value)} />
                    </Field>
                  )}

                  <Field label="ご相談したいことや、ご質問がございましたらご記入ください。" id="question">
                    <textarea id="question" rows={5} className={inputCls} value={f.question} onChange={(e) => set("question", e.target.value)} placeholder="国際結婚や活動方法について、気になることなどをご自由にご記入ください。" />
                  </Field>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-6">
                  {[
                    { s: 1, title: "基本情報", rows: [
                      ["お名前", f.name], ["フリガナ", f.furigana],
                      ["生年月日", f.birthY ? `${f.birthY}年${f.birthM}月${f.birthD}日` : ""],
                      ["お住まいの地域", f.region + (f.regionDetail ? `（${f.regionDetail}）` : "")],
                      ["ご職業", f.job], ["メールアドレス", f.email], ["LINE ID", f.lineId], ["お電話番号", f.phone],
                    ] },
                    { s: 2, title: "結婚・婚活について", rows: [
                      ["婚姻状況", f.marital], ["お子様", f.children], ["韓国人男性との結婚", f.intention],
                      ["結婚希望時期", f.timing], ["結婚後の居住地", f.residence], ["韓国語レベル", f.koreanLevel],
                      ["韓国渡航・滞在経験", f.koreaExp], ["結婚相談所の利用", f.agency + (f.agencyName ? `（${f.agencyName}）` : "")],
                      ["興味を持ったきっかけ", f.reason],
                    ] },
                    { s: 3, title: "お相手へのご希望", rows: [
                      ["希望年齢", f.ages.join("、")],
                      ["重視すること", f.priorities.map((p) => (p === PRIORITY_OTHER && f.priorityOther ? `その他（${f.priorityOther}）` : p)).join("、")],
                      ["その他のご希望", f.partnerOther],
                    ] },
                    { s: 4, title: "無料相談のご予約", rows: [
                      ["相談方法", f.method], ["第1希望", slotText(0)], ["第2希望", slotText(1)], ["第3希望", slotText(2)],
                      ["連絡方法", f.contact], ["お知りになったきっかけ", f.source + (f.sourceOther ? `（${f.sourceOther}）` : "")],
                      ["ご相談・ご質問", f.question],
                    ] },
                  ].map((g) => (
                    <div key={g.s} className="rounded-lg border border-[#e7e2d8]">
                      <div className="flex items-center justify-between border-b border-[#e7e2d8] bg-[#fcfbf8] px-4 py-2">
                        <h3 className="font-bold">{g.title}</h3>
                        <button type="button" onClick={() => goTo(g.s)} className="rounded-full border border-[#18283F] px-3 py-1 text-xs font-bold hover:bg-[#18283F] hover:text-white">修正する</button>
                      </div>
                      <dl className="divide-y divide-[#f0ece4] text-sm">
                        {g.rows.map(([k, val]) => (
                          <div key={k} className="grid grid-cols-3 gap-2 px-4 py-2">
                            <dt className="text-[#6b6455]">{k}</dt>
                            <dd className="col-span-2 whitespace-pre-wrap break-words">{v(val)}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  ))}

                  <div className="rounded-lg bg-[#fcfbf8] p-4">
                    <button type="button" onClick={() => setShowPolicy(true)} className="text-sm font-bold text-[#18283F] underline">個人情報の取り扱いについて（必ずお読みください）</button>
                    <label className="mt-3 flex cursor-pointer items-start gap-3">
                      <input type="checkbox" checked={f.agree} onChange={(e) => set("agree", e.target.checked)} className="mt-1 h-5 w-5 accent-[#18283F]" />
                      <span className="font-bold">個人情報の取り扱いについて確認し、同意します。<Req /></span>
                    </label>
                    <Err msg={errors.agree} />
                  </div>

                  {serverError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{serverError}</p>}
                </div>
              )}

              {/* Buttons */}
              <div className="mt-8 flex gap-3">
                {step > 1 && (
                  <button type="button" onClick={prev} disabled={submitting} className="flex-1 rounded-full border border-[#18283F] py-3 font-bold disabled:opacity-50">前へ</button>
                )}
                {step < 5 ? (
                  <button type="button" onClick={next} className="flex-[2] rounded-full bg-[#18283F] py-3 font-bold text-white hover:opacity-90">次へ</button>
                ) : (
                  <button type="button" onClick={submit} disabled={submitting || !f.agree} className="flex-[2] rounded-full bg-[#C4AD80] py-3 font-bold text-white hover:opacity-90 disabled:opacity-50" aria-busy={submitting}>
                    {submitting ? "送信中..." : "無料相談を申し込む"}
                  </button>
                )}
              </div>
            </section>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-[#18283F] px-4 py-10 text-center text-sm text-white/80">
        <p className="text-base font-bold text-white">KJ MEMBERS</p>
        <p className="mt-1">韓国人男性・日本人女性専門 結婚相談所</p>
        <div className="mx-auto my-4 h-px w-10 bg-[#C4AD80]" />
        <p>国際結婚仲介業 正式登録</p>
        <p>登録番号：부산-진구-국제-25-0001호</p>
        <p>代表：張 賢圭</p>
        <p>公式ホームページ：<a href={OFFICIAL_SITE_URL} className="underline">{OFFICIAL_SITE_URL.replace("https://", "")}</a></p>
        <button type="button" onClick={() => setShowPolicy(true)} className="mt-3 underline">個人情報保護方針</button>
        <p className="mt-4 text-xs text-white/60">Copyright © KJ MEMBERS. All Rights Reserved.</p>
      </footer>

      {/* Privacy modal */}
      {showPolicy && (
        <div role="dialog" aria-modal="true" aria-labelledby="policy-title" className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" onClick={() => setShowPolicy(false)}>
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white p-6 sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 id="policy-title" className="text-lg font-bold">個人情報の取り扱いについて</h2>
            <p className="mt-1 text-xs text-[#8a8373]">バージョン：{PRIVACY_POLICY_VERSION}</p>
            <div className="mt-4 space-y-4 text-sm leading-relaxed">
              {PRIVACY_POLICY.map((p) => (
                <div key={p.title}>
                  <h3 className="font-bold">{p.title}</h3>
                  <p className="mt-1 text-[#3b4556]">{p.body}</p>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => setShowPolicy(false)} className="mt-6 w-full rounded-full bg-[#18283F] py-3 font-bold text-white">閉じる</button>
          </div>
        </div>
      )}
    </div>
  );
}
