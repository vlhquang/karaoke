import type { Metadata, Viewport } from "next";
import RubikGuide from "../../rubik/RubikGuide";

export const metadata: Metadata = {
  title: "Giải Rubik 2×2 theo từng lượt xoay",
  description: "Quét màu sáu mặt Rubik 2×2, xem khối 3D, chọn mặt chính và cuộn xem hướng dẫn xoay theo nhóm với màu trước/sau từng lượt.",
};

export const viewport: Viewport = { userScalable: true, maximumScale: 5 };

export default function RubikPage() { return <RubikGuide />; }
