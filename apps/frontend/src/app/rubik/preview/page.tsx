import type { Metadata } from "next";
import RubikPreview from "../../../rubik/RubikPreview";

export const metadata: Metadata = {
  title: "Phác thảo portal Rubik",
  description: "Bản wireframe tương tác để duyệt luồng hướng dẫn Rubik trên điện thoại và iPad.",
};

export default function RubikPreviewPage() { return <RubikPreview />; }
