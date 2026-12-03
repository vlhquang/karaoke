import type { Metadata } from "next";
import RubikGuide from "../../rubik/RubikGuide";

export const metadata: Metadata = {
  title: "Hướng dẫn xoay Rubik cho người mới",
  description: "Quét và kiểm tra màu khối Rubik 2×2 hoặc 3×3, rồi học các bước giải cơ bản.",
};

export default function RubikPage() { return <RubikGuide />; }
