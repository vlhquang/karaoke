import type { Metadata, Viewport } from "next";
import RubikGuide from "../../rubik/RubikGuide";

export const metadata: Metadata = {
  title: "Giải Rubik 2×2 theo từng lượt xoay",
  description: "Nhập hoặc chụp sáu mặt Rubik 2×2, kiểm tra màu và nhận lời giải riêng với sơ đồ cập nhật từng lượt. Có sáu ảnh mẫu để thực hành.",
};

export const viewport: Viewport = { userScalable: true, maximumScale: 5 };

export default function RubikPage() { return <RubikGuide />; }
