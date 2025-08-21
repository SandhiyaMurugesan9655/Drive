import { useEffect } from "react";
import { FileGrid } from "@/components/FileGrid";

export default function Recent() {
  useEffect(() => {
    document.title = "Recent - Santhiya Drive";
  }, []);
  return <FileGrid view="recent" />;
}
