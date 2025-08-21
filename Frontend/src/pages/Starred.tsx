import { useEffect } from "react";
import { FileGrid } from "@/components/FileGrid";

export default function Starred() {
  useEffect(() => {
    document.title = "Starred - Santhiya Drive";
  }, []);
  return <FileGrid view="starred" />;
}
