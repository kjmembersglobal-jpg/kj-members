import type { Metadata } from "next";
import { Noto_Sans_JP } from "next/font/google";

const noto = Noto_Sans_JP({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "韓国人男性との結婚・婚活 無料相談｜KJ MEMBERS",
  description:
    "韓国人男性との結婚を希望する日本人女性のための結婚相談所KJ MEMBERS。日本語での無料相談を受け付けております。韓国語が話せない方もお気軽にご相談ください。",
  // 개인정보 처리방침 확정 전까지 검색엔진 노출 차단 (확정 후 이 줄을 지우세요)
  robots: { index: false, follow: false },
};

export default function JpLayout({ children }: { children: React.ReactNode }) {
  return (
    <div lang="ja" className={`${noto.className} min-h-screen bg-[#F7F5F1] text-[#18283F]`}>
      {children}
    </div>
  );
}
