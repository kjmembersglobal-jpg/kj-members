import { NextResponse } from 'next/server';
import { GoogleSpreadsheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';
import nodemailer from 'nodemailer';
import crypto from 'crypto';
import { JpForm, PRIORITY_OTHER, SOURCE_OTHER, validateAll } from '@/app/jp/options';
import { PRIVACY_POLICY_VERSION } from '@/app/jp/config';

const DEFAULT_SPREADSHEET_ID = '1r29QdJkBtePyggzX-o1EPOtaJWZ39nX13d4V5L8X02o';
const DEFAULT_SHEET_TITLE = '日本女性';

const SHEET_HEADERS = [
  '신청번호',
  '신청일시',
  '이름',
  '후리가나',
  '생년월일',
  '나이',
  '거주지역',
  '직업',
  '이메일',
  'LINE ID 또는 초대 링크',
  '전화번호',
  '혼인 상태',
  '자녀 여부',
  '한국 남성과의 결혼 의향',
  '희망 결혼 시기',
  '결혼 후 희망 거주지',
  '한국어 능력',
  '한국 방문 및 체류 경험',
  '결혼상담소 활동 경험',
  '결혼상담소 이름',
  '한국 남성과의 결혼에 관심을 가진 계기',
  '희망 배우자 연령',
  '배우자에게 중요하게 생각하는 조건',
  '기타 희망 조건',
  '희망 상담 방법',
  '상담 희망 일시 1순위',
  '상담 희망 일시 2순위',
  '상담 희망 일시 3순위',
  '희망 연락 방법',
  '유입 경로',
  '문의사항',
  '개인정보 동의 여부',
  '개인정보 처리방침 버전',
  '상담 진행 상태',
  '관리자 메모',
];

// 간단한 서버 메모리 중복 제출 방지 (60초)
const recentSubmissions = new Map<string, number>();

function calcAge(y: string, m: string, d: string): string {
  const year = Number(y);
  const month = Number(m);
  const day = Number(d);
  if (!year || !month || !day) return '';
  const now = new Date(Date.now() + 9 * 3600 * 1000);
  let age = now.getUTCFullYear() - year;
  const mDiff = now.getUTCMonth() + 1 - month;
  if (mDiff < 0 || (mDiff === 0 && now.getUTCDate() < day)) {
    age--;
  }
  return `${age}`;
}

function generateApplicationId(): string {
  const now = new Date(Date.now() + 9 * 3600 * 1000);
  const datePart = now.toISOString().slice(0, 10).replaceAll('-', '');
  const randPart = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `JP-${datePart}-${randPart}`;
}

function formatSlot(slot?: { date: string; time: string }): string {
  if (!slot || !slot.date || !slot.time) return '';
  return `${slot.date} ${slot.time} (JST)`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || !body.form) {
      return NextResponse.json(
        { error: '入力内容が正しく送信されませんでした。' },
        { status: 400 }
      );
    }

    // 스팸/봇 방지: 숨김 칸(website) 확인 및 너무 빠른 제출(3초 미만) 차단
    if (typeof body.website === 'string' && body.website.trim() !== '') {
      return NextResponse.json({ success: true });
    }
    if (typeof body.elapsed === 'number' && body.elapsed < 3000) {
      return NextResponse.json(
        { error: '送信が早すぎます。内容をご確認のうえ再度お試しください。' },
        { status: 400 }
      );
    }

    const form = body.form as JpForm;

    // 서버 측 입력값 검증
    const validationErrors = validateAll(form);
    if (Object.keys(validationErrors).length > 0) {
      return NextResponse.json(
        { error: '必須項目または入力形式をご確認ください。' },
        { status: 400 }
      );
    }

    // 중복 제출 방지 (동일 이메일+이름 60초 이내)
    const dedupeKey = crypto
      .createHash('sha256')
      .update(`${form.email.trim().toLowerCase()}|${form.name.trim()}`)
      .digest('hex');
    const nowMs = Date.now();
    const prevMs = recentSubmissions.get(dedupeKey);
    if (prevMs && nowMs - prevMs < 60_000) {
      return NextResponse.json(
        { error: 'すでに送信済みです。しばらくお待ちください。' },
        { status: 429 }
      );
    }
    recentSubmissions.set(dedupeKey, nowMs);

    // 오래된 키 정리
    for (const [k, t] of recentSubmissions.entries()) {
      if (nowMs - t > 120_000) recentSubmissions.delete(k);
    }

    const serviceAccountEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');
    const spreadsheetId = process.env.GOOGLE_SPREADSHEET_ID || DEFAULT_SPREADSHEET_ID;
    const sheetTitle = process.env.GOOGLE_JP_SHEET_NAME || DEFAULT_SHEET_TITLE;

    if (!serviceAccountEmail || !privateKey) {
      console.error('Google service account credentials are not configured.');
      return NextResponse.json(
        { error: 'サーバー設定エラーが発生しました。時間をおいて再度お試しください。' },
        { status: 500 }
      );
    }

    const auth = new JWT({
      email: serviceAccountEmail,
      key: privateKey,
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    const doc = new GoogleSpreadsheet(spreadsheetId, auth);
    await doc.loadInfo();

    let sheet = doc.sheetsByTitle[sheetTitle];
    if (!sheet) {
      sheet = await doc.addSheet({
        title: sheetTitle,
        headerValues: SHEET_HEADERS,
      });
    } else {
      await sheet.loadHeaderRow().catch(async () => {
        await sheet.setHeaderRow(SHEET_HEADERS);
      });
      if (!sheet.headerValues || sheet.headerValues.length === 0) {
        await sheet.setHeaderRow(SHEET_HEADERS);
      }
    }

    const applicationId = generateApplicationId();
    const submittedAt = new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });
    const birthDate = `${form.birthY}-${String(form.birthM).padStart(2, '0')}-${String(form.birthD).padStart(2, '0')}`;
    const age = calcAge(form.birthY, form.birthM, form.birthD);
    const region = form.regionDetail ? `${form.region} (${form.regionDetail})` : form.region;
    const priorities = form.priorities
      .map((p) => (p === PRIORITY_OTHER && form.priorityOther ? `その他（${form.priorityOther}）` : p))
      .join(', ');
    const source =
      form.source === SOURCE_OTHER && form.sourceOther
        ? `その他（${form.sourceOther}）`
        : form.source;

    const slot1 = formatSlot(form.slots[0]);
    const slot2 = formatSlot(form.slots[1]);
    const slot3 = formatSlot(form.slots[2]);

    await sheet.addRow({
      '신청번호': applicationId,
      '신청일시': submittedAt,
      '이름': form.name.trim(),
      '후리가나': form.furigana.trim(),
      '생년월일': birthDate,
      '나이': age,
      '거주지역': region,
      '직업': form.job.trim(),
      '이메일': form.email.trim(),
      'LINE ID 또는 초대 링크': form.lineId.trim(),
      '전화번호': form.phone.trim(),
      '혼인 상태': form.marital,
      '자녀 여부': form.children,
      '한국 남성과의 결혼 의향': form.intention,
      '희망 결혼 시기': form.timing,
      '결혼 후 희망 거주지': form.residence,
      '한국어 능력': form.koreanLevel,
      '한국 방문 및 체류 경험': form.koreaExp,
      '결혼상담소 활동 경험': form.agency,
      '결혼상담소 이름': form.agencyName.trim(),
      '한국 남성과의 결혼에 관심을 가진 계기': form.reason.trim(),
      '희망 배우자 연령': form.ages.join(', '),
      '배우자에게 중요하게 생각하는 조건': priorities,
      '기타 희망 조건': form.partnerOther.trim(),
      '희망 상담 방법': form.method,
      '상담 희망 일시 1순위': slot1,
      '상담 희망 일시 2순위': slot2,
      '상담 희망 일시 3순위': slot3,
      '희망 연락 방법': form.contact,
      '유입 경로': source,
      '문의사항': form.question.trim(),
      '개인정보 동의 여부': form.agree ? '同意' : '未同意',
      '개인정보 처리방침 버전': PRIVACY_POLICY_VERSION,
      '상담 진행 상태': '新規受付',
      '관리자 메모': '',
    });

    // 이메일 발송 (실패해도 시트 저장 데이터는 유실되지 않음)
    const gmailUser = process.env.GMAIL_USER;
    const gmailPass = process.env.GMAIL_APP_PASSWORD;
    const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL || gmailUser;

    if (gmailUser && gmailPass) {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: gmailUser,
          pass: gmailPass,
        },
      });

      // 1. 관리자 알림 메일
      if (adminEmail) {
        try {
          await transporter.sendMail({
            from: `"KJ MEMBERS" <${gmailUser}>`,
            to: adminEmail,
            subject: '【KJ MEMBERS】日本人女性から新規相談予約が入りました',
            text: [
              '日本人女性専用フォームより新規の無料相談予約が入りました。',
              '',
              `신청번호: ${applicationId}`,
              `신청일시: ${submittedAt}`,
              `이름: ${form.name} (${form.furigana})`,
              `나이/거주지: ${age}歳 / ${region}`,
              `상담 방법: ${form.method}`,
              `제1희망: ${slot1}`,
              `제2희망: ${slot2 || '―'}`,
              `제3희망: ${slot3 || '―'}`,
              `희망 연락 방법: ${form.contact}`,
              '',
              '詳細はGoogleスプレッドシートをご確認ください。',
            ].join('\n'),
          });
        } catch (err) {
          console.error('Admin notification email failed:', err instanceof Error ? err.message : 'unknown');
        }
      }

      // 2. 신청자 접수 완료 메일
      try {
        await transporter.sendMail({
          from: `"KJ MEMBERS" <${gmailUser}>`,
          to: form.email.trim(),
          subject: '【KJ MEMBERS】無料相談のお申し込みありがとうございます',
          text: [
            `${form.name.trim()} 様`,
            '',
            'この度は、KJ MEMBERSの無料相談にお申し込みいただき、誠にありがとうございます。',
            '以下の内容にてお申し込みを受け付けいたしました。',
            '',
            `■ 受付番号：${applicationId}`,
            `■ ご希望の相談方法：${form.method}`,
            `■ ご希望の相談日時：`,
            `　第1希望：${slot1}`,
            slot2 ? `　第2希望：${slot2}` : null,
            slot3 ? `　第3希望：${slot3}` : null,
            '',
            '※現在、お申し込み内容を確認しております。',
            '※ご希望の日時をもとに、担当者より改めて確定日時をご案内いたしますので、今しばらくお待ちくださいませ。',
            '',
            'お話しできることを楽しみにしております。',
            '',
            '────────────────────',
            'KJ MEMBERS',
            '代表：張 賢圭',
            '公式ホームページ：https://kjmembers.net',
            'お問い合わせ：kjmembers.global@gmail.com',
            '────────────────────',
          ]
            .filter((line) => line !== null)
            .join('\n'),
        });
      } catch (err) {
        console.error('Applicant confirmation email failed:', err instanceof Error ? err.message : 'unknown');
      }
    }

    return NextResponse.json({
      success: true,
      applicationId,
    });
  } catch (err) {
    console.error('JP submit handler failed:', err instanceof Error ? err.message : 'unknown');
    return NextResponse.json(
      { error: '送信中にエラーが発生しました。時間をおいて再度お試しください。' },
      { status: 500 }
    );
  }
}
