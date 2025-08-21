import { useEffect } from "react";
import { FileGrid } from "@/components/FileGrid";

export default function Shared() {
  useEffect(() => {
    document.title = "Shared with me - Santhiya Drive";
  }, []);
  return <FileGrid view="shared" />;
}
